import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:00:00Z', updated_at: '2026-12-20T09:00:00Z' };
export const subjects = { unit: uuid(9801), stale: uuid(9802), car: uuid(700), gone: uuid(9803) };
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });
const ago = (s: number) => new Date(Date.now() - s * 1000).toISOString();

export const trackingMock = [
  http.get('*/api/v1/fleet/map', () =>
    HttpResponse.json({
      items: [
        { subject: subjects.unit, lat: 31.2, lon: 29.92, captured: ago(8), status: 'live' },
        { subject: subjects.stale, lat: 31.21, lon: 29.95, captured: ago(14 * 60), status: 'stale' },
        { subject: subjects.car, lat: 31.19, lon: 29.9, captured: ago(30), status: 'live' },
        { subject: subjects.gone, status: 'unavailable' },
      ],
      next_cursor: null,
    }),
  ),
  http.get('*/api/v1/tracking', () =>
    HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(24_001),
          unit: subjects.unit,
          device: 'GPS-1',
          authority: uuid(1),
          starts: '2026-12-20T08:00:00Z',
          state: 'active',
        },
        {
          ...stamp,
          id: uuid(24_002),
          vehicle: subjects.car,
          device: 'PHONE-9',
          authority: uuid(1),
          starts: '2026-12-20T08:00:00Z',
          state: 'interrupted',
        },
      ],
      next_cursor: null,
    }),
  ),
  http.get('*/api/v1/tracking/:id/positions', () =>
    HttpResponse.json({
      items: [
        { id: uuid(1), captured: '2026-12-20T08:00:00Z', lat: 31.2, lon: 29.9, accuracy_m: 6 },
        { id: uuid(2), captured: '2026-12-20T08:05:00Z', lat: 31.21, lon: 29.92, accuracy_m: 8 },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/tracking', () => receipt('tracking')),
  http.post('*/api/v1/tracking/:id/end', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/track-sources/:id/authorize', ({ params }) => receipt(String(params.id))),
];
