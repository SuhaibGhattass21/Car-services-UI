// Working hours, leave, training, permissions and the company's own records.
import type { RecordOf } from '@/shared/api/types';
import { ago, base, clock, dayOf, daysAgo, id, say } from '../kit';
import { departmentId, people, who } from '../people';
import { lookupId, policyId, providerRows, serviceId, servicePlans } from './basics';
import { roleId } from './records';

type Shift = RecordOf<'shift'>;
const shifts: Shift[] = [];
const attendance: RecordOf<'attendance'>[] = [];
let n = 0;
const now = Date.now();
const hours = (h: number) => new Date(Math.floor(now / 3_600_000) * 3_600_000 + h * 3_600_000).toISOString();
for (const p of people.filter((x) => !['owner', 'viewer'].includes(x.level)))
  for (let day = -6; day <= 6; day++) {
    if ((p.n + day) % 7 === 3) continue; // one day off each week
    const night = p.n % 9 === 0;
    // Today follows the clock of the visitor, so the company is at work at any hour: most are in, some come later.
    const today = day === 0 && !night;
    const from = p.n % 5 === 0 ? 2 : -3 - (p.n % 3);
    const starts = today ? hours(from) : clock(day, night ? 22 : p.n % 4 === 0 ? 12 : 9);
    const ends = today ? hours(from + 8) : clock(night ? day + 1 : day, night ? 6 : p.n % 4 === 0 ? 20 : 17);
    const state: Shift['state'] = ends < new Date(now).toISOString() ? 'completed' : starts < new Date(now).toISOString() ? 'active' : 'planned'; // prettier-ignore
    const shift = id('shift', ++n);
    shifts.push({ ...base(6000), id: shift, staff: p.id, starts, ends, state });
    if (state === 'planned') continue;
    const late = (p.n + day) % 5 === 0 ? 24 : 3;
    const check_in = new Date(new Date(starts).getTime() + late * 60_000).toISOString();
    if (check_in > new Date(now).toISOString()) continue;
    attendance.push({
      ...base(500), id: id('attendance', n), shift, check_in,
      ...(state === 'completed' ? { check_out: new Date(new Date(ends).getTime() + 6 * 60_000).toISOString() } : {}),
      ...(day < -1 ? { reviewer: who(26).id } : {}),
      state: state === 'active' ? 'open' : day < -1 ? 'approved' : p.n === 16 && day === -1 ? 'returned' : 'submitted',
    } as never); // prettier-ignore
  }

const leave = (k: number, person: number, from: number, to: number, category: [string, string], reason: [string, string], state: string, more: object = {}) =>
  ({ ...base(900 + k * 60), id: id('leave', k), staff: who(person).id, starts: clock(from, 0), ends: clock(to, 0), category: say(...category), reason: say(...reason), state, ...more }) as unknown as RecordOf<'leave_request'>; // prettier-ignore
const training = (k: number, person: number, category: RecordOf<'training'>['category'], skill: [string, string], state: string, more: object = {}) =>
  ({ ...base(20_000), id: id('training', k), staff: who(person).id, category, skill: say(...skill), state, ...more }) as unknown as RecordOf<'training'>; // prettier-ignore

const operations: [string, string, RecordOf<'grant_rule'>['scope']][] = [
  ['Ops', 'GET /jobs', 'department'], ['Ops', 'POST /jobs/{id}/dispatch', 'department'], ['Ops', 'POST /tasks/{id}/claim', 'assigned'], ['CS', 'POST /requests', 'organization'], ['CS', 'GET /customers', 'organization'],
  ['Finance', 'POST /payments/{id}/verify', 'department'], ['Finance', 'GET /invoices', 'department'], ['QC', 'POST /qc-reports/{id}/decide', 'department'], ['Workshop', 'POST /repair-logs', 'assigned'], ['Proc', 'POST /purchases', 'department'], ['HR', 'GET /staff', 'organization'], ['Technical', 'POST /diagnoses/{id}/decide', 'department'],
]; // prettier-ignore

const event = (k: number, actor: number, action: string, target_type: string, target: string, before: object, after: object, minutes: number, reason?: string) =>
  ({ ...base(minutes), id: id('audit', k), actor: who(actor).id, action, target_type, target, before_data: before, after_data: after, reason, correlation: id('correlation', 9000 + k), occurred: ago(minutes) }) as unknown as RecordOf<'audit_event'>; // prettier-ignore

export const teamRecords = {
  shifts,
  attendance,
  'leave-requests': [
    leave(
      1,
      5,
      1,
      3,
      ['Annual leave', 'إجازة سنوية'],
      ['Family visit in Cairo', 'زيارة عائلية في القاهرة'],
      'pending',
    ),
    leave(2, 14, 0, 1, ['Sick leave', 'إجازة مرضية'], ['Doctor visit', 'زيارة الطبيب'], 'pending'),
    leave(3, 24, 5, 7, ['Annual leave', 'إجازة سنوية'], ['Trip', 'سفر'], 'pending'),
    leave(
      4,
      16,
      2,
      4,
      ['Annual leave', 'إجازة سنوية'],
      ['Wedding of a relative', 'زفاف أحد الأقارب'],
      'pending',
    ),
    leave(7, 20, 3, 4, ['Annual leave', 'إجازة سنوية'], ['School day of my son', 'يوم مدرسي لابني'], 'pending'), // prettier-ignore
    leave(8, 22, 4, 6, ['Annual leave', 'إجازة سنوية'], ['Travel to Aswan', 'سفر إلى أسوان'], 'pending'), // prettier-ignore
    leave(5, 18, -1, 2, ['Annual leave', 'إجازة سنوية'], ['Rest', 'راحة'], 'approved', {
      reviewer: who(15).id,
    }),
    leave(6, 9, -9, -7, ['Unpaid leave', 'إجازة بدون راتب'], ['Personal', 'أسباب شخصية'], 'rejected', { reviewer: who(7).id }), // prettier-ignore
  ],
  trainings: [
    training(1, 12, 'certificate', ['Heavy vehicle licence', 'رخصة قيادة مركبات ثقيلة'], 'verified', { completed: daysAgo(700), expires: daysAgo(-18), proof: id('file', 3) }), // prettier-ignore
    training(2, 13, 'certificate', ['Heavy vehicle licence', 'رخصة قيادة مركبات ثقيلة'], 'verified', { completed: daysAgo(500), expires: daysAgo(-230), proof: id('file', 3) }), // prettier-ignore
    training(3, 14, 'certificate', ['First aid', 'إسعافات أولية'], 'expired', { completed: daysAgo(760), expires: daysAgo(12), proof: id('file', 3) }), // prettier-ignore
    training(4, 16, 'qualification', ['Brake systems, level 2', 'أنظمة الفرامل، المستوى 2'], 'completed', { completed: daysAgo(4), expires: daysAgo(-720), proof: id('file', 5) }), // prettier-ignore
    training(5, 29, 'onboarding', ['First week: safety and tools', 'الأسبوع الأول: السلامة والأدوات'], 'assigned', { trainer: who(10).id }), // prettier-ignore
    training(6, 4, 'training', ['Calm calls with worried customers', 'التعامل الهادئ مع العميل القلق'], 'assigned', { trainer: who(3).id }), // prettier-ignore
    training(7, 22, 'certificate', ['Vehicle inspection', 'فحص المركبات'], 'verified', { completed: daysAgo(210), expires: daysAgo(-520), proof: id('file', 5) }), // prettier-ignore
    training(8, 8, 'training', ['Map and dispatch board', 'الخريطة ولوحة التوجيه'], 'completed', {
      completed: daysAgo(9),
    }),
    training(9, 20, 'training', ['Comparing supplier offers', 'مقارنة عروض الموردين'], 'assigned', {
      trainer: who(19).id,
    }),
  ],
  evaluations: [[8, 7, 64], [4, 3, 91], [16, 15, 38], [22, 21, 45], [24, 23, 52], [20, 19, 33], [27, 26, 27]].map(([staff, reviewer, count], i) => ({
    ...base(9000), id: id('evaluation', i + 1), staff: who(staff!).id, reviewer: who(reviewer!).id, starts: dayOf(daysAgo(60)), ends: dayOf(daysAgo(30)), task_count: count!,
    comments: [say('Quick and calm under pressure.', 'سريع وهادئ تحت الضغط.'), say('Customers ask for this person by name.', 'العملاء يطلبونه بالاسم.'), say('Careful work, add more photos.', 'عمل دقيق، يُفضل إضافة صور أكثر.')][i % 3]!,
  })), // prettier-ignore
  resources: [
    ['bay', 'Bay 1: lift', 'مكان 1: رافعة', 'Brakes', 'فرامل', 1, 0], ['bay', 'Bay 2: lift', 'مكان 2: رافعة', 'Engine', 'محركات', 1, 0], ['bay', 'Bay 3: alignment', 'مكان 3: ضبط زوايا', 'Suspension', 'تعليق', 1, 0], ['bay', 'Bay 4: electrical', 'مكان 4: كهرباء', 'Electrical', 'كهرباء', 1, 0],
    ['technician', 'Ramy Lotfy', 'رامي لطفي', 'Brakes and engine', 'فرامل ومحركات', 1, 16], ['technician', 'Sameh Hafez', 'سامح حافظ', 'Car electrician', 'كهربائي سيارات', 1, 18], ['equipment', 'Diagnostic computer', 'كمبيوتر التشخيص', 'All cars', 'كل السيارات', 1, 0], ['bay', 'Agami bay 1', 'العجمي، مكان 1', 'Oil and tyres', 'زيت وإطارات', 2, 0],
  ].map(([kind, en, ar, sen, sar, shop, staff], i) => ({ ...base(100_000), id: id('resource', i + 1), workshop: id('provider', shop as number), kind, label: say(en as string, ar as string), specialty: say(sen as string, sar as string), available: i !== 6, ...(staff ? { staff: who(staff as number).id } : {}) }) as unknown as RecordOf<'resource'>), // prettier-ignore
  'staff-roles': people.flatMap((p) => p.roles.map((r, i) => ({ ...base(100_000), id: id('staffRole', p.n * 10 + i), staff: p.id, role: roleId(r), starts: p.since }))), // prettier-ignore
  'grant-rules': operations.map(([role, operation, scope], i) => ({ ...base(90_000), id: id('grant', i + 1), role: roleId(role), operation, scope, active: i !== 9 })), // prettier-ignore
  delegations: [
    { ...base(4000), id: id('delegation', 1), department: departmentId('operations'), manager: who(7).id, delegate: who(8).id, starts: daysAgo(1, 0), ends: daysAgo(-6, 0), reason: say('Manager is travelling for one week', 'المدير مسافر لمدة أسبوع') }, // prettier-ignore
    { ...base(60_000), id: id('delegation', 2), department: departmentId('finance'), manager: who(23).id, delegate: who(24).id, starts: daysAgo(50, 0), ends: daysAgo(43, 0), reason: say('Annual leave', 'إجازة سنوية') }, // prettier-ignore
  ],
  'audit-events': [
    event(1, 1, 'access.page_on', 'staff', who(20).id, { pages: { orders: false } }, { pages: { orders: true } }, 35, say('Covers the buyer this week', 'يغطي مسؤول الشراء هذا الأسبوع')), // prettier-ignore
    event(2, 23, 'quotation.discount', 'quotation', id('quote', 22), { discount: 0 }, { discount: 10_000 }, 200, say('Loyal customer', 'عميل دائم')), // prettier-ignore
    event(
      3,
      24,
      'payment.verify',
      'payment',
      id('payment', 5),
      { state: 'pending' },
      { state: 'verified' },
      260,
    ),
    event(
      4,
      7,
      'exception.approve',
      'job',
      id('job', 32),
      { state: 'closed' },
      { state: 'closed', reopen: 'approved' },
      120,
    ),
    event(
      5,
      4,
      'customer.update',
      'customer',
      id('customer', 1),
      { phone: '[redacted]' },
      { phone: '***' },
      410,
    ),
    event(6, 1, 'policy.approve', 'policy', policyId.pricing, { rate: 0.1, fixed_minor: 8_000 }, { rate: 0.12, fixed_minor: 10_000 }, 129_600, say('New season prices', 'أسعار الموسم الجديد')), // prettier-ignore
    event(7, 22, 'qc.fail', 'qc_report', id('qc', 24), { result: 'draft' }, { result: 'fail' }, 1500, say('Oil leak is still there', 'تسريب الزيت ما زال موجودًا')), // prettier-ignore
    event(
      8,
      26,
      'staff.create',
      'staff',
      who(29).id,
      {},
      { job_title: 'Field technician', active: true },
      5000,
    ),
  ].sort((a, b) => b.occurred.localeCompare(a.occurred)),
  eligibilities: servicePlans.flatMap((s, i) => ['hyundai', 'kia', 'toyota'].map((m, j) => ({ ...base(100_000), id: id('eligibility', i * 10 + j + 5000), service: serviceId(s.code), make: lookupId('make', m) }))), // prettier-ignore
  'bundle-items': [['winter', 'battery'], ['winter', 'electrical'], ['travel', 'oil'], ['travel', 'brakes']].map(([b, s], i) => ({ ...base(100_000), id: id('bundle', i + 1), bundle: lookupId('bundle', b!), service: serviceId(s!) })), // prettier-ignore
  compatibilities: providerRows.slice(0, 7).flatMap((p, i) => ['toyota', 'hyundai'].map((m, j) => ({ ...base(100_000), id: id('compatibility', i * 2 + j + 1), provider: p.id, make: lookupId('make', m), specification: say('Original and equal quality parts', 'قطع أصلية وما يعادلها') }))), // prettier-ignore
};
