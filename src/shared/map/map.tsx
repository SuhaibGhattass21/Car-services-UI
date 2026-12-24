'use client';

import 'maplibre-gl/dist/maplibre-gl.css';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { Boundary } from '@/domain/geo';

export interface MapMark {
  id: string;
  lat: number;
  lon: number;
  /** Fleet units are round, customers' cars are square-cornered. */
  kind: 'unit' | 'vehicle';
  status: 'live' | 'stale' | 'unavailable';
  /** Said to screen readers: the subject and how fresh the reading is. */
  label: string;
}

export interface MapShape {
  id: string;
  boundary: Boundary;
  /** `preview` is drawn in the action colour, the rest in teal. */
  kind?: 'saved' | 'preview';
}

/** A colour from the design tokens, resolved by the browser (the tokens use light-dark()). */
function token(name: string) {
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  document.body.append(probe);
  const colour = getComputedStyle(probe).color;
  probe.remove();
  return colour;
}

/**
 * The only map in the portal. maplibre-gl is loaded here, in the browser, when the map is first shown; no other
 * route imports this file. The style comes from NEXT_PUBLIC_MAP_STYLE, otherwise a plain background in the theme's colour.
 * If the browser has no WebGL the map says so and the list beside it still carries every fact.
 */
export function Map({
  shapes = [],
  marks = [],
  trace,
  label,
}: {
  shapes?: MapShape[];
  marks?: MapMark[];
  trace?: [number, number][];
  label: string;
}) {
  const t = useTranslations('map');
  const box = useRef<HTMLDivElement>(null);
  const shapesRef = useRef(shapes);
  const handle = useRef<{
    update: (s: MapShape[]) => void;
    marks: (m: MapMark[]) => void;
    trace: (t: [number, number][] | undefined) => void;
  } | null>(null);
  const marksRef = useRef(marks);
  const traceRef = useRef(trace);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    shapesRef.current = shapes;
    handle.current?.update(shapes);
  }, [shapes]);
  useEffect(() => {
    marksRef.current = marks;
    handle.current?.marks(marks);
  }, [marks]);
  useEffect(() => {
    traceRef.current = trace;
    handle.current?.trace(trace);
  }, [trace]);

  useEffect(() => {
    let dead = false;
    let remove = () => {};
    void import('maplibre-gl')
      .then((maplibre) => {
        if (dead || !box.current) return;
        const style = process.env.NEXT_PUBLIC_MAP_STYLE || {
          version: 8 as const,
          sources: {},
          layers: [
            { id: 'plain', type: 'background' as const, paint: { 'background-color': token('--sunken') } },
          ],
        };
        const map = new maplibre.Map({
          container: box.current,
          style,
          center: [29.92, 31.2],
          zoom: 9.5,
          attributionControl: false,
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
        const draw = (list: MapShape[]) => {
          for (const kind of ['saved', 'preview'] as const) {
            const features = list
              .filter((s) => (s.kind ?? 'saved') === kind)
              .map((s) => ({ type: 'Feature' as const, properties: { id: s.id }, geometry: s.boundary }));
            const source = map.getSource(kind) as { setData: (d: unknown) => void } | undefined;
            source?.setData({ type: 'FeatureCollection', features });
          }
          const points = list.flatMap(
            (s) =>
              (s.boundary.type === 'Polygon' ? [s.boundary.coordinates] : s.boundary.coordinates).flat(
                2,
              ) as number[][],
          );
          if (points.length) {
            const b = new maplibre.LngLatBounds(points[0] as [number, number], points[0] as [number, number]);
            for (const p of points) b.extend(p as [number, number]);
            map.fitBounds(b, { padding: 40, duration: 0, maxZoom: 13 });
          }
        };
        map.on('load', () => {
          for (const [kind, colour] of [
            ['saved', token('--brand')],
            ['preview', token('--action')],
          ] as const) {
            map.addSource(kind, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
            map.addLayer({
              id: `${kind}-fill`,
              type: 'fill',
              source: kind,
              paint: { 'fill-color': colour, 'fill-opacity': kind === 'saved' ? 0.2 : 0.35 },
            });
            map.addLayer({
              id: `${kind}-line`,
              type: 'line',
              source: kind,
              paint: { 'line-color': colour, 'line-width': 2 },
            });
          }
          map.addSource('trace', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          map.addLayer({
            id: 'trace-line',
            type: 'line',
            source: 'trace',
            paint: { 'line-color': token('--action'), 'line-width': 3, 'line-dasharray': [2, 1] },
          });
          const live = new window.Map<
            string,
            {
              marker: InstanceType<typeof maplibre.Marker>;
              el: HTMLElement;
              at: [number, number];
              frame?: number;
            }
          >();
          const car =
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 17h14M6 17l1.5-6h9L18 17M7 11l1-3h8l1 3M8 17v2M16 17v2"/><circle cx="8" cy="14" r="0.6"/><circle cx="16" cy="14" r="0.6"/></svg>';
          const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          const place = (list: MapMark[]) => {
            const seen = new Set(list.map((m) => m.id));
            for (const [id, v] of live)
              if (!seen.has(id)) {
                v.marker.remove();
                live.delete(id);
              }
            for (const m of list) {
              let v = live.get(m.id);
              if (!v) {
                const el = document.createElement('div');
                el.className = 'map-mark';
                el.setAttribute('role', 'img');
                el.innerHTML = car;
                v = {
                  marker: new maplibre.Marker({ element: el }).setLngLat([m.lon, m.lat]).addTo(map),
                  el,
                  at: [m.lon, m.lat],
                };
                live.set(m.id, v);
              }
              v.el.dataset.kind = m.kind;
              v.el.dataset.status = m.status;
              v.el.setAttribute('aria-label', m.label);
              const from = v.at;
              const to: [number, number] = [m.lon, m.lat];
              if (v.frame) cancelAnimationFrame(v.frame);
              // A live reading glides along the straight line in 700ms; a stale one just stops where it was last seen.
              if (calm || m.status !== 'live' || (from[0] === to[0] && from[1] === to[1])) {
                v.marker.setLngLat(to);
                v.at = to;
                continue;
              }
              const t0 = performance.now();
              const mark = v;
              const step = (now: number) => {
                const k = Math.min((now - t0) / 700, 1);
                const here: [number, number] = [
                  from[0] + (to[0] - from[0]) * k,
                  from[1] + (to[1] - from[1]) * k,
                ];
                mark.marker.setLngLat(here);
                mark.at = here;
                if (k < 1) mark.frame = requestAnimationFrame(step);
              };
              mark.frame = requestAnimationFrame(step);
            }
          };
          const line = (points: [number, number][] | undefined) => {
            const src = map.getSource('trace') as { setData: (d: unknown) => void } | undefined;
            src?.setData({
              type: 'FeatureCollection',
              features:
                points && points.length > 1
                  ? [
                      {
                        type: 'Feature',
                        properties: {},
                        geometry: { type: 'LineString', coordinates: points },
                      },
                    ]
                  : [],
            });
          };
          draw(shapesRef.current);
          place(marksRef.current);
          line(traceRef.current);
          handle.current = { update: draw, marks: place, trace: line };
        });
        remove = () => map.remove();
      })
      .catch(() => setFailed(true));
    return () => {
      dead = true;
      handle.current = null;
      remove();
    };
  }, []);

  return (
    <div className="relative h-96 overflow-hidden rounded-card border border-line bg-sunken">
      <div ref={box} role="group" aria-label={label} className="size-full" />
      {failed && (
        <p role="status" className="absolute inset-0 grid place-items-center p-6 text-center text-muted">
          {t('unavailable')}
        </p>
      )}
    </div>
  );
}
