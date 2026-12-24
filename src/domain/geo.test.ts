import { readBoundary, vertexCount } from './geo';

const square = [
  [29.9, 31.1],
  [30.0, 31.1],
  [30.0, 31.2],
  [29.9, 31.2],
  [29.9, 31.1],
];
const poly = (ring: unknown) => JSON.stringify({ type: 'Polygon', coordinates: [ring] });

test('a closed polygon is accepted bare, as a feature, or as a one-feature collection', () => {
  const geometry = { type: 'Polygon', coordinates: [square] };
  for (const text of [
    JSON.stringify(geometry),
    JSON.stringify({ type: 'Feature', geometry, properties: {} }),
    JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry, properties: {} }] }),
  ])
    expect(readBoundary(text)).toMatchObject({ ok: true, boundary: { type: 'Polygon' } });
  const ok = readBoundary(poly(square));
  expect(ok.ok && vertexCount(ok.boundary)).toBe(4);
});

test('each way a file can be wrong is named', () => {
  expect(readBoundary('{')).toEqual({ ok: false, problem: 'json' });
  expect(readBoundary('[]')).toEqual({ ok: false, problem: 'type' });
  expect(readBoundary(JSON.stringify({ type: 'Point', coordinates: [1, 2] }))).toEqual({
    ok: false,
    problem: 'not_polygon',
  });
  expect(readBoundary(JSON.stringify({ type: 'LineString', coordinates: square }))).toEqual({
    ok: false,
    problem: 'not_polygon',
  });
  expect(readBoundary(poly(square.slice(0, 4)))).toEqual({ ok: false, problem: 'not_closed' });
  expect(readBoundary(poly(square.slice(0, 2)))).toEqual({ ok: false, problem: 'too_few' });
  expect(
    readBoundary(
      poly([
        [200, 31],
        [201, 31],
        [201, 32],
        [200, 31],
      ]),
    ),
  ).toEqual({ ok: false, problem: 'range' });
  expect(
    readBoundary(
      poly([
        ['a', 1],
        [1, 1],
        [1, 2],
        ['a', 1],
      ]),
    ),
  ).toEqual({ ok: false, problem: 'type' });
});

test('a multipolygon is checked ring by ring', () => {
  const multi = (ring: unknown) => JSON.stringify({ type: 'MultiPolygon', coordinates: [[square], [ring]] });
  expect(readBoundary(multi(square)).ok).toBe(true);
  expect(readBoundary(multi(square.slice(0, 4)))).toEqual({ ok: false, problem: 'not_closed' });
});
