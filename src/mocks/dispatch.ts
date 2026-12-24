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

export const teamIds = { busy: uuid(9601), free: uuid(9602) };
const team = (id: string, name: string, district: string, status: string) => ({
  ...stamp,
  id,
  name,
  district: uuid(district === 'EAST' ? 9501 : 9502),
  skills: ['tow', 'battery'],
  status,
});
const teams = [
  team(teamIds.busy, 'East 1', 'EAST', 'busy'),
  team(teamIds.free, 'West 1', 'WEST', 'available'),
];
const members = [
  { ...stamp, id: uuid(9701), team: teamIds.busy, staff: uuid(200), starts: '2020-01-01T00:00:00Z' },
  {
    ...stamp,
    id: uuid(9702),
    team: teamIds.busy,
    staff: uuid(201),
    starts: '2020-01-01T00:00:00Z',
    ends: '2020-06-01T00:00:00Z',
  },
];
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });

export const dispatchMock = [
  http.get('*/api/v1/teams', () => HttpResponse.json({ items: teams, next_cursor: null })),
  http.get('*/api/v1/team-members', () => HttpResponse.json({ items: members, next_cursor: null })),
  http.post('*/api/v1/teams', () => receipt('team')),
  http.post('*/api/v1/teams/:id/availability', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/teams/:id/district', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/teams/:id/members', ({ params }) => receipt(String(params.id))),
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
