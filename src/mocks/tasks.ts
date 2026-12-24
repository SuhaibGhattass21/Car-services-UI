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
];
export const otherPerson = OTHER;
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });
