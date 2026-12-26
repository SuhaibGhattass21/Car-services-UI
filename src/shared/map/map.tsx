'use client';

import 'maplibre-gl/dist/maplibre-gl.css';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { Boundary } from '@/domain/geo';
import { alexandria, places } from './alexandria';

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

/** Part of one token over another. The map wants plain rgb, so the browser paints one pixel and reads it back. */
function mix(name: string, percent: number, over: string) {
  const probe = document.createElement('span');
  probe.style.color = `color-mix(in srgb, var(${name}) ${percent}%, var(${over}))`;
  document.body.append(probe);
  const colour = getComputedStyle(probe).color;
  probe.remove();
  const brush = document.createElement('canvas').getContext('2d');
  if (!brush) return token(over);
  brush.fillStyle = colour;
  brush.fillRect(0, 0, 1, 1);
  const [red, green, blue] = brush.getImageData(0, 0, 1, 1).data;
  return `rgb(${red},${green},${blue})`;
}

/** The drawing of Alexandria in the theme's colours. */
const drawing = () => ({
  version: 8 as const,
  sources: Object.fromEntries(
    Object.entries(alexandria).map(([id, data]) => [id, { type: 'geojson' as const, data: data as never }]),
  ),
  layers: [
    {
      id: 'sea',
      type: 'background' as const,
      paint: { 'background-color': mix('--brand', 16, '--surface') },
    },
    {
      id: 'land',
      type: 'fill' as const,
      source: 'land',
      paint: { 'fill-color': mix('--ink', 3, '--surface') },
    },
    {
      id: 'lake',
      type: 'fill' as const,
      source: 'lake',
      paint: { 'fill-color': mix('--brand', 16, '--surface') },
    },
    ...(['small', 'main'] as const).map((id) => ({
      id,
      type: 'line' as const,
      source: id,
      layout: { 'line-cap': 'round' as const, 'line-join': 'round' as const },
      paint: {
        'line-color': mix('--ink', id === 'main' ? 24 : 13, '--surface'),
        'line-width': id === 'main' ? 3 : 1.5,
      },
    })),
  ],
});

/**
 * The only map in the portal. maplibre-gl is loaded here, in the browser, when the map is first shown; no other
 * route imports this file. The style comes from NEXT_PUBLIC_MAP_STYLE, otherwise it is the drawing in `alexandria.ts`.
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
  const locale = useLocale();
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
        // The bundler gives the worker its own address; without it the library looks beside a file that is not there.
        maplibre.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).href);
        const own = process.env.NEXT_PUBLIC_MAP_STYLE;
        const map = new maplibre.Map({
          container: box.current,
          style: own || drawing(),
          center: [29.92, 31.2],
          zoom: 9.5,
          attributionControl: false,
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
        if (!own)
          for (const p of places) {
            const el = document.createElement('span');
            el.className = 'map-place';
            el.setAttribute('aria-hidden', 'true');
            if (p.water) el.dataset.water = '';
            el.textContent = locale === 'ar' ? p.ar : p.en;
            new maplibre.Marker({ element: el }).setLngLat(p.at).addTo(map);
          }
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
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>';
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
  }, [locale]);

  return (
    <div className="relative h-96 overflow-hidden rounded-card border border-line bg-sunken shadow-card lg:h-auto lg:min-h-128">
      <div className="absolute inset-0">
        <div ref={box} role="group" aria-label={label} className="size-full" />
      </div>
      {!process.env.NEXT_PUBLIC_MAP_STYLE && !failed && (
        <p className="absolute start-2 bottom-2 rounded-sm bg-surface/85 px-2 py-1 text-xs text-muted">
          {t('drawing')}
        </p>
      )}
      {failed && (
        <p role="status" className="absolute inset-0 grid place-items-center p-6 text-center text-muted">
          {t('unavailable')}
        </p>
      )}
    </div>
  );
}
