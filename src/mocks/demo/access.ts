import { http } from 'msw';
import type { DepartmentCode } from '@/domain/access';
import type { Role, Session } from '@/domain/roles';
import type { AccessPerson, AccessRequest, PageGrant } from '@/shared/api/proposed';
import { ago, id, localize, page, receipt, refuse, say, send } from './kit';
import { demoCode, demoPassword, people, type Person, whoIs } from './people';

/**
 * Who may open what in the demo company. The rules, in one place:
 * 1. Super Admin opens everything and may turn any page on or off for anyone but themselves.
 * 2. A department head opens every page of the department, and turns pages on or off for its employees only: never a
 *    page they do not have, never a restricted one.
 * 3. An employee starts with the daily pages. The department's other pages are shown locked and can be asked for.
 * 4. The Executive reads reports. Nobody is locked out of home, their work and their time.
 */
interface Plan {
  /** Every page of the department, in menu order. */
  pages: string[];
  /** On for an employee from the first day. */
  start: string[];
  /** On only for the head. */
  head: string[];
}
const leads = [
  'team',
  'approvals',
  'teamAccess',
  'roster',
  'attendance',
  'leave',
  'training',
  'reports',
  'exports',
];
export const plans: Record<DepartmentCode, Plan> = {
  customer_service: {
    pages: ['emergency', 'requests', 'appointments', 'jobs', 'custody', 'deliveries', 'customers', 'vehicles', 'support'],
    start: ['emergency', 'requests', 'appointments', 'customers', 'support'],
    head: leads,
  },
  operations: {
    pages: ['requests', 'appointments', 'jobs', 'dispatch', 'teams', 'fleet', 'map', 'custody', 'deliveries', 'workOrders', 'quality', 'quotes', 'partners', 'customers', 'support', 'districts'],
    start: ['requests', 'appointments', 'jobs', 'dispatch', 'map', 'custody'],
    head: leads,
  },
  technical: {
    pages: ['jobs', 'workOrders', 'workshop', 'quality', 'quotes', 'parts', 'vehicles'],
    start: ['workOrders', 'workshop'],
    head: leads,
  },
  procurement: { pages: ['partners', 'parts', 'orders'], start: ['parts', 'orders'], head: leads },
  quality: { pages: ['jobs', 'workOrders', 'quality'], start: ['workOrders', 'quality'], head: leads },
  finance: {
    pages: ['requests', 'jobs', 'quotes', 'payments', 'invoices', 'adjustments', 'cash', 'expenses', 'settlements', 'partners', 'support', 'policies'],
    start: ['payments', 'invoices', 'cash', 'jobs'],
    head: leads,
  },
  hr: { pages: ['people', 'roster', 'attendance', 'training'], start: ['people', 'roster', 'attendance'], head: leads },
}; // prettier-ignore

/** Money corrections, partner payments, prices, approvals and permissions: only the Super Admin hands these out. */
export const restricted = [
  'approvals',
  'teamAccess',
  'adjustments',
  'settlements',
  'policies',
  'team',
  'leave',
  'access',
  'audit',
  'lists',
  'forms',
  'services',
];
/** The smallest role that makes a page useful, added when a page is on and the person's own roles do not cover it. */
const comesWith: Partial<Record<string, Role>> = {
  emergency: 'CS', requests: 'CS', appointments: 'CS', jobs: 'CS', custody: 'CS', deliveries: 'CS', customers: 'CS', support: 'CS',
  dispatch: 'Ops', teams: 'Ops', map: 'Ops', districts: 'Ops', fleet: 'Fleet',
  workOrders: 'Technical', quality: 'Technical', quotes: 'Technical', parts: 'Technical', vehicles: 'Technical', workshop: 'Workshop',
  payments: 'Cashier', invoices: 'Finance', cash: 'Finance', expenses: 'Finance', adjustments: 'Finance', settlements: 'Finance', policies: 'Finance',
  partners: 'Proc', orders: 'Proc', people: 'HR', roster: 'HR', attendance: 'HR', training: 'HR',
  team: 'Manager', approvals: 'Manager', leave: 'Manager', reports: 'Executive', exports: 'Executive',
}; // prettier-ignore
/** The pages each role opens by itself. Mirrors src/app/nav.ts, which mocks may not import. */
const covers: Partial<Record<Role, string[]>> = {
  CS: plans.customer_service.pages,
  Ops: plans.operations.pages.filter((p) => p !== 'fleet'),
  Fleet: ['dispatch', 'fleet', 'map'],
  Technical: ['jobs', 'workOrders', 'quality', 'quotes', 'parts', 'vehicles'],
  Workshop: ['workOrders', 'workshop'],
  Proc: plans.procurement.pages,
  QC: plans.quality.pages,
  Finance: [...plans.finance.pages, 'reports', 'exports'],
  Cashier: ['payments'],
  HR: plans.hr.pages,
  Manager: leads,
  Executive: ['reports', 'exports'],
};

type Changes = Record<string, Record<string, { on: boolean; by: string }>>;
const CHANGES = 'autoserve-demo-access';
const ASKS = 'autoserve-demo-asks';
const USER = 'autoserve-demo-user';
const read = <T>(key: string, empty: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '') as T;
  } catch {
    return empty;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // A browser that refuses storage keeps the change until the page is reloaded.
  }
};

/** The demo is on in a browser that has not been given a role by a test. */
export const demoOn = () =>
  typeof document !== 'undefined' &&
  typeof sessionStorage !== 'undefined' &&
  !/(?:^|; )mock-roles=/.test(document.cookie);
export const me = () => (demoOn() ? whoIs(sessionStorage.getItem(USER)) : undefined);

const starts = (p: Person): string[] => {
  if (p.level === 'viewer') return ['reports', 'exports'];
  if (!p.department) return [];
  const plan = plans[p.department];
  if (p.level === 'head') return [...plan.pages, ...plan.head];
  // A supervisor with a second trade starts with the pages of that trade.
  const own = p.roles.flatMap((r) => (r === 'Employee' ? [] : (covers[r] ?? [])));
  return plan.start.filter((x) => own.includes(x)).concat(p.roles.includes('Fleet') ? ['fleet'] : []);
};

export function grantsOf(p: Person): PageGrant[] {
  const mine = read<Changes>(CHANGES, {})[p.id] ?? {};
  const first = starts(p);
  const known = p.department
    ? [...plans[p.department].pages, ...(p.level === 'head' ? plans[p.department].head : [])]
    : first;
  const all = [...new Set([...known, ...first, ...Object.keys(mine).filter((x) => mine[x]!.on)])];
  return all.map((x) => ({
    page: x,
    on: mine[x]?.on ?? first.includes(x),
    restricted: restricted.includes(x) || undefined,
    by: mine[x]?.by,
  }));
}

/** Own roles, plus the smallest role behind each page that somebody turned on. */
export function rolesOf(p: Person): Role[] {
  const added = grantsOf(p)
    .filter((g) => g.on && !p.roles.some((r) => covers[r]?.includes(g.page)))
    .map((g) => comesWith[g.page])
    .filter((r): r is Role => !!r);
  return [...new Set([...p.roles, ...added])];
}

export const sessionFor = (p: Person): Session => ({
  actor_id: p.id,
  roles: rolesOf(p),
  permissions: grantsOf(p).map((g) => (g.on ? `page:${g.page}` : `page:${g.page}:off`)),
  expires_at: '2099-01-01T00:00:00Z',
  profile: { name: p.name, title: p.title, department: p.department, photo: p.photo },
});

const mayManage = (boss: Person, p: Person) =>
  boss.id !== p.id &&
  !!p.login &&
  (boss.level === 'owner'
    ? p.level !== 'owner'
    : boss.level === 'head' && p.level === 'employee' && p.department === boss.department);
const mayTurn = (boss: Person, p: Person, x: string) =>
  mayManage(boss, p) &&
  (boss.level === 'owner' || (!restricted.includes(x) && grantsOf(boss).some((g) => g.page === x && g.on)));

export function setPage(boss: Person, p: Person, x: string, on: boolean) {
  const all = read<Changes>(CHANGES, {});
  write(CHANGES, { ...all, [p.id]: { ...all[p.id], [x]: { on, by: boss.id } } });
}

interface Ask {
  id: string;
  person: string;
  page: string;
  reason: string | { en: string; ar: string };
  at: string;
  state: AccessRequest['state'];
  by?: string;
}
const first = (): Ask[] => [
  { id: id('made', 1), person: id('staff', 8), page: 'fleet', reason: say('I cover the fleet desk on Friday.', 'سأغطي مكتب الأسطول يوم الجمعة.'), at: ago(42), state: 'pending' },
  { id: id('made', 2), person: id('staff', 4), page: 'vehicles', reason: say('Callers ask me about their car history.', 'المتصلون يسألونني عن سجل سياراتهم.'), at: ago(95), state: 'pending' },
  { id: id('made', 3), person: id('staff', 24), page: 'expenses', reason: say('Month end: I enter the expense papers.', 'نهاية الشهر: أُدخل مستندات المصروفات.'), at: ago(180), state: 'pending' },
  { id: id('made', 4), person: id('staff', 27), page: 'training', reason: say('I follow the certificates that end soon.', 'أتابع الشهادات التي ستنتهي قريبًا.'), at: ago(260), state: 'pending' },
]; // prettier-ignore
export const asks = () => read<Ask[]>(ASKS, first());
const canDecide = (boss: Person, a: Ask) => {
  const p = whoIs(a.person);
  return !!p && mayTurn(boss, p, a.page);
};
export const waitingAsks = (boss: Person) =>
  asks().filter((a) => a.state === 'pending' && canDecide(boss, a));

const view = (a: Ask): AccessRequest => {
  const p = whoIs(a.person)!;
  return {
    id: a.id,
    person: p.id,
    name: p.name,
    title: p.title,
    photo: p.photo,
    department: p.department,
    page: a.page,
    reason: a.reason as string,
    at: a.at,
    state: a.state,
    decided_by: a.by,
  };
};

export const demoAccess = [
  http.get('*/api/v1/auth/me', () => {
    if (!demoOn()) return;
    const p = me();
    return p ? send(sessionFor(p)) : refuse(401, 'unauthenticated');
  }),
  http.post('*/api/v1/auth/staff', async ({ request }) => {
    if (!demoOn()) return;
    const b = (await request.json()) as { login: string; password: string; second_factor?: string };
    const p = people.find((x) => x.login === b.login.trim().toLowerCase());
    if (!p || b.password !== demoPassword) return refuse(401, 'invalid_credentials');
    if (p.mfa && !b.second_factor) return refuse(401, 'mfa_required');
    if (p.mfa && b.second_factor !== demoCode) return refuse(401, 'invalid_credentials');
    sessionStorage.setItem(USER, p.id);
    return send({ expires_at: '2099-01-01T00:00:00Z' });
  }),
  http.post('*/api/v1/auth/logout', () => {
    if (!demoOn()) return;
    const p = me();
    sessionStorage.removeItem(USER);
    return receipt(p?.id ?? id('staff', 1));
  }),
  http.get('*/api/v1/access/people', () => {
    const boss = me();
    if (!boss) return;
    if (boss.level !== 'owner' && boss.level !== 'head') return refuse(403, 'forbidden');
    const rows: AccessPerson[] = people
      .filter((p) => p.login && (boss.level === 'owner' || p.department === boss.department))
      .map((p) => ({
        id: p.id,
        name: p.name,
        title: p.title,
        photo: p.photo,
        login: p.login!,
        department: p.department,
        level: p.level as AccessPerson['level'],
        pages: grantsOf(p).map((g) => ({ ...g, fixed: !mayTurn(boss, p, g.page) || undefined })),
        editable: mayManage(boss, p),
      }));
    return send({ items: rows });
  }),
  http.post('*/api/v1/access/people/:id/pages', async ({ params, request }) => {
    const boss = me();
    const p = whoIs(String(params.id));
    if (!boss || !p) return;
    const b = (await request.json()) as { page: string; on: boolean };
    if (!mayTurn(boss, p, b.page)) return refuse(403, 'forbidden');
    setPage(boss, p, b.page, b.on);
    if (b.on)
      write(ASKS, asks().map((a) => (a.person === p.id && a.page === b.page && a.state === 'pending' ? { ...a, state: 'approved', by: boss.id } : a))); // prettier-ignore
    return receipt(p.id);
  }),
  http.get('*/api/v1/access/requests', () => {
    const p = me();
    if (!p) return;
    const mine = asks().filter((a) => a.person === p.id || canDecide(p, a));
    return page(mine.map(view));
  }),
  http.post('*/api/v1/access/requests', async ({ request }) => {
    const p = me();
    if (!p) return;
    const b = (await request.json()) as { page: string; reason: string };
    const again = asks().find((a) => a.person === p.id && a.page === b.page && a.state === 'pending');
    if (again) return receipt(again.id);
    const a: Ask = { id: crypto.randomUUID(), person: p.id, page: b.page, reason: b.reason, at: new Date().toISOString(), state: 'pending' }; // prettier-ignore
    write(ASKS, [a, ...asks()]);
    return receipt(a.id, 1);
  }),
  http.post('*/api/v1/access/requests/:id/decide', async ({ params, request }) => {
    const boss = me();
    if (!boss) return;
    const { decision } = (await request.json()) as { decision: 'approve' | 'reject' };
    const a = asks().find((x) => x.id === params.id);
    if (!a) return refuse(404, 'not_found');
    if (!canDecide(boss, a)) return refuse(403, 'forbidden');
    if (decision === 'approve') setPage(boss, whoIs(a.person)!, a.page, true);
    write(ASKS, asks().map((x) => (x.id === a.id ? { ...x, state: decision === 'approve' ? 'approved' : 'rejected', by: boss.id } : x))); // prettier-ignore
    return receipt(a.id);
  }),
];

/** The accounts on the sign-in page: the two company accounts first, then each department's head and employee. */
export const quickAccounts = () =>
  localize(
    people
      .filter((p) => p.quick)
      .map((p) => ({
        id: p.id,
        name: p.name,
        title: p.title,
        photo: p.photo,
        level: p.level as AccessPerson['level'],
        department: p.department,
        credentials: {
          login: p.login!,
          password: demoPassword,
          ...(p.mfa ? { second_factor: demoCode } : {}),
        },
      })),
  );
export type QuickAccount = ReturnType<typeof quickAccounts>[number];
