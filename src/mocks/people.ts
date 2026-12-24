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
export const peopleMock = [
  http.get('*/api/v1/attendance', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: attendance().filter((a) => !st || a.state === st), next_cursor: null });
  }),
  http.post('*/api/v1/attendance/:id/review', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/shifts', () => HttpResponse.json({ items: shifts(), next_cursor: null })),
  http.get('*/api/v1/leave-requests', () =>
    HttpResponse.json({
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
