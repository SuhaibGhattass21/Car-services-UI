'use client';

import 'maplibre-gl/dist/maplibre-gl.css';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { Boundary } from '@/domain/geo';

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
export function Map({ shapes, label }: { shapes: MapShape[]; label: string }) {
  const t = useTranslations('map');
  const box = useRef<HTMLDivElement>(null);
  const shapesRef = useRef(shapes);
  const handle = useRef<{ update: (s: MapShape[]) => void } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    shapesRef.current = shapes;
    handle.current?.update(shapes);
  }, [shapes]);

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
          draw(shapesRef.current);
          handle.current = { update: draw };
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
