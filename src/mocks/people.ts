import { http, HttpResponse } from 'msw';
import { staff as listed } from './pickers';

const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });
const contractor = {
  ...listed[2]!,
  employment: 'contractor' as const,
  full_name: 'Samir Kamel',
  manager: listed[0]!.id,
};
const all = [...listed.slice(0, 2), contractor];

const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
/** A shift today 09:00–17:00 Cairo and a night shift today 22:00 to tomorrow 06:00, whatever day the tests run on. */
const day = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
const plus = (days: number) =>
  new Date(new Date(`${day()}T12:00:00Z`).getTime() + days * 86_400_000).toISOString().slice(0, 10);
const at = (d: string, h: number) =>
  new Date(new Date(`${d}T00:00:00Z`).getTime() + (h - 2) * 3_600_000).toISOString();
export const shiftIds = {
  day: '00000000-0000-4000-8000-000000042001',
  night: '00000000-0000-4000-8000-000000042002',
};
export const leaveStaff = listed[1]!.id;
const shifts = () => [
  {
    ...stamp,
    id: shiftIds.day,
    staff: listed[0]!.id,
    starts: at(day(), 9),
    ends: at(day(), 17),
    state: 'planned',
  },
  {
    ...stamp,
    id: shiftIds.night,
    staff: listed[0]!.id,
    starts: at(day(), 22),
    ends: at(plus(1), 6),
    state: 'planned',
  },
];
export const attendanceIds = {
  clean: '00000000-0000-4000-8000-000000043001',
  open: '00000000-0000-4000-8000-000000043002',
  refused: '00000000-0000-4000-8000-000000043003',
};
const attendance = () => {
  const s = shifts();
  const rec = (id: string, shift: string, inH: number, out: number | null, state: string) => ({
    ...stamp,
    id,
    shift,
    check_in: at(day(), inH),
    ...(out === null ? {} : { check_out: at(day(), out) }),
    state,
  });
  return [
    rec(attendanceIds.clean, s[0]!.id, 9.2, 17, 'submitted'),
    rec(attendanceIds.open, s[1]!.id, 22, null, 'submitted'),
    rec(attendanceIds.refused, s[0]!.id, 8.9, 17.1, 'submitted'),
  ];
};
export const leaveIds = {
  touching: '00000000-0000-4000-8000-000000042201',
  clear: '00000000-0000-4000-8000-000000042202',
};
const pendingLeave = () => [
  {
    ...stamp,
    id: leaveIds.touching,
    staff: listed[0]!.id,
    starts: at(day(), 0),
    ends: at(plus(1), 0),
    category: 'annual',
    reason: 'Family visit',
    state: 'pending',
  },
  {
    ...stamp,
    id: leaveIds.clear,
    staff: listed[1]!.id,
    starts: at(plus(10), 0),
    ends: at(plus(11), 0),
    category: 'sick',
    state: 'pending',
  },
];
export const trainingIds = {
  expired: '00000000-0000-4000-8000-000000044001',
  noProof: '00000000-0000-4000-8000-000000044002',
  ready: '00000000-0000-4000-8000-000000044003',
};
const trainings = [
  {
    ...stamp,
    id: trainingIds.ready,
    staff: listed[0]!.id,
    category: 'certificate',
    skill: 'Brake systems',
    completed: '2026-06-01T00:00:00Z',
    expires: '2028-06-01T00:00:00Z',
    proof: '00000000-0000-4000-8000-000000044900',
    state: 'completed',
  },
  {
    ...stamp,
    id: trainingIds.noProof,
    staff: listed[1]!.id,
    category: 'training',
    skill: 'Dispatch basics',
    completed: '2026-09-01T00:00:00Z',
    state: 'completed',
  },
  {
    ...stamp,
    id: trainingIds.expired,
    staff: listed[0]!.id,
    category: 'certificate',
    skill: 'First aid',
    completed: '2023-01-01T00:00:00Z',
    expires: '2025-01-01T00:00:00Z',
    proof: '00000000-0000-4000-8000-000000044901',
    state: 'expired',
  },
];
const evaluations = () => [
  {
    ...stamp,
    id: '00000000-0000-4000-8000-000000044101',
    staff: listed[0]!.id,
    reviewer: listed[1]!.id,
    starts: '2026-10-01',
    ends: '2026-10-31',
    task_count: 42,
    comments: 'Careful and fast.',
  },
  {
    ...stamp,
    id: '00000000-0000-4000-8000-000000044102',
    staff: listed[1]!.id,
    reviewer: listed[0]!.id,
    starts: '2026-12-01',
    ends: '2099-12-31',
    task_count: 7,
    comments: 'Good start.',
  },
];
/** The server's own clock for "my time": fixed, and an hour away from any device, so a test can tell which one the page shows. */
export const serverClock = 'Thu, 24 Dec 2026 10:00:00 GMT';
export const myIds = {
  shift: '00000000-0000-4000-8000-000000045001',
  returned: '00000000-0000-4000-8000-000000045101',
  training: '00000000-0000-4000-8000-000000045201',
  leave: '00000000-0000-4000-8000-000000045301',
};
export const peopleMock = [
  http.get('*/api/v1/me/roster', () =>
    HttpResponse.json(
      {
        items: [
          { id: myIds.shift, starts: '2026-12-24T09:00:00Z', ends: '2026-12-24T17:00:00Z', state: 'planned' },
        ],
        next_cursor: null,
      },
      { headers: { Date: serverClock } },
    ),
  ),
  http.get('*/api/v1/me/attendance', () =>
    HttpResponse.json({
      items: [
        {
          id: myIds.returned,
          version: 3,
          shift: myIds.shift,
          check_in: '2026-12-23T07:05:00Z',
          check_out: '2026-12-23T15:00:00Z',
          state: 'returned',
        },
      ],
      next_cursor: null,
    }),
  ),
  http.get('*/api/v1/me/training', () =>
    HttpResponse.json({
      items: [
        { id: myIds.training, version: 1, category: 'training', skill: 'Fire safety', state: 'assigned' },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/shifts/:id/check-in', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/attendance/:id/check-out', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/attendance/:id/correct', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/leave-requests/:id/withdraw', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/leave-requests', () => receipt('00000000-0000-4000-8000-000000045999')),
  http.post('*/api/v1/trainings/:id/complete', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/trainings', () => HttpResponse.json({ items: trainings, next_cursor: null })),
  http.post('*/api/v1/trainings/:id/verify', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/trainings', () => receipt('00000000-0000-4000-8000-000000044999')),
  http.get('*/api/v1/evaluations', () => HttpResponse.json({ items: evaluations(), next_cursor: null })),
  http.post('*/api/v1/evaluations', () => receipt('00000000-0000-4000-8000-000000044998')),
  http.get('*/api/v1/leave-requests/:id', ({ params }) => {
    const l = pendingLeave().find((x) => x.id === params.id);
    return l ? HttpResponse.json(l) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.post('*/api/v1/leave-requests/:id/decide', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/attendance', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: attendance().filter((a) => !st || a.state === st), next_cursor: null });
  }),
  http.post('*/api/v1/attendance/:id/review', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/shifts', () => HttpResponse.json({ items: shifts(), next_cursor: null })),
  http.get('*/api/v1/leave-requests', ({ request }) =>
    new URL(request.url).searchParams.get('state') === 'pending'
      ? HttpResponse.json({ items: pendingLeave(), next_cursor: null })
      : HttpResponse.json({
          items: [
            {
              ...stamp,
              id: '00000000-0000-4000-8000-000000042101',
              staff: leaveStaff,
              starts: at(plus(1), 0),
              ends: at(plus(2), 0),
              category: 'annual',
              state: 'approved',
            },
          ],
          next_cursor: null,
        }),
  ),
  http.post('*/api/v1/shifts/:id/cancel', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/shifts', () => receipt('00000000-0000-4000-8000-000000042900')),
  http.get('*/api/v1/staff/:id', ({ params }) => {
    const s = all.find((x) => x.id === params.id);
    return s ? HttpResponse.json(s) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.post('*/api/v1/staff/:id/suspend', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/staff', () => receipt('00000000-0000-4000-8000-000000041999')),
];
