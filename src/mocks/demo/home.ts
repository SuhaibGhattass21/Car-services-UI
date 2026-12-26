// The first screen of each person, put together from the demo company's own records.
import type { DepartmentCode } from '@/domain/access';
import type { HomeChart, HomeJob, HomeNeed, HomePerson, HomeTile, HomeView } from '@/shared/api/proposed';
import { waitingAsks } from './access';
import { carName, carPicture, partPicture } from './directory';
import { ago, ahead, clock, dayOf, say } from './kit';
import { departmentId, people, type Person, whoIs } from './people';
import { daily, services } from './reports';
import { db } from './world';

const count = <T>(list: T[], test: (x: T) => boolean) => list.filter(test).length;
const tile = (id: string, value: number, unit: HomeTile['unit'], href?: string, more: Partial<HomeTile> = {}): HomeTile => ({ id, value, unit, href, ...more }); // prettier-ignore
const waiting = (states: string[]) => count(db['work-orders'], (w) => states.includes(w.state));

const tiles: Record<string, () => HomeTile> = {
  new_requests: () => tile('new_requests', count(db.requests, (r) => r.state === 'submitted'), 'count', '/requests', { trend: daily.requests, change: 12, better: 'up' }), // prettier-ignore
  follow_ups: () => tile('follow_ups', count(db.interactions, (i) => !!i.follow_up && !i.completed), 'count', '/support/follow-ups'), // prettier-ignore
  open_cases: () => tile('open_cases', count(db['support-cases'], (c) => c.state === 'open' || c.state === 'review'), 'count', '/support', { change: -8, better: 'down' }), // prettier-ignore
  satisfaction: () => tile('satisfaction', 4.7, 'rating', '/support/ratings', { trend: daily.rating, change: 3, better: 'up' }), // prettier-ignore
  waiting_dispatch: () => tile('waiting_dispatch', count(db.jobs, (j) => j.state === 'confirmed'), 'count', '/dispatch'), // prettier-ignore
  teams_out: () =>
    tile(
      'teams_out',
      count(db.teams, (t) => t.status !== 'available'),
      'count',
      '/dispatch/teams',
    ),
  response: () =>
    tile('response', 19, 'minutes', undefined, { trend: daily.response, change: -9, better: 'down' }),
  cars_here: () =>
    tile(
      'cars_here',
      count(db.custodies, (c) => c.state === 'held'),
      'count',
      '/custody',
    ),
  open_jobs: () => tile('open_jobs', count(db.jobs, (j) => ['confirmed', 'active', 'ready'].includes(j.state)), 'count', '/jobs', { trend: daily.jobs, change: 7, better: 'up' }), // prettier-ignore
  closed_month: () =>
    tile('closed_month', 231, 'count', undefined, { trend: daily.jobs, change: 11, better: 'up' }),
  in_repair: () => tile('in_repair', waiting(['in_progress']), 'count', '/work-orders'),
  to_diagnose: () =>
    tile(
      'to_diagnose',
      count(db.diagnoses, (d) => d.state === 'submitted'),
      'count',
      '/work-orders',
    ),
  due_today: () => tile('due_today', count(db['work-orders'], (w) => !!w.due && !['completed', 'cancelled'].includes(w.state)), 'count', '/work-orders'), // prettier-ignore
  first_pass: () =>
    tile('first_pass', 93, 'percent', undefined, { trend: daily.firstPass, change: 2, better: 'up' }),
  parts_waiting: () => tile('parts_waiting', count(db['part-requests'], (p) => ['requested', 'sourcing'].includes(p.state)), 'count', '/procurement/parts'), // prettier-ignore
  orders_open: () => tile('orders_open', count(db.purchases, (p) => ['draft', 'approved', 'ordered', 'partial'].includes(p.state)), 'count', '/procurement/orders'), // prettier-ignore
  partners_active: () =>
    tile(
      'partners_active',
      count(db.providers, (p) => p.active),
      'count',
      '/procurement/partners',
    ),
  parts_time: () => tile('parts_time', 165, 'minutes', undefined, { change: -12, better: 'down' }),
  to_check: () => tile('to_check', count(db['work-orders'], (w) => w.state === 'completed' && !db['qc-reports'].some((q) => q.work === w.id && q.result !== 'draft')), 'count', '/quality'), // prettier-ignore
  returned: () => tile('returned', count(db['qc-reports'], (q) => q.result === 'fail'), 'count', '/quality', { change: -20, better: 'down' }), // prettier-ignore
  checks_month: () => tile('checks_month', 104, 'count', undefined, { change: 6, better: 'up' }),
  income_today: () => tile('income_today', daily.income.at(-1)!, 'money', undefined, { trend: daily.income, change: 19, better: 'up' }), // prettier-ignore
  income_month: () => tile('income_month', 68_450_000, 'money', undefined, { trend: daily.income, change: 12, better: 'up' }), // prettier-ignore
  to_verify: () =>
    tile(
      'to_verify',
      count(db.payments, (p) => p.state === 'pending'),
      'count',
      '/finance/payments',
    ),
  unpaid: () => tile('unpaid', count(db.invoices, (i) => i.state === 'issued' || i.state === 'draft'), 'count', '/finance/invoices'), // prettier-ignore
  cash_open: () =>
    tile(
      'cash_open',
      count(db['cash-batches'], (b) => b.state !== 'settled'),
      'count',
      '/finance/cash',
    ),
  on_shift: () =>
    tile(
      'on_shift',
      count(db.shifts, (s) => s.state === 'active'),
      'count',
      '/people/roster',
    ),
  attendance_open: () => tile('attendance_open', count(db.attendance, (a) => a.state === 'submitted'), 'count', '/people/attendance'), // prettier-ignore
  leave_open: () =>
    tile(
      'leave_open',
      count(db['leave-requests'], (l) => l.state === 'pending'),
      'count',
    ),
  certificates: () => tile('certificates', count(db.trainings, (t) => t.state === 'expired' || (!!t.expires && t.expires < ahead(30 * 1440))), 'count', '/people/training'), // prettier-ignore
  approvals: () => tile('approvals', count(db.adjustments, (a) => a.state === 'requested') + count(db['exception-records'], (e) => e.state === 'pending'), 'count', '/approvals'), // prettier-ignore
};
const boards: Record<DepartmentCode, string[]> = {
  customer_service: ['new_requests', 'follow_ups', 'open_cases', 'satisfaction'],
  operations: ['waiting_dispatch', 'teams_out', 'cars_here', 'response'],
  technical: ['in_repair', 'to_diagnose', 'due_today', 'first_pass'],
  procurement: ['parts_waiting', 'orders_open', 'partners_active', 'parts_time'],
  quality: ['to_check', 'returned', 'checks_month', 'first_pass'],
  finance: ['income_today', 'to_verify', 'unpaid', 'cash_open'],
  hr: ['on_shift', 'attendance_open', 'leave_open', 'certificates'],
};

const days = (list: number[], compare?: number[]) =>
  list.map((value, i) => ({ day: dayOf(clock(i - list.length + 1, 12)), value, ...(compare ? { compare: compare[i] } : {}) })); // prettier-ignore
const districtsChart = (): HomeChart => ({
  id: 'by_district', unit: 'count', shape: 'bars',
  points: db.districts.filter((d) => d.active).map((d) => ({ label: d.name, value: 3 * count(db.requests, (r) => r.district === d.id) })),
}); // prettier-ignore
const charts: Record<string, () => HomeChart> = {
  requests: () => ({
    id: 'requests',
    unit: 'count',
    shape: 'area',
    points: days(daily.requests, daily.jobs),
  }),
  income: () => ({ id: 'income', unit: 'money', shape: 'area', points: days(daily.income, daily.spending) }),
  response: () => ({ id: 'response', unit: 'minutes', shape: 'area', points: days(daily.response) }),
  first_pass: () => ({ id: 'first_pass', unit: 'percent', shape: 'area', points: days(daily.firstPass) }),
  services: () => ({ id: 'services', unit: 'count', shape: 'share', points: services }),
  by_district: districtsChart,
  shifts: () => ({ id: 'shifts', unit: 'count', shape: 'bars', points: [0, 1, 2, 3, 4].map((d) => ({ day: dayOf(clock(d, 12)), value: count(db.shifts, (s) => dayOf(s.starts) === dayOf(clock(d, 12))) })) }), // prettier-ignore
  parts: () => ({ id: 'parts', unit: 'count', shape: 'bars', points: [[say('Being found', 'جارٍ البحث'), 'sourcing'], [say('Available', 'متاحة'), 'available'], [say('Ordered', 'مطلوبة'), 'ordered'], [say('Handed over', 'تم تسليمها'), 'issued']].map(([label, state]) => ({ label: label!, value: count(db['part-requests'], (p) => p.state === state) })) }), // prettier-ignore
  bays: () => ({ id: 'bays', unit: 'percent', shape: 'bars', points: db.resources.filter((r) => r.kind === 'bay').map((r, i) => ({ label: r.label, value: [88, 75, 50, 63, 38][i] ?? 40 })) }), // prettier-ignore
};
const chartsOf: Record<DepartmentCode, string[]> = {
  customer_service: ['requests', 'services'],
  operations: ['response', 'by_district'],
  technical: ['bays', 'services'],
  procurement: ['parts', 'services'],
  quality: ['first_pass', 'services'],
  finance: ['income', 'services'],
  hr: ['shifts', 'by_district'],
};

const kindOf: Record<string, HomeNeed['kind']> = {
  request: 'request', job: 'dispatch', diagnosis: 'quality', quotation: 'money', payment: 'money', invoice: 'money', settlement: 'money', purchase: 'part',
  part_request: 'part', qc_report: 'quality', work_order: 'quality', handover: 'custody', custody: 'custody', support_case: 'support', staff: 'people',
}; // prettier-ignore
const pageOf: Record<string, (id: string) => string> = {
  request: (x) => `/requests/${x}`, job: () => '/dispatch', diagnosis: (x) => `/work-orders/${x}/diagnosis`, quotation: (x) => `/quotes/${x}`, payment: (x) => `/finance/payments/${x}`, invoice: (x) => `/finance/invoices/${x}`,
  settlement: (x) => `/finance/settlements/${x}`, purchase: (x) => `/procurement/orders/${x}`, part_request: (x) => `/procurement/parts/${x}`, qc_report: (x) => `/quality/${x}`, work_order: (x) => `/work-orders/${x}`,
  handover: (x) => `/handovers/${x}`, custody: (x) => `/custody/${x}`, support_case: (x) => `/support/${x}`, staff: () => '/people/training',
}; // prettier-ignore

function needsOf(p: Person): HomeNeed[] {
  const mine = p.department && departmentId(p.department);
  const fromTasks = db.tasks
    .filter((t) => (!mine || t.department === mine) && ['queued', 'claimed', 'returned'].includes(t.state))
    .filter((t) => p.level !== 'employee' || !t.owner || t.owner === p.id)
    .map((t): HomeNeed => {
      const job = db.jobs.find((j) => j.id === t.job);
      const request = db.requests.find((r) => r.id === (t.request ?? job?.request));
      const vehicle = job?.vehicle ?? request?.vehicle;
      const person = t.target_type === 'staff' ? whoIs(t.target) : undefined;
      const part = t.target_type === 'part_request' ? db['part-requests'].find((x) => x.id === t.target) : undefined;
      return {
        id: t.id, kind: kindOf[t.target_type] ?? 'request', title: t.kind, at: t.due,
        detail: person?.name ?? part?.description ?? (vehicle ? carName(vehicle) : ''),
        photo: person?.photo ?? (part ? partPicture(part.description) : vehicle ? carPicture(vehicle) : undefined),
        urgent: !!t.due && t.due < ahead(12), href: (pageOf[t.target_type] ?? (() => '/work'))(t.target),
      };
    }); // prettier-ignore
  const asks = waitingAsks(p).map((a): HomeNeed => {
    const from = whoIs(a.person)!;
    return { id: a.id, kind: 'access', title: say('Asks to open a page', 'يطلب فتح صفحة'), detail: from.name, at: a.at, photo: from.photo, href: '/team/access' }; // prettier-ignore
  });
  const votes = p.level === 'owner'
    ? db.adjustments.filter((a) => a.state === 'requested').map((a): HomeNeed => ({ id: a.id, kind: 'approval', title: say('A refund waits for your vote', 'استرداد بانتظار صوتك'), detail: a.reason, at: ago(90), href: `/finance/adjustments/${a.id}` }))
    : []; // prettier-ignore
  const leave = p.level === 'head' && mine
    ? db['leave-requests'].filter((l) => l.state === 'pending' && whoIs(l.staff)?.department === p.department).map((l): HomeNeed => ({ id: l.id, kind: 'people', title: say('Leave request', 'طلب إجازة'), detail: whoIs(l.staff)!.name, at: l.starts, photo: whoIs(l.staff)!.photo, href: '/people/leave' }))
    : []; // prettier-ignore
  return [...votes, ...fromTasks, ...leave, ...asks]
    .sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent) || (a.at ?? '').localeCompare(b.at ?? ''))
    .slice(0, 6);
}

const jobStates: Partial<Record<DepartmentCode, string[]>> = {
  finance: ['ready', 'released', 'active'],
  customer_service: ['active', 'ready'],
};
function jobsOf(p: Person): HomeJob[] {
  if (p.level === 'viewer' || p.department === 'hr' || p.department === 'procurement') return [];
  const states = (p.department && jobStates[p.department]) ?? ['confirmed', 'active', 'ready'];
  return db.jobs
    .filter((j) => states.includes(j.state))
    .filter((j) => p.department !== 'technical' && p.department !== 'quality' ? true : db['work-orders'].some((w) => w.job === j.id && w.workshop))
    .slice(0, 6)
    .map((j): HomeJob => {
      const request = db.requests.find((r) => r.id === j.request);
      const dispatch = db.dispatches.find((d) => d.job === j.id && d.state !== 'failed');
      const work = db['work-orders'].filter((w) => w.job === j.id);
      const lead = whoIs(dispatch?.engineer ?? dispatch?.technician ?? dispatch?.driver) ?? whoIs(j.coordinator);
      const v = db.vehicles.find((x) => x.id === j.vehicle);
      return {
        id: j.id, ref: j.ref, car: carName(j.vehicle), plate: v?.plate ?? '', photo: carPicture(j.vehicle, ''), customer: request?.contact_name ?? '', place: request?.address, state: j.state,
        custody: !!j.custody, working: work.some((w) => w.state === 'in_progress'), lead: lead?.name, lead_photo: lead?.photo, eta: dispatch?.state === 'accepted' ? dispatch.eta : undefined,
        href: p.department === 'technical' || p.department === 'quality' ? `/work-orders/${work[0]?.id}` : `/jobs/${j.id}`,
      };
    });
} // prettier-ignore

function peopleOf(p: Person): HomePerson[] {
  if (p.level === 'viewer') return [];
  const list = people.filter((x) => x.id !== p.id && x.level !== 'owner' && x.level !== 'viewer' && x.level !== 'head' && (!p.department || p.department === 'hr' || x.department === p.department)); // prettier-ignore
  const order = ['late', 'working', 'free', 'leave', 'off'];
  const all = list.map((x): HomePerson => {
    const shift = db.shifts.find((s) => s.staff === x.id && s.starts <= ago(0) && s.ends > ago(0));
    const leave = db['leave-requests'].some((l) => l.staff === x.id && l.state === 'approved' && l.starts <= ago(0) && l.ends >= ago(0)); // prettier-ignore
    const out = db.dispatches.find((d) => ['accepted', 'arrived'].includes(d.state) && [d.engineer, d.technician, d.driver].includes(x.id)); // prettier-ignore
    const team = db['team-members'].find((m) => m.staff === x.id && !m.ends)?.team;
    const status = leave ? 'leave' : !shift ? 'off' : out ? 'working' : x.n % 6 === 0 ? 'late' : x.n % 2 ? 'working' : 'free'; // prettier-ignore
    return { id: x.id, name: x.name, title: x.title, photo: x.photo, status, note: team && db.teams.find((t) => t.id === team)?.name }; // prettier-ignore
  });
  return all.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status)).slice(0, 7);
}

export function homeFor(p: Person): HomeView {
  const names = p.level === 'owner' ? ['open_jobs', 'income_today', 'approvals', 'response'] : p.level === 'viewer' ? ['income_month', 'closed_month', 'satisfaction', 'response'] : boards[p.department!]; // prettier-ignore
  const graphs = p.department ? chartsOf[p.department] : ['income', 'services', 'requests'];
  return {
    tiles: names.map((x) => tiles[x]!()),
    needs: p.level === 'viewer' ? [] : needsOf(p),
    jobs: jobsOf(p),
    people: peopleOf(p),
    charts: (p.level === 'employee' ? graphs.slice(0, 1) : graphs).map((x) => charts[x]!()),
  };
}
