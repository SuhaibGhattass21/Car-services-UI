import { http, HttpResponse } from 'msw';
import type { RecordOf } from '@/shared/api/types';

type Task = RecordOf<'task'>;
const ME = '00000000-0000-4000-8000-000000000001';
const OTHER = '00000000-0000-4000-8000-0000000000b2';
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const task = (n: number, over: Partial<Task> = {}): Task => ({
  id: uuid(5000 + n),
  version: 1,
  created_at: '2026-12-20T08:00:00Z',
  updated_at: '2026-12-20T08:00:00Z',
  department: uuid(400),
  role: uuid(401),
  kind: `Review request ${n}`,
  target_type: 'request',
  target: uuid(6000 + n),
  state: 'queued',
  ...over,
});

const seed = (): Task[] => [
  task(1, { state: 'returned', owner: ME }),
  task(2, { state: 'claimed', owner: ME, claimed: '2026-12-20T09:00:00Z' }),
  task(3, { target_type: 'something_new' }),
  task(4),
  task(5, { state: 'submitted', owner: OTHER, created_at: '2026-12-21T08:00:00Z' }),
];
let tasks = seed();
export const resetTasks = () => {
  tasks = seed();
  resetApprovals();
};

export const tasksMock = [
  http.get('*/api/v1/tasks', ({ request }) => {
    const q = new URL(request.url).searchParams;
    const items = tasks.filter(
      (t) =>
        (!q.get('state') || t.state === q.get('state')) && (!q.get('owner') || t.owner === q.get('owner')),
    );
    return HttpResponse.json({ items, next_cursor: null });
  }),
  http.get('*/api/v1/tasks/:id', ({ params }) => {
    const found = tasks.find((t) => t.id === params.id);
    return found
      ? HttpResponse.json(found)
      : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  // The first claim wins. Anyone later gets a 409 and the task now shows the other owner.
  http.post('*/api/v1/tasks/:id/claim', ({ params }) => {
    const t = tasks.find((x) => x.id === params.id)!;
    if (t.state !== 'queued')
      return HttpResponse.json({ code: 'already_claimed', message: 'x' }, { status: 409 });
    Object.assign(t, { state: 'claimed', owner: ME, version: t.version + 1 });
    return HttpResponse.json({ id: t.id, version: t.version, correlation: crypto.randomUUID() });
  }),
  http.post('*/api/v1/tasks/:id/submit', ({ params }) => {
    const t = tasks.find((x) => x.id === params.id)!;
    Object.assign(t, { state: 'submitted', version: t.version + 1 });
    return HttpResponse.json({ id: t.id, version: t.version, correlation: crypto.randomUUID() });
  }),
  http.post('*/api/v1/tasks/:id/route', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/tasks/:id/reassign', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/tasks/:id/cancel', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/tasks/:id/parallel', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/transitions', () =>
    HttpResponse.json({
      items: [
        {
          id: uuid(9001),
          version: 1,
          created_at: '2026-12-21T08:00:00Z',
          updated_at: '2026-12-21T08:00:00Z',
          target_type: 'task',
          target: uuid(5005),
          current: 'queued',
          occurred: '2026-12-21T08:00:00Z',
          correlation: uuid(1),
        },
        {
          id: uuid(9002),
          version: 1,
          created_at: '2026-12-21T09:30:00Z',
          updated_at: '2026-12-21T09:30:00Z',
          target_type: 'task',
          target: uuid(5005),
          previous: 'queued',
          current: 'claimed',
          occurred: '2026-12-21T09:30:00Z',
          actor: OTHER,
          correlation: uuid(2),
        },
        {
          id: uuid(9003),
          version: 1,
          created_at: '2026-12-21T10:00:00Z',
          updated_at: '2026-12-21T10:00:00Z',
          target_type: 'task',
          target: uuid(4999),
          current: 'queued',
          occurred: '2026-12-21T10:00:00Z',
          correlation: uuid(3),
        },
      ],
      next_cursor: null,
    }),
  ),
  http.get('*/api/v1/approvals', () => HttpResponse.json({ items: approvals, next_cursor: null })),
  http.post('*/api/v1/approvals', async ({ request, cookies }) => {
    const b = (await request.json()) as Omit<
      Approval,
      'id' | 'version' | 'created_at' | 'updated_at' | 'voter' | 'capacity' | 'department' | 'voted_at'
    >;
    const roles = decodeURIComponent(cookies['mock-roles'] ?? 'SA').split(',');
    approvals.push({
      ...b,
      id: crypto.randomUUID(),
      version: 1,
      created_at: now,
      updated_at: now,
      department: uuid(400),
      voter: ME,
      capacity: roles.includes('SA') ? 'super' : 'manager',
      voted_at: new Date().toISOString(),
    });
    return receipt('approval');
  }),
  http.get('*/api/v1/exception-records', ({ request }) => {
    const state = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({
      items: exceptions.filter((e) => !state || e.state === state),
      next_cursor: null,
    });
  }),
  http.post('*/api/v1/exception-records', () => receipt('exception')),
  http.post('*/api/v1/exception-records/:id/apply', ({ params }) => {
    const e = exceptions.find((x) => x.id === params.id);
    if (e) Object.assign(e, { state: 'applied', version: e.version + 1 });
    return receipt(String(params.id));
  }),
];

export const otherPerson = OTHER;
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });

type Approval = RecordOf<'approval'>;
type ExceptionRecord = RecordOf<'exception_record'>;
const now = '2026-12-21T08:00:00Z';
const vote = (n: number, over: Partial<Approval>): Approval => ({
  id: uuid(7000 + n),
  version: 1,
  created_at: now,
  updated_at: now,
  target_type: 'adjustment',
  target: uuid(7100),
  revision: 1,
  action: 'refund',
  department: uuid(400),
  voter: OTHER,
  capacity: 'manager',
  decision: 'approve',
  voted_at: now,
  ...over,
});
let approvals: Approval[] = [vote(1, {})];
let exceptions: ExceptionRecord[] = [];
const seedExceptions = (): ExceptionRecord[] => [
  {
    id: uuid(7200),
    version: 1,
    created_at: now,
    updated_at: now,
    target_type: 'handover',
    target: uuid(7300),
    revision: 1,
    action: 'missing_pin',
    requester: OTHER,
    reason: 'The customer has no signal at the roadside.',
    state: 'pending',
  },
  {
    id: uuid(7201),
    version: 1,
    created_at: now,
    updated_at: now,
    target_type: 'handover',
    target: uuid(7301),
    revision: 1,
    action: 'missing_photo',
    requester: OTHER,
    reason: 'Camera broken.',
    state: 'approved',
  },
];
exceptions = seedExceptions();
export const resetApprovals = () => {
  approvals = [vote(1, {})];
  exceptions = seedExceptions();
};
export const seedVotes = (...v: Partial<Approval>[]) => {
  approvals = v.map((x, i) => vote(10 + i, x));
};
export const exceptionApproved = uuid(7201);
export const exceptionPending = uuid(7200);
