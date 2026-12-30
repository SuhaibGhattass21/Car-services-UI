import { http, type HttpHandler } from 'msw';
import type { Notice } from '@/shared/api/proposed';
import { demoOn, me, waitingAsks } from './access';
import { named } from './directory';
import { homeFor } from './home';
import { ago, ahead, id, page, receipt, refuse, say, send } from './kit';
import { departmentId, type Person, whoIs } from './people';
import { metrics } from './reports';
import { add, change, db, find, rows } from './world';
import { commercial, phones } from './world/basics';
import { diagnosisLabor, pictureOf } from './world/records';

type Body = Record<string, unknown>;
const bodyOf = async (request: Request): Promise<Body> => {
  try {
    return (await request.json()) as Body;
  } catch {
    return {};
  }
};
const now = () => new Date().toISOString();
const text = (v: unknown) => (typeof v === 'string' ? v : '');
/** `HttpResponse` for everything the demo answers, nothing when a test plays a role: then the old mocks answer. */
type Args = {
  params: Record<string, string | readonly string[] | undefined>;
  request: Request;
  user: Person;
};
type Answer = (a: Args) => Promise<Response> | Response;
const on =
  (method: 'get' | 'post' | 'patch') =>
  (path: string, answer: Answer): HttpHandler =>
    http[method](`*/api/v1${path}`, async ({ params, request }) => {
      if (!demoOn()) return;
      const user = me();
      if (!user) return refuse(401, 'unauthenticated');
      return (await answer({ params, request, user })) as never;
    });
const get = on('get');
const post = on('post');
const patch = on('patch');
const is = (a: Args) => String(a.params.id);

const jobOf = (work: string) => db['work-orders'].find((w) => w.id === work)?.job;

/** What each command does to the record it is sent to, so the demo reacts like the real thing. */
type Move = (b: Body, a: Args) => Record<string, unknown> | void;
const moves: Record<string, Move> = {
  'requests/triage': (b, a) => {
    const t = db.triages.find((x) => x.request === is(a));
    if (t) change('triages', t.id, { verification: b.verification, notes: b.notes, verifier: a.user.id });
    return { hazard: b.hazard };
  },
  'requests/classify': (b) => ({ state: 'review', district: b.district, hazard: b.hazard }),
  'requests/decide': (b) => ({ state: b.decision === 'accept' ? 'fees' : 'declined' }),
  'requests/cancel': () => ({ state: 'cancelled' }),
  'requests/verify-contact': () => ({ verification: 'manual', verified_at: now() }),
  'requests/offers': (b, a) => {
    const fees = b.fees as { description: string; amount: number }[];
    const offer = add('fee-offers', { request: is(a), revision: 1 + db['fee-offers'].filter((o) => o.request === is(a)).length, purpose: b.purpose, distance_km: b.distance_km, fees: fees.reduce((x, f) => x + f.amount, 0), deposit: b.deposit, policy: b.policy, proposed_by: a.user.id, state: 'draft' }); // prettier-ignore
    fees.forEach((f) => add('fee-components', { offer: offer.id, ...f }));
  },
  'requests/appointments': (b, a) => void add('appointments', { request: is(a), ...b, capacity: 'pending', state: 'requested' }), // prettier-ignore
  'fee-offers/publish': () => ({ state: 'published' }),
  'fee-offers/review': (b, a) => (b.decision === 'approve' ? { state: 'approved', approved_by: a.user.id } : { state: 'rejected', reason: b.reason }), // prettier-ignore
  'appointments/confirm': (b) => ({ state: 'confirmed', confirmed: b.confirmed, assigned: b.assigned, capacity: 'available' }), // prettier-ignore
  'appointments/reschedule': (b) => ({ state: 'rescheduled', requested: b.requested, reason: b.reason }),
  'appointments/complete': () => ({ state: 'completed' }),
  'jobs/dispatch': (b, a) => {
    add('dispatches', { job: is(a), district: db.teams.find((t) => t.id === b.team)?.district, ...b, assigned: now(), state: 'assigned' }); // prettier-ignore
    change('teams', b.team, { status: 'busy' });
    return { state: 'active' };
  },
  'jobs/hold': (b, a) => void add('job-holds', { job: is(a), request: find('jobs', is(a))?.request, department: a.user.roles.find((r) => r !== 'Manager') ?? 'Ops', opened: now(), ...b }), // prettier-ignore
  'job-holds/clear': (_, a) => ({ cleared: now(), cleared_by: a.user.id }),
  'jobs/release': () => ({ state: 'released' }),
  'jobs/close': () => ({ state: 'closed', closed_at: now() }),
  'jobs/terminate': () => ({ state: 'terminated' }),
  'jobs/reopen': () => ({ state: 'active' }),
  'jobs/custody': (b, a) => {
    const c = add('custodies', { vehicle: b.vehicle, opened: now(), state: 'pending' });
    void a;
    return { custody: c.id };
  },
  'jobs/work-orders': (b, a) => void add('work-orders', { ref: `WO-${4300 + Math.floor(Math.random() * 500)}`, job: is(a), ...b, state: 'pending' }), // prettier-ignore
  'jobs/quotes': (b, a) => {
    const lines = (b.lines ?? []) as {
      cost: number;
      selling: number;
      qty: number;
      discount?: number;
      fee?: number;
    }[];
    const sum = (f: (l: (typeof lines)[number]) => number) => lines.reduce((x, l) => x + f(l), 0);
    const total = sum((l) => l.selling * l.qty - (l.discount ?? 0) + (l.fee ?? 0));
    const q = add('quotations', { ...b, lines: undefined, job: is(a), ref: `Q-${new Date().getFullYear()}-000990`, revision: 1 + db.quotations.filter((x) => x.job === is(a)).length, currency: 'EGP', cost_basis: sum((l) => l.cost * l.qty), fixed: 10_000, rate: 0.12, minimum: 15_000, company_fee: sum((l) => l.fee ?? 0), discount: sum((l) => l.discount ?? 0), total, state: 'draft' }); // prettier-ignore
    lines.forEach((l) => add('quote-lines', { quote: q.id, discount: 0, fee: 0, ...l, total: l.selling * l.qty - (l.discount ?? 0) + (l.fee ?? 0) })); // prettier-ignore
  },
  'jobs/invoices': (b, a) => {
    const chosen = [...(b.source_lines as string[]), ...(b.fee_components as string[])];
    type Line = {
      quote_line?: string;
      component?: string;
      description: string;
      qty: number;
      price: number;
      discount: number;
      total: number;
    };
    const lines = chosen.flatMap((x): Line[] => {
      const q = db['quote-lines'].find((l) => l.id === x);
      const f = db['fee-components'].find((l) => l.id === x);
      return q ? [{ quote_line: x, description: q.description, qty: q.qty, price: q.selling, discount: 0, total: q.total }] : f ? [{ component: x, description: f.description, qty: 1, price: f.amount, discount: 0, total: f.amount }] : []; // prettier-ignore
    });
    const inv = add('invoices', { job: is(a), ref: `INV-${new Date().getFullYear()}-000990`, revision: b.previous ? 2 : 1, previous: b.previous, currency: 'EGP', discount: 0, taxes: 0, total: lines.reduce((x, l) => x + l.total, 0), state: 'draft' }); // prettier-ignore
    lines.forEach((l) => add('invoice-lines', { invoice: inv.id, ...l }));
    if (b.previous) change('invoices', b.previous, { state: 'superseded' });
  },
  'tasks/claim': (_, a) => ({ state: 'claimed', owner: a.user.id, claimed: now() }),
  'tasks/submit': () => ({ state: 'submitted' }),
  'tasks/route': (b) => (b.decision === 'approve' ? { state: 'approved', finished: now() } : { state: 'returned', reason: b.reason }), // prettier-ignore
  'tasks/reassign': (b) => ({ state: 'claimed', owner: b.staff }),
  'tasks/cancel': () => ({ state: 'cancelled' }),
  'work-orders/assign': (b) => ({ workshop: b.workshop }),
  'work-orders/transition': (b) => ({ state: { authorize: 'authorized', start: 'in_progress', complete: 'completed', cancel: 'cancelled' }[text(b.event)] }), // prettier-ignore
  'work-orders/qc': (b, a) => void add('qc-reports', { work: is(a), form: b.form, method: b.method, reviewer: a.user.id, findings: b.findings, critical: ((b.items ?? []) as { critical: boolean; result: string }[]).some((i) => i.critical && i.result === 'fail'), result: 'draft' }), // prettier-ignore
  'work-orders/feedback': (b, a) =>
    void add('feedback', { work: is(a), author: a.user.id, recorded: now(), ...b }),
  'diagnoses/submit': () => ({ state: 'submitted' }),
  'diagnoses/decide': (b) => ({ state: { validate: 'validated', return: 'returned', reassign: 'reassigned' }[text(b.decision)], notes: b.reason }), // prettier-ignore
  'diagnoses/revise': (b, a) => void add('diagnoses', { ...find('diagnoses', is(a)), id: crypto.randomUUID(), ...b, created_at: now(), state: 'draft' }), // prettier-ignore
  'quotations/submit': () => ({ state: 'review' }),
  'quotations/review': (b) => ({ state: b.decision === 'approve' ? 'approved' : 'draft' }),
  'quotations/publish': () => ({ state: 'published', issued: now() }),
  'quotations/expire': () => ({ state: 'expired' }),
  'quotations/invalidate': () => ({ state: 'invalidated' }),
  'qc-reports/decide': (b, a) => {
    const work = find('qc-reports', is(a))?.work as string;
    if (b.result === 'pass') change('jobs', jobOf(work), { state: 'ready' });
    return { result: b.result, decided: now() };
  },
  'handovers/submit': (b) => ({
    ...b,
    state: 'pending',
    digest: crypto.randomUUID().replaceAll('-', '').slice(0, 16),
  }),
  'handovers/verify': (b, a) => (b.decision === 'approve' ? { state: 'verified', verifier: a.user.id, verified_at: now() } : { state: 'returned', note: b.reason }), // prettier-ignore
  'custodies/handovers': (b, a) => void add('handovers', { custody: is(a), ...b, state: 'draft' }),
  'legs/transition': (b) => ({ state: { authorize: 'authorized', depart: 'moving', arrive: 'arrived', complete: 'completed', cancel: 'cancelled' }[text(b.event)] }), // prettier-ignore
  'deliveries/outcome': (b, a) => {
    if (b.event === 'complete') change('custodies', find('deliveries', is(a))?.custody, { state: 'returned', returned: now() }); // prettier-ignore
    return { state: { reschedule: 'rescheduled', fail: 'failed', complete: 'completed' }[text(b.event)], reason: b.reason, ...(b.planned ? { planned: b.planned } : {}), ...(b.handover ? { return_event: b.handover } : {}) }; // prettier-ignore
  },
  'dispatches/status': (b) => ({ state: { accept: 'accepted', arrive: 'arrived', finish: 'completed', fail: 'failed', cancel: 'cancelled' }[text(b.event)], ...(b.event === 'accept' ? { accepted: b.captured } : b.event === 'arrive' ? { arrived: b.captured } : { finished: b.captured }), ...(b.reason ? { reason: b.reason } : {}) }), // prettier-ignore
  'part-requests/availability': (b) => ({ state: b.state }),
  'part-requests/cancel': () => ({ state: 'cancelled' }),
  'purchases/authorize': () => ({ state: 'approved' }),
  'purchases/order': () => ({ state: 'ordered' }),
  'purchases/revise': (b, a) => {
    const lines = b.lines as { cost: number; qty: number }[];
    db['purchase-lines'] = db['purchase-lines'].filter((l) => l.purchase !== is(a));
    lines.forEach((l) => add('purchase-lines', { purchase: is(a), ...l }));
    return { state: 'draft', revision: Number(find('purchases', is(a))?.revision ?? 1) + 1, total: lines.reduce((x, l) => x + l.cost * l.qty, 0) }; // prettier-ignore
  },
  'purchases/cancel': () => ({ state: 'cancelled' }),
  'purchases/close': () => ({ state: 'closed' }),
  'purchase-lines/movements': (b, a) => {
    add('movements', { line: is(a), receiver: a.user.id, occurred: now(), ...b });
    const order = find('purchase-lines', is(a))?.purchase;
    if (b.kind === 'receive') change('purchases', order, { state: 'received' });
  },
  'invoices/issue': () => ({ state: 'issued', issued: now() }),
  'payments/verify': (b, a) => ({ state: b.decision === 'verify' ? 'verified' : 'rejected', rejection: b.reason, verifier: a.user.id, verified: now() }), // prettier-ignore
  'payments/allocate': (b, a) => void (b.allocations as object[]).forEach((x) => add('allocations', { payment: is(a), ...x })), // prettier-ignore
  'adjustments/apply': (_, a) => ({
    state: find('adjustments', is(a))?.kind === 'refund' ? 'paid' : 'applied',
  }),
  'cash-batches/settle': (b, a) => ({ state: b.decision === 'settle' ? 'settled' : 'disputed', reason: b.reason, reviewer: a.user.id }), // prettier-ignore
  'expenses/approve': () => ({ state: 'approved' }),
  'expenses/dispute': () => ({ state: 'disputed' }),
  'expenses/void': () => ({ state: 'void' }),
  'settlements/approve': () => ({ state: 'approved' }),
  'settlements/pay': (b) => ({ state: 'paid', ...b }),
  'settlements/reverse': () => ({ state: 'reversed' }),
  'exception-records/apply': () => ({ state: 'applied' }),
  'support-cases/assess': () => ({ state: 'review' }),
  'support-cases/resolve': (b) => ({ state: 'resolved', resolution: b.resolution }),
  'support-cases/close': () => ({ state: 'closed' }),
  'claims/review': (b, a) => ({ eligibility: b.eligibility, reviewer: a.user.id }),
  'claims/decide': (b) => ({ decision: b.decision === 'accept' ? 'accepted' : 'rejected', eligibility: b.eligibility, resolution: b.resolution }), // prettier-ignore
  'interactions/complete': () => ({ completed: now() }),
  'leave-requests/decide': (b, a) => ({ state: b.decision === 'approve' ? 'approved' : 'rejected', reviewer: a.user.id }), // prettier-ignore
  'leave-requests/withdraw': () => ({ state: 'cancelled' }),
  'attendance/review': (b, a) => ({
    state: b.decision === 'approve' ? 'approved' : 'returned',
    reviewer: a.user.id,
  }),
  'attendance/check-out': () => ({ state: 'submitted', check_out: now() }),
  'attendance/correct': (b) => ({ state: 'submitted', check_in: b.check_in, check_out: b.check_out }),
  'shifts/cancel': () => ({ state: 'cancelled' }),
  'shifts/check-in': (_, a) => {
    add('attendance', { shift: is(a), check_in: now(), state: 'open' });
    return { state: 'active' };
  },
  'trainings/complete': (b) => ({ state: 'completed', completed: b.completed, proof: b.proof }),
  'trainings/verify': (_, a) => ({ state: 'verified', verifier: a.user.id }),
  'teams/availability': (b) => ({ status: b.status }),
  'teams/district': (b) => ({ district: b.district }),
  'teams/members': (b, a) => void add('team-members', { team: is(a), ...b }),
  'reservations/release': () => ({ state: 'released' }),
  'reservations/cancel': () => ({ state: 'cancelled' }),
  'templates/publish': () => ({ state: 'published' }),
  'templates/retire': () => ({ state: 'retired' }),
  'policies/approve': (_, a) => ({ state: 'approved', approved_by: a.user.id }),
  'policies/retire': () => ({ state: 'retired' }),
  'services/activate': () => ({ active: true }),
  'services/retire': () => ({ active: false }),
  'staff/suspend': () => ({ active: false }),
  'tracking/end': () => ({ state: 'ended', ends: now() }),
};

/** What a new record starts with when the form does not say. */
const starts: Record<string, (a: Args) => Record<string, unknown>> = {
  payments: () => ({ currency: 'EGP', state: 'pending' }),
  adjustments: () => ({ state: 'requested' }),
  expenses: () => ({ state: 'draft' }),
  settlements: () => ({ state: 'pending' }),
  purchases: () => ({ revision: 1, state: 'draft', ref: `PO-${new Date().getFullYear()}-000990` }),
  'part-requests': (a) => ({ requested_by: a.user.id, state: 'requested' }),
  'exception-records': (a) => ({ requester: a.user.id, state: 'pending' }),
  'support-cases': (a) => ({ ref: `CASE-${new Date().getFullYear()}-000990`, opened: now(), priority: false, owner: a.user.id, state: 'open' }), // prettier-ignore
  claims: () => ({ decision: 'pending' }),
  interactions: (a) => ({ agent: a.user.id }),
  'leave-requests': () => ({ state: 'pending' }),
  shifts: () => ({ state: 'planned' }),
  trainings: () => ({ state: 'assigned' }),
  evaluations: (a) => ({ reviewer: a.user.id, task_count: 12 }),
  reservations: () => ({ state: 'booked' }),
  diagnoses: (a) => ({ author: a.user.id, state: 'draft' }),
  consumptions: (a) => ({ technician: a.user.id }),
  'repair-logs': (a) => ({ technician: a.user.id }),
  deliveries: () => ({ state: 'planned' }),
  legs: () => ({ state: 'planned' }),
  teams: () => ({ status: 'available' }),
  'fleet-units': () => ({ status: 'available' }),
  templates: () => ({ state: 'draft' }),
  policies: () => ({ state: 'draft' }),
  services: () => ({ active: false }),
  customers: () => ({ source: 'call_center', registered_at: now(), actor: crypto.randomUUID() }),
  providers: () => ({ active: true }),
  requests: (a) => ({ ref: `REQ-${new Date().getFullYear()}-002440`, guest_phone: phones[0], contact_name: say('New customer', 'عميل جديد'), verification: 'manual', channel: 'call_center', hazard: false, creator: a.user.id, state: 'submitted' }), // prettier-ignore
  tracking: () => ({ starts: now(), state: 'active' }),
};

/** Whose hours, leave or training a record is about. */
const personOf = (name: string, r: Record<string, unknown>) =>
  name === 'attendance' ? db.shifts.find((s) => s.id === r.shift)?.staff : (r.staff as string | undefined);
const aboutPeople = ['shifts', 'attendance', 'leave-requests', 'trainings', 'evaluations'];
/**
 * An employee sees the tasks and votes of the own department. A department head sees the hours, leave and training of
 * the own people; Human Resources sees everybody's. The two company accounts see all.
 */
const wide = (p: Person) => p.level === 'owner' || p.level === 'viewer' || !p.department;
const readable = (name: string, r: Record<string, unknown>, p: Person) =>
  wide(p) ||
  (aboutPeople.includes(name)
    ? p.department === 'hr' || whoIs(personOf(name, r))?.department === p.department
    : !['tasks', 'approvals'].includes(name) ||
      r.department === departmentId(p.department!) ||
      r.owner === p.id);

function noticesOf(p: Person): Notice[] {
  const read = new Set(readNotices);
  const n = (k: number, tone: Notice['tone'], minutes: number, title: string, detail: string, href: string) => ({ id: id('notice', k), tone, title, detail, at: ago(minutes), read: read.has(id('notice', k)), href }); // prettier-ignore
  const asks = waitingAsks(p).map((a, i) => ({
    id: a.id, tone: 'info' as const, title: say('A colleague asks for a page', 'زميل يطلب فتح صفحة'), detail: whoIs(a.person)!.name, at: a.at, read: read.has(a.id) || i > 2, href: '/team/access',
  })); // prettier-ignore
  const all: Record<string, Notice[]> = {
    customer_service: [
      n(1, 'danger', 4, say('Smoke from a car on Corniche Road', 'دخان من سيارة على الكورنيش'), say('Call back in five minutes', 'اتصل خلال خمس دقائق'), `/requests/${id('request', 1)}`),
      n(2, 'warning', 20, say('A follow-up call is late', 'مكالمة متابعة متأخرة'), say('Magdy Iskandar, deposit photo', 'مجدي إسكندر، صورة العربون'), '/support/follow-ups'),
      n(3, 'success', 63, say('Five stars from Karim Adel', 'خمس نجوم من كريم عادل'), say('Fast and polite, thank you!', 'سرعة وأدب، شكرًا لكم!'), '/support/ratings'),
    ],
    operations: [
      n(4, 'danger', 26, say('Accident in Agami, no team yet', 'حادث في العجمي ولا يوجد فريق بعد'), say('West 1 is free', 'فريق الغرب 1 متاح'), '/dispatch'),
      n(5, 'warning', 22, say('A team had a problem on the way', 'واجه أحد الفرق مشكلة في الطريق'), say('A second team was sent', 'تم إرسال فريق آخر'), '/dispatch'),
      n(6, 'success', 70, say('A car arrived at the workshop', 'وصلت سيارة إلى الورشة'), say('Kia Cerato, bay 4', 'كيا سيراتو، مكان 4'), '/custody'),
    ],
    technical: [
      n(7, 'warning', 50, say('A repair came back from quality', 'عاد إصلاح من فحص الجودة'), say('Oil leak, Renault Megane', 'تسريب زيت، رينو ميجان'), '/work-orders'),
      n(8, 'info', 22, say('A diagnosis waits for your check', 'تشخيص بانتظار مراجعتك'), say('Brakes, Kia Cerato', 'فرامل، كيا سيراتو'), `/work-orders/${id('work', 16)}/diagnosis`),
    ],
    procurement: [
      n(9, 'info', 45, say('Two offers for brake pads', 'عرضان لتيل الفرامل'), say('Compare and choose', 'قارن واختر'), '/procurement/parts'),
      n(10, 'warning', 120, say('One part is still with the supplier', 'قطعة ما زالت عند المورد'), say('Shock absorber, Jeep Grand Cherokee', 'مساعد، جيب جراند شيروكي'), '/procurement/orders'),
    ],
    quality: [
      n(11, 'info', 70, say('A finished car waits for the check', 'سيارة جاهزة بانتظار الفحص'), say('Toyota Corolla, Agami workshop', 'تويوتا كورولا، ورشة العجمي'), '/quality'),
      n(12, 'success', 180, say('First-pass rate is 93% this week', 'نسبة النجاح من أول مرة 93% هذا الأسبوع'), say('Two points better', 'أفضل بنقطتين'), '/quality'),
    ],
    finance: [
      n(13, 'warning', 14, say('A deposit waits for you', 'عربون بانتظار التحقق'), say('InstaPay, Ahmed El Gendy', 'إنستاباي، أحمد الجندي'), '/finance/payments'),
      n(14, 'danger', 90, say('Cash is 50 EGP short', 'عجز 50 جنيهًا في النقدية'), say('Batch of Islam Fathy', 'عهدة إسلام فتحي'), '/finance/cash'),
    ],
    hr: [
      n(15, 'warning', 200, say('First aid certificate ended', 'انتهت شهادة الإسعافات الأولية'), say('Mahmoud Gaber', 'محمود جابر'), '/people/training'),
      n(16, 'info', 60, say('Four leave requests are open', 'أربعة طلبات إجازة مفتوحة'), say('Managers decide them', 'يقررها المديرون'), '/people/roster'),
    ],
  }; // prettier-ignore
  const own = p.department
    ? all[p.department]!
    : p.level === 'owner'
      ? [n(17, 'warning', 90, say('A refund waits for your vote', 'استرداد بانتظار صوتك'), say('600 EGP, Finance agreed', '600 جنيه، وافقت المالية'), '/approvals'), ...all.operations!.slice(0, 1), ...all.finance!.slice(1), ...all.quality!.slice(1)] // prettier-ignore
      : [n(18, 'success', 300, say('The monthly report is ready', 'التقرير الشهري جاهز'), say('Income is 12% up', 'الإيراد أعلى بنسبة 12%'), '/reports')]; // prettier-ignore
  return [...asks, ...own].sort((a, b) => b.at.localeCompare(a.at));
}
let readNotices: string[] = [];
const ended: string[] = [];

const exported: Record<string, { at: number; format: string }> = {};
const uploads = new Set<string>();
const positions: [number, number, number, string][] = [
  [1, 31.2741, 30.0049, 'live'], [2, 31.2098, 29.9312, 'live'], [3, 31.2561, 29.9862, 'live'], [4, 31.2231, 29.9405, 'live'], [5, 31.1011, 29.7702, 'live'], [6, 31.0711, 29.8811, 'stale'],
]; // prettier-ignore
/** The marks move a little on every look, so the map feels alive. */
const drift = (n: number) => Math.sin(Date.now() / 9000 + n * 1.7) * 0.0016;

export const demoApi: HttpHandler[] = [
  get('/home', ({ user }) => send(homeFor(user))),
  get('/directory', ({ request }) => {
    const ids = (new URL(request.url).searchParams.get('ids') ?? '').split(',').filter(Boolean);
    return send({ items: ids.flatMap((x) => named(x) ?? []) });
  }),
  get('/me/notices', ({ user }) => {
    const items = noticesOf(user);
    return send({ items, unread: items.filter((x) => !x.read).length });
  }),
  post('/me/notices/read', async ({ request, user }) => {
    readNotices = [...readNotices, ...((await bodyOf(request)).ids as string[])];
    return receipt(user.id);
  }),

  // Reading that is more than one record.
  get('/auth/sessions', ({ user }) => page([
    { id: id('session', 1), device: say('Chrome on Windows', 'كروم على ويندوز'), created_at: ago(55), expires_at: ahead(425), mfa_at: ago(54), current: true },
    { id: id('session', 2), device: say('Safari on iPhone', 'سفاري على آيفون'), created_at: ago(1500), expires_at: ahead(200) },
  ].filter((s) => !ended.includes(user.id + s.id)))), // prettier-ignore
  post('/auth/sessions/:id/revoke', (a) => {
    ended.push(a.user.id + is(a));
    return receipt(is(a));
  }),
  get('/requests/:id/conversion', (a) => {
    const r = db.requests.find((x) => x.id === is(a));
    const waiting = db.payments.some((p) => p.request === is(a) && p.state === 'verified');
    const accepted = db['fee-offers'].some((o) => o.request === is(a) && ['accepted', 'published', 'approved'].includes(o.state)); // prettier-ignore
    const job = db.jobs.find((j) => j.request === is(a))?.id;
    return send({ id: is(a), state: r?.state, job_id: job, blockers: job ? [] : [...(accepted ? [] : ['offer_not_accepted:Ops']), ...(waiting ? [] : ['deposit_unverified:Finance'])] }); // prettier-ignore
  }),
  post('/requests/:id/confirm', (a) => {
    const r = change('requests', is(a), { state: 'confirmed' });
    const job = add('jobs', { ref: `JOB-${new Date().getFullYear()}-001840`, request: is(a), vehicle: r?.vehicle, owner: r?.owner, coordinator: a.user.id, state: 'confirmed' }); // prettier-ignore
    return receipt(is(a), 3, { related: [job.id] });
  }),
  get('/requests/:id/items', (a) => page(db['request-items'].filter((i) => i.request === is(a)))),
  get('/customers/:id/contact', (a) => {
    const i = db.customers.findIndex((c) => c.id === is(a));
    return i < 0 ? refuse(404, 'not_found') : send({ id: is(a), full_name: db.customers[i]!.full_name, phone: phones[i] ?? phones[0] }); // prettier-ignore
  }),
  get('/vehicles/:id/technical', (a) => {
    const v = db.vehicles.find((x) => x.id === is(a));
    return v ? send({ id: v.id, notes: (v as { notes?: string }).notes, mileage: v.mileage, vin: v.vin }) : refuse(404, 'not_found');
  }),
  get('/providers/:id/commercial', (a) => send({ id: is(a), ...commercial[is(a)] })),
  get('/partners/availability', () => page(db.providers.filter((p) => p.active).map((p) => ({ id: p.id, kind: p.kind, capabilities: p.capabilities, availability: p.availability, name: p.name })))), // prettier-ignore
  get('/reference/:family', ({ params, request }) => {
    const parent = new URL(request.url).searchParams.get('parent');
    if (params.family === 'service') return page(db.services.map((s) => ({ id: s.id, code: s.code, family: 'service', label_en: s.name_en, label_ar: s.name_ar }))); // prettier-ignore
    return page(db.lookups.filter((l) => l.family === params.family && (!parent || l.parent === parent)));
  }),
  get('/districts/:id/eligible', (a) => page(db.teams.filter((t) => t.district === is(a)).map((t) => ({ id: t.id, name: t.name, skills: t.skills, status: t.status })))), // prettier-ignore
  get('/jobs/:id/location', (a) => {
    const j = db.jobs.find((x) => x.id === is(a));
    return send({ subject: j?.vehicle ?? is(a), lat: 31.2098 + drift(2), lon: 29.9312 + drift(5), captured: ago(0), status: 'live' }); // prettier-ignore
  }),
  get('/jobs/:id/quote-revisions', (a) => page(db.quotations.filter((q) => q.job === is(a)).map(({ id: x, ref, revision, kind, state, expires }) => ({ id: x, ref, revision, kind, state, expires })))), // prettier-ignore
  get('/jobs/:id/estimates', (a) => page(db.diagnoses.filter((d) => jobOf(d.work) === is(a) && d.state === 'validated').map((d) => ({ id: d.id, work: d.work, labor: diagnosisLabor.get(d.id) ?? 0, state: d.state })))), // prettier-ignore
  get('/jobs/:id/sourcing', (a) => {
    const parts = db['part-requests'].filter((p) => jobOf(p.work) === is(a)).map((p) => p.id);
    return page(db['supplier-offers'].filter((o) => parts.includes(o.part)));
  }),
  get('/quotations/:id/publication', (a) => {
    const q = db.quotations.find((x) => x.id === is(a));
    return q ? send({ id: q.id, job: q.job, revision: q.revision, state: q.state, expires: q.expires }) : refuse(404, 'not_found'); // prettier-ignore
  }),
  get('/diagnoses/:id/technical-review', (a) => {
    const d = db.diagnoses.find((x) => x.id === is(a));
    return d ? send({ id: d.id, work: d.work, findings: d.findings, components: d.components, proposed: d.proposed, severity: d.severity, state: d.state }) : refuse(404, 'not_found'); // prettier-ignore
  }),
  get('/work-orders/:id/specification', (a) => page(db['part-requests'].filter((p) => p.work === is(a)).map((p) => ({ id: p.id, work: p.work, part: p.id, description: p.description, qty: p.qty, unit: p.unit, brand: p.brand, condition: p.condition })))), // prettier-ignore
  get('/work-orders/:id/qc-result', (a) => page(db['qc-reports'].filter((r) => r.work === is(a)).map((r) => ({ id: r.id, result: r.result, critical: r.critical, findings: r.findings })))), // prettier-ignore
  get('/diagnoses/:id/cost', (a) => {
    const d = db.diagnoses.find((x) => x.id === is(a));
    return d ? send({ id: d.id, labor: diagnosisLabor.get(d.id) ?? 0 }) : refuse(404, 'not_found');
  }),
  get('/work-orders/:id/feedback', (a) =>
    // R-12: written by the workshop, read by Operations and the Super Admin only.
    a.user.level === 'owner' || a.user.roles.some((r) => r === 'Ops' || r === 'OpsManager')
      ? page(db.feedback.filter((f) => f.work === is(a)))
      : refuse(403, 'forbidden')),
  get('/custodies/:id/release-check', (a) => {
    const jobs = db.jobs.filter((j) => j.custody === is(a));
    const blockers = jobs.flatMap((j) => [
      ...(['ready', 'released', 'closed'].includes(j.state) ? [] : ['qc_open:QC']),
      ...(db.invoices.some((i) => i.job === j.id && i.state === 'settled') ? [] : ['job_unsettled:Finance']),
    ]);
    return send({ allowed: blockers.length === 0, blockers, jobs: jobs.map((j) => j.id) });
  }),
  get('/handovers/:id/packet', (a) => {
    const h = db.handovers.find((x) => x.id === is(a));
    return h?.digest ? send({ id: h.id, state: h.state, kind: h.kind, location: h.location, captured: h.captured, pin_at: h.pin_at, digest: h.digest }) : refuse(404, 'not_found'); // prettier-ignore
  }),
  get('/invoices/:id/summary', (a) => {
    const i = db.invoices.find((x) => x.id === is(a));
    if (!i) return refuse(404, 'not_found');
    const paid = i.state === 'settled' ? i.total : db.payments.filter((p) => p.job === i.job && p.state === 'verified').reduce((x, p) => x + p.amount, 0); // prettier-ignore
    return send({ ...i, paid: Math.min(paid, i.total), outstanding: Math.max(0, i.total - paid), lines: db['invoice-lines'].filter((l) => l.invoice === i.id) }); // prettier-ignore
  }),
  get('/invoices/:id/receipt', (a) => {
    const i = db.invoices.find((x) => x.id === is(a));
    if (!i) return refuse(404, 'not_found');
    return send({ id: i.id, ref: i.ref, revision: i.revision, total: i.total, currency: 'EGP', payments: db.payments.filter((p) => p.job === i.job && p.state === 'verified').map((p) => ({ payment: p.id, method: p.method, amount: p.amount, verified: p.verified })) }); // prettier-ignore
  }),
  get('/purchase-lines/:id/balance', (a) => {
    const sum = (k: string) => db.movements.filter((m) => m.line === is(a) && m.kind === k).reduce((x, m) => x + m.qty, 0);
    const [received, issued, returned] = [sum('receive'), sum('issue'), sum('return')];
    return send({ received, issued, returned, available: received - issued - returned });
  }),
  get('/purchases/:id/manager-view', (a) => {
    const p = db.purchases.find((x) => x.id === is(a));
    return p ? send({ ...p, lines: db['purchase-lines'].filter((l) => l.purchase === p.id) }) : refuse(404, 'not_found');
  }),
  post('/forms', async (a) => {
    const b = await bodyOf(a.request);
    const form = add('submissions', { template: b.template, work: b.work, author: a.user.id, captured: b.captured });
    for (const x of (b.answers ?? []) as Body[]) add('answers', { submission: form.id, ...x });
    return receipt(form.id, 1);
  }),
  get('/templates/:id/fields', (a) => page(db.questions.filter((q) => q.template === is(a)))),
  get('/records/:id/version', (a) => {
    for (const name of Object.keys(db)) {
      const r = find(name, is(a));
      if (r) return send({ version: r.version });
    }
    return send({ version: 1 });
  }),
  get('/reports/:report', ({ params }) => page(metrics[String(params.report)] ?? [])),
  get('/fleet/map', () => page([
    ...positions.map(([n, lat, lon, status]) => ({ subject: id('unit', n), lat: lat + drift(n), lon: lon + drift(n + 3), captured: status === 'live' ? ago(0) : ago(13), status })),
    { subject: id('vehicle', 7), lat: 31.2098 + drift(2), lon: 29.9312 + drift(5), captured: ago(0), status: 'live' },
    { subject: id('unit', 7), status: 'unavailable' },
  ])), // prettier-ignore
  get('/tracking/:id/positions', () => page(Array.from({ length: 12 }, (_, i) => ({ id: id('tracking', 500 + i), captured: ago(60 - i * 5), lat: 31.236 - i * 0.0024, lon: 29.96 - i * 0.0026, accuracy_m: 6 + (i % 4) })))), // prettier-ignore

  // My time.
  get('/me/roster', ({ user }) => page(db.shifts.filter((s) => s.staff === user.id).map(({ id: x, starts: from, ends, state }) => ({ id: x, starts: from, ends, state })))), // prettier-ignore
  get('/me/attendance', ({ user }) => {
    const mine = new Set(db.shifts.filter((s) => s.staff === user.id).map((s) => s.id));
    return page(db.attendance.filter((x) => mine.has(x.shift)));
  }),
  get('/me/training', ({ user }) => page(db.trainings.filter((t) => t.staff === user.id))),

  // Files: evidence is a photo from public/demo; a new upload is accepted and shows a photo of a workshop.
  post('/files/start', ({ request }) => {
    const x = crypto.randomUUID();
    uploads.add(x);
    return send({ asset_id: x, upload_url: `${new URL(request.url).origin}/mock-upload/${x}`, expires_at: ahead(10) });
  }),
  post('/files/:id/complete', (a) => receipt(is(a))),
  get('/files/:id/status', (a) => send({ id: is(a), state: 'clean' })),
  get('/files/:id/access', (a) => {
    const picture = pictureOf(is(a)) ?? 'workshop';
    return send({ url: `${new URL(a.request.url).origin}/demo/evidence/${picture}.webp`, expires_at: ahead(2) });
  }),
  post('/exports', async ({ request }) => {
    const x = crypto.randomUUID();
    exported[x] = { at: Date.now(), format: text((await bodyOf(request)).format) };
    return receipt(x, 1);
  }),
  get('/exports/:id/status', (a) => {
    const e = exported[is(a)];
    if (!e) return send({ id: is(a), state: 'expired' });
    return send(Date.now() - e.at < 4000 ? { id: is(a), state: 'running' } : { id: is(a), state: 'ready', asset: id('file', 9), expires: ahead(60) }); // prettier-ignore
  }),

  // Votes: two different people, then the record moves on.
  post('/approvals', async ({ request, user }) => {
    const b = await bodyOf(request);
    const same = db.approvals.filter((v) => v.target === b.target && v.action === b.action && v.revision === b.revision);
    if (same.some((v) => v.voter === user.id)) return refuse(409, 'already_voted');
    const capacity = user.level === 'owner' ? 'super' : 'manager';
    const v = add('approvals', { ...b, department: departmentId(user.department ?? 'finance'), voter: user.id, capacity, voted_at: now() }); // prettier-ignore
    const state = b.decision === 'reject' ? 'rejected' : same.some((x) => (x.capacity === 'super') !== (capacity === 'super') && x.decision === 'approve') ? 'approved' : undefined; // prettier-ignore
    if (state) {
      if (b.target_type === 'adjustment') change('adjustments', b.target, { state });
      const e = db['exception-records'].find((x) => x.target === b.target && x.action === b.action);
      if (e) change('exception-records', e.id, { state });
    }
    return receipt(v.id, 1);
  }),
  post('/call-center/emergencies', async ({ request, user }) => {
    const b = await bodyOf(request);
    const car = b.vehicle as { make: string; model: string; model_year: number; plate: string };
    const v = add('vehicles', { ...car, normalized_plate: car.plate.replaceAll(' ', ''), mileage: 0 });
    const r = add('requests', { ref: `REQ-${new Date().getFullYear()}-002441`, guest_phone: b.phone, contact_name: b.name, verification: 'manual', vehicle: v.id, channel: 'call_center', priority: 'emergency', hazard: (b.triage as { road_hazard?: string })?.road_hazard === 'yes', issue: b.issue, address: b.address, lat: b.lat, lon: b.lon, method: 'undecided', creator: user.id, state: 'submitted' }); // prettier-ignore
    add('triages', { request: r.id, ...(b.triage as object), verification: 'unassessed' });
    return receipt(r.id, 1);
  }),
  patch('/vehicles/:id', async (a) => receipt(is(a), Number(change('vehicles', is(a), await bodyOf(a.request))?.version))), // prettier-ignore
  patch('/records/:id/metadata', async (a) => {
    const { changes } = await bodyOf(a.request);
    for (const name of ['lookups', 'departments', 'roles', 'districts', 'providers', 'services']) if (find(name, is(a))) change(name, is(a), changes as object as Body); // prettier-ignore
    return receipt(is(a));
  }),

  // Every other list, record and command.
  get('/:collection', (a) => {
    const name = String(a.params.collection);
    const list = rows(name);
    const query = [...new URL(a.request.url).searchParams].filter(([k]) => !['limit', 'cursor', 'updated_after', 'starts', 'ends'].includes(k)); // prettier-ignore
    return page((list ?? []).filter((r) => readable(name, r, a.user) && query.every(([k, v]) => r[k] === v)));
  }),
  get('/:collection/:id', (a) => {
    const r = find(String(a.params.collection), is(a));
    return r ? send(r) : refuse(404, 'not_found');
  }),
  post('/:collection', async (a) => {
    const name = String(a.params.collection);
    const body = await bodyOf(a.request);
    const created = add(name, { ...starts[name]?.(a), ...body, ...(name === 'purchases' ? { lines: undefined, total: ((body.lines ?? []) as { cost: number; qty: number }[]).reduce((x, l) => x + l.cost * l.qty, 0) } : {}) }); // prettier-ignore
    if (name === 'purchases') ((body.lines ?? []) as object[]).forEach((l) => add('purchase-lines', { purchase: created.id, ...l })); // prettier-ignore
    if (name === 'requests') ((body.service_ids ?? []) as string[]).forEach((service) => add('request-items', { request: created.id, service })); // prettier-ignore
    return receipt(created.id, 1);
  }),
  post('/:collection/:id/:op', async (a) => {
    const name = String(a.params.collection);
    const body = await bodyOf(a.request);
    const over = moves[`${name}/${String(a.params.op)}`]?.(body, a);
    const row = over ? change(name, is(a), over) : find(name, is(a));
    return receipt(is(a), row?.version ?? 2);
  }),
]; // prettier-ignore
