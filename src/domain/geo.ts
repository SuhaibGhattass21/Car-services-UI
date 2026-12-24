// Checks a GeoJSON boundary before it is saved. Pure: no map, no network.
export type Position = [number, number];
export type BoundaryProblem = 'json' | 'type' | 'not_polygon' | 'not_closed' | 'too_few' | 'range';
export type Boundary =
  { type: 'Polygon'; coordinates: Position[][] } | { type: 'MultiPolygon'; coordinates: Position[][][] };

const isPosition = (p: unknown): p is Position =>
  Array.isArray(p) &&
  p.length >= 2 &&
  p.slice(0, 2).every((n) => typeof n === 'number' && Number.isFinite(n));

function checkRing(ring: unknown): BoundaryProblem | null {
  if (!Array.isArray(ring) || ring.some((p) => !isPosition(p))) return 'type';
  if (ring.length < 4) return 'too_few';
  const [first, last] = [ring[0] as Position, ring.at(-1) as Position];
  if (first[0] !== last[0] || first[1] !== last[1]) return 'not_closed';
  if (ring.some(([lon, lat]) => lon < -180 || lon > 180 || lat < -90 || lat > 90)) return 'range';
  return null;
}

/** Accepts a Polygon or MultiPolygon, bare, as a Feature, or as a collection of one feature. */
export function readBoundary(
  text: string,
): { ok: true; boundary: Boundary } | { ok: false; problem: BoundaryProblem } {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, problem: 'json' };
  }
  let g = value as { type?: string; geometry?: unknown; features?: unknown[]; coordinates?: unknown } | null;
  if (g?.type === 'FeatureCollection' && g.features?.length === 1) g = g.features[0] as typeof g;
  if (g?.type === 'Feature') g = g.geometry as typeof g;
  if (!g || typeof g !== 'object' || typeof g.type !== 'string') return { ok: false, problem: 'type' };
  if (g.type !== 'Polygon' && g.type !== 'MultiPolygon') return { ok: false, problem: 'not_polygon' };
  const polygons = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as unknown[];
  if (!Array.isArray(polygons) || polygons.length === 0) return { ok: false, problem: 'type' };
  for (const poly of polygons) {
    if (!Array.isArray(poly) || poly.length === 0) return { ok: false, problem: 'type' };
    for (const ring of poly) {
      const p = checkRing(ring);
      if (p) return { ok: false, problem: p };
    }
  }
  return { ok: true, boundary: g as unknown as Boundary };
}

export const vertexCount = (b: Boundary) =>
  (b.type === 'Polygon' ? [b.coordinates] : b.coordinates).reduce(
    (n, poly) => n + poly.reduce((m, ring) => m + ring.length - 1, 0),
    0,
  );
