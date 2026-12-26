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

export const unitIds = { a: uuid(9801), b: uuid(9802) };
const unit = (id: string, plate: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  plate,
  kind: 'Flatbed tow',
  capacity: '3 t',
  odometer: 120_000,
  status: 'available',
  ...over,
});
const units = [unit(unitIds.a, 'ط ن ع 1111'), unit(unitIds.b, 'ب ج د 2222', { status: 'maintenance' })];
const fleetEvents = [
  {
    ...stamp,
    id: uuid(9811),
    unit: unitIds.a,
    kind: 'maintenance',
    occurred: '2026-06-01T08:00:00Z',
    meter: 121_500,
    next_due: '2030-01-01T00:00:00Z',
  },
  {
    ...stamp,
    id: uuid(9812),
    unit: unitIds.b,
    kind: 'insurance',
    occurred: '2026-02-01T08:00:00Z',
    next_due: '2026-12-31T00:00:00Z',
    notes: 'Annual renewal',
  },
];

export const boardIds = {
  east: uuid(9501),
  west: uuid(9502),
  jobEast: uuid(20_101),
  jobWest: uuid(20_102),
  jobHazard: uuid(20_103),
};
const waitingJob = (id: string, ref: string, request: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  ref,
  request,
  vehicle: uuid(700),
  coordinator: uuid(200),
  state: 'confirmed',
  ...over,
});
const waiting = [
  waitingJob(boardIds.jobEast, 'JOB-2026-000201', uuid(10_101)),
  waitingJob(boardIds.jobHazard, 'JOB-2026-000203', uuid(10_103), { created_at: '2026-12-21T09:14:00Z' }),
  waitingJob(boardIds.jobWest, 'JOB-2026-000202', uuid(10_102)),
];
const confirmedRequests = [
  {
    ...stamp,
    id: uuid(10_101),
    ref: 'REQ-1',
    contact_name: 'A',
    vehicle: uuid(700),
    channel: 'call_center',
    priority: 'emergency',
    hazard: false,
    issue: 'x',
    method: 'tow',
    state: 'confirmed',
    verification: 'manual',
    district: boardIds.east,
  },
  {
    ...stamp,
    id: uuid(10_102),
    ref: 'REQ-2',
    contact_name: 'B',
    vehicle: uuid(700),
    channel: 'call_center',
    priority: 'emergency',
    hazard: false,
    issue: 'x',
    method: 'tow',
    state: 'confirmed',
    verification: 'manual',
    district: boardIds.west,
  },
  {
    ...stamp,
    id: uuid(10_103),
    ref: 'REQ-3',
    contact_name: 'C',
    vehicle: uuid(700),
    channel: 'call_center',
    priority: 'scheduled',
    hazard: true,
    issue: 'x',
    method: 'tow',
    state: 'confirmed',
    verification: 'manual',
    district: boardIds.east,
  },
];
const attempts = [
  {
    ...stamp,
    id: uuid(9901),
    job: boardIds.jobEast,
    team: teamIds.busy,
    district: boardIds.east,
    origin: 'Smouha',
    readiness: {},
    assigned: '2026-12-20T09:00:00Z',
    state: 'failed',
    reason: 'Truck broke down',
  },
];
export const eligibleRequests: string[] = [];

export const dispatchMock = [
  http.get('*/api/v1/jobs', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    if (st !== 'confirmed') return; // other lists belong to the jobs mock
    return HttpResponse.json({ items: waiting, next_cursor: null });
  }),
  http.get('*/api/v1/requests', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    if (st !== 'confirmed') return; // other lists belong to the requests mock
    return HttpResponse.json({ items: confirmedRequests, next_cursor: null });
  }),
  http.get('*/api/v1/districts/:id/eligible', ({ params, request }) => {
    eligibleRequests.push(`${String(params.id)}?${new URL(request.url).searchParams.get('job')}`);
    return HttpResponse.json({
      items:
        params.id === boardIds.east
          ? [{ id: teamIds.free, name: 'East 2', skills: ['tow'], status: 'available' }]
          : [],
      next_cursor: null,
    });
  }),
  http.get('*/api/v1/dispatches', () => HttpResponse.json({ items: attempts, next_cursor: null })),
  http.post('*/api/v1/dispatches/:id/status', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/jobs/:id/dispatch', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/delays', () => receipt('delay')),
  http.post('*/api/v1/field-reports/:id/tow-decision', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/fleet-units', () => HttpResponse.json({ items: units, next_cursor: null })),
  http.get('*/api/v1/fleet-units/:id', ({ params }) => {
    const u = units.find((x) => x.id === params.id);
    return u ? HttpResponse.json(u) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/fleet-events', ({ request }) => {
    const unitId = new URL(request.url).searchParams.get('unit');
    return HttpResponse.json({
      items: fleetEvents.filter((e) => !unitId || e.unit === unitId),
      next_cursor: null,
    });
  }),
  http.post('*/api/v1/fleet-units', () =>
    HttpResponse.json({ id: uuid(9899), version: 1, correlation: crypto.randomUUID() }),
  ),
  http.post('*/api/v1/fleet-events', () =>
    HttpResponse.json({ id: uuid(9898), version: 1, correlation: crypto.randomUUID() }),
  ),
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
