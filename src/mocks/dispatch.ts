import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' };
const square = (lon: number, lat: number) => ({
  type: 'Polygon',
  coordinates: [
    [
      [lon, lat],
      [lon + 0.05, lat],
      [lon + 0.05, lat + 0.05],
      [lon, lat + 0.05],
      [lon, lat],
    ],
  ],
});

export const dispatchMock = [
  http.get('*/api/v1/districts', () =>
    HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(9501),
          code: 'EAST',
          name: 'Alexandria East',
          boundary: square(29.95, 31.2),
          active: true,
        },
        {
          ...stamp,
          id: uuid(9502),
          code: 'WEST',
          name: 'Alexandria West',
          boundary: square(29.8, 31.15),
          active: false,
        },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/districts', () =>
    HttpResponse.json({ id: uuid(9503), version: 1, correlation: crypto.randomUUID() }),
  ),
];
