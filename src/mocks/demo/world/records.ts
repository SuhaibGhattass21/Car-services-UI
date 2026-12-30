// Turns every story into the records the portal reads. Nothing here is random: the same story gives the same records.
import type { DepartmentCode } from '@/domain/access';
import type { RecordOf } from '@/shared/api/types';
import { ago, ahead, base, clock, dayOf, daysAgo, id, type Kind, say } from '../kit';
import { departmentId, departmentName, who } from '../people';
import * as basics from './basics';
import { type RepairPlan, rank, repairs, type Step, stories, type Story } from './stories';

/** The labour price of each diagnosis: the record carries none, a separate read gives it (R-11). */
export const diagnosisLabor = new Map<string, number>();
const D = 1440;
const at = (s: Story, share: number) => Math.max(1, Math.round(s.age * (1 - share)));
const year = new Date().getFullYear();
const ref = (prefix: string, n: number) => `${prefix}-${year}-${String(n).padStart(6, '0')}`;
let counters: Partial<Record<Kind, number>> = {};
const next = (kind: Kind) => id(kind, (counters[kind] = (counters[kind] ?? 0) + 1));

const crews: Record<number, { engineer?: number; technician?: number; driver?: number; unit: number }> = {
  1: { driver: 12, engineer: 10, unit: 1 },
  2: { technician: 14, unit: 3 },
  3: { driver: 13, engineer: 11, unit: 2 },
  4: { technician: 29, engineer: 28, unit: 4 },
  5: { driver: 30, unit: 5 },
  6: { driver: 13, engineer: 28, unit: 6 },
};
const shopOf = (s: Story) => id('provider', s.shop ?? 1);
const techOf = (s: Story) => (s.n % 2 ? who(16).id : who(18).id);

function build() {
  counters = {};
  const db = {
    'adjustments': [] as RecordOf<'adjustment'>[],
    'allocations': [] as RecordOf<'allocation'>[],
    'answers': [] as RecordOf<'answer'>[],
    'appointments': [] as RecordOf<'appointment'>[],
    'approvals': [] as RecordOf<'approval'>[],
    'attachments': [] as RecordOf<'attachment'>[],
    'consumptions': [] as RecordOf<'consumption'>[],
    'custodies': [] as RecordOf<'custody'>[],
    'delays': [] as RecordOf<'delay'>[],
    'deliveries': [] as RecordOf<'delivery'>[],
    'diagnoses': [] as RecordOf<'diagnosis'>[],
    'dispatches': [] as RecordOf<'dispatch'>[],
    'exception-records': [] as RecordOf<'exception_record'>[],
    'expenses': [] as RecordOf<'expense'>[],
    'fee-components': [] as RecordOf<'fee_component'>[],
    'fee-offers': [] as RecordOf<'fee_offer'>[],
    'handovers': [] as RecordOf<'handover'>[],
    'interactions': [] as RecordOf<'interaction'>[],
    'invoice-lines': [] as RecordOf<'invoice_line'>[],
    'invoices': [] as RecordOf<'invoice'>[],
    'job-holds': [] as RecordOf<'job_hold'>[],
    'jobs': [] as RecordOf<'job'>[],
    'legs': [] as RecordOf<'leg'>[],
    'movements': [] as RecordOf<'movement'>[],
    'part-requests': [] as RecordOf<'part_request'>[],
    'payments': [] as RecordOf<'payment'>[],
    'purchase-lines': [] as RecordOf<'purchase_line'>[],
    'purchases': [] as RecordOf<'purchase'>[],
    'qc-reports': [] as RecordOf<'qc_report'>[],
    'qc-items': [] as RecordOf<'qc_item'>[],
    'quotations': [] as RecordOf<'quotation'>[],
    'quote-lines': [] as RecordOf<'quote_line'>[],
    'release-exceptions': [] as RecordOf<'release_exception'>[],
    'repair-logs': [] as RecordOf<'repair_log'>[],
    'request-items': [] as RecordOf<'request_item'>[],
    'requests': [] as RecordOf<'request'>[],
    'reservations': [] as RecordOf<'reservation'>[],
    'settlements': [] as RecordOf<'settlement'>[],
    'signatures': [] as RecordOf<'signature'>[],
    'submissions': [] as RecordOf<'submission'>[],
    'supplier-offers': [] as RecordOf<'supplier_offer'>[],
    'support-cases': [] as RecordOf<'support_case'>[],
    'claims': [] as RecordOf<'claim'>[],
    'surveys': [] as RecordOf<'survey'>[],
    'tasks': [] as RecordOf<'task'>[],
    'transitions': [] as RecordOf<'transition'>[],
    'triages': [] as RecordOf<'triage'>[],
    'warranties': [] as RecordOf<'warranty'>[],
    'work-orders': [] as RecordOf<'work_order'>[],
    'feedback': [] as RecordOf<'internal_feedback'>[],
    'cash-batches': [] as RecordOf<'cash_batch'>[],
    'tracking': [] as RecordOf<'tracking'>[],
  }; // prettier-ignore

  const moved = (type: string, target: string, current: string, when: number, actor: number, previous?: string, reason?: string) =>
    db.transitions.push({ ...base(when), id: next('transition'), target_type: type, target, previous, current, reason, actor: who(actor).id, occurred: ago(when), correlation: next('correlation') } as never); // prettier-ignore
  const attach = (type: string, target: string, photo: string, purpose: string, visibility: 'customer' | 'operations' | 'related', when: number) =>
    db.attachments.push({ ...base(when), id: next('attachment'), asset: fileFor(photo), target_type: type, target, purpose, visibility }); // prettier-ignore
  const fill = (template: string, work: string, author: string, when: number, failed?: string) => {
    const submission = next('submission');
    db.submissions.push({ ...base(when), id: submission, template, work, author, captured: ago(when) });
    for (const q of basics.questionRows.filter((x) => x.template === template)) {
      const value = { boolean: { value: q.code !== failed }, photo: { asset_ids: [fileFor('engine'), fileFor('wheel')] }, text: { value: q.code === 'codes' ? 'P0301, C1201' : say('A knock at low speed over bumps', 'خبطة على السرعة المنخفضة فوق المطبات') } }[q.kind as 'boolean']; // prettier-ignore
      db.answers.push({ ...base(when), id: next('answer'), submission, question: q.id, status: 'answered', value, ...(q.code === failed ? { note: say('A drop every minute', 'نقطة كل دقيقة') } : {}) } as never); // prettier-ignore
    }
    return submission;
  };
  const task = (dep: DepartmentCode, role: string, kind: string, type: string, target: string, s: Story, state: RecordOf<'task'>['state'], owner?: number, dueIn = 60, when = 40) =>
    db.tasks.push({
      ...base(when), id: next('task'), department: departmentId(dep), role: roleId(role), kind, target_type: type, target, state,
      ...(rank[s.step] >= 3 ? { job: id('job', s.n) } : { request: id('request', s.n) }),
      ...(owner ? { owner: who(owner).id, claimed: ago(Math.round(when / 2)) } : {}), due: dueIn > 0 ? ahead(dueIn) : ago(-dueIn),
      ...(state === 'returned' ? { reason: say('Add a photo of the worn part, please.', 'من فضلك أضف صورة للجزء المتآكل.') } : {}),
    } as never); // prettier-ignore

  for (const s of stories) {
    const r = rank[s.step];
    const is = (...x: Step[]) => x.includes(s.step);
    const request = id('request', s.n);
    const job = id('job', s.n);
    const work = id('work', s.n);
    const item = id('item', s.n);
    const customer = basics.customerRows[s.owner - 1]!;
    const vehicle = id('vehicle', s.owner);
    const plan = repairs[s.service]!;
    const service = basics.serviceOf(s.service);
    const roadside = !s.shop;
    const requestState = r >= 3 ? 'confirmed' : s.step;
    const agent = s.n % 3 === 0 ? 5 : s.n % 3 === 1 ? 4 : 6;

    db.requests.push({
      ...base(s.age, 1 + r), id: request, ref: ref('REQ', 2400 + 34 - s.n), owner: customer.id, guest_phone: basics.phones[s.owner - 1]!, contact_name: customer.full_name,
      verification: r > 0 ? 'manual' : 'pending', ...(r > 0 ? { verified_at: ago(at(s, 0.05)) } : {}), vehicle, channel: s.channel ?? 'call_center', priority: s.scheduled ? 'scheduled' : 'emergency',
      hazard: !!s.hazard, issue: s.issue, address: s.address, lat: s.at[0], lon: s.at[1], method: s.tow ? 'tow' : s.service === 'check' ? 'undecided' : s.scheduled ? 'pickup' : 'roadside', creator: who(agent).id, state: requestState,
      ...(r > 0 ? { district: basics.districtId(s.district) } : {}), ...(s.scheduled ? { preferred_at: clock(s.n % 3 === 0 ? 1 : 2, 11 + (s.n % 4)) } : {}),
    } as never); // prettier-ignore
    db['request-items'].push({ ...base(s.age), id: item, request, service: basics.serviceId(s.service), detail: s.issue }); // prettier-ignore
    db.triages.push({
      ...base(s.age), id: id('triage', s.n), request, starts: s.tow ? 'no' : 'yes', smoke: s.service === 'engine' ? 'yes' : 'no', leak: s.service === 'engine' ? 'unknown' : 'no', hot: s.service === 'engine' ? 'yes' : 'na',
      fuel_smell: 'no', road_hazard: s.hazard ? 'yes' : 'no', preference: s.tow ? 'tow' : 'onsite', notes: s.issue,
      verification: r > 1 ? 'complete' : r === 1 ? (s.n % 2 ? 'required' : 'complete') : 'unassessed', ...(r > 1 ? { verifier: who(agent).id, verified_at: ago(at(s, 0.1)) } : {}),
    }); // prettier-ignore
    moved('request', request, 'submitted', s.age, agent);
    if (r > 0) moved('request', request, 'review', at(s, 0.08), agent, 'submitted');
    if (is('declined', 'cancelled')) moved('request', request, s.step, at(s, 0.3), agent, 'submitted', s.step === 'declined' ? say('Outside the area we serve today', 'خارج المنطقة التي نخدمها حاليًا') : say('The customer found fuel nearby', 'وجد العميل وقودًا بالقرب منه')); // prettier-ignore

    // What the first visit costs, and the deposit.
    const fees = s.tow ? 85_000 + (s.n % 4) * 10_000 : service.low;
    const deposit = Math.round((fees * 0.3) / 1000) * 1000;
    const offer = id('offer', s.n);
    const comps = s.tow
      ? [[say('Tow, first 10 km', 'السحب، أول 10 كم'), 70_000], [say('Extra distance', 'مسافة إضافية'), fees - 70_000]] // prettier-ignore
      : [[say('Call-out', 'زيارة الفريق'), 20_000], [s.scheduled ? say('First check', 'الفحص الأول') : say('Work on the spot', 'العمل في المكان'), fees - 20_000]]; // prettier-ignore
    if (r >= 1 && !is('declined', 'cancelled')) {
      const offered = r >= 2;
      db['fee-offers'].push({
        ...base(at(s, 0.1)), id: offer, request, revision: 1, purpose: 'initial', distance_km: s.tow ? 10 + (s.n % 5) * 2 : undefined, fees, deposit, policy: s.tow ? basics.policyId.towing : basics.policyId.pricing, proposed_by: who(8).id,
        state: r >= 3 ? 'accepted' : s.n === 7 ? 'published' : offered ? 'accepted' : s.n === 5 ? 'approved' : 'draft', ...(offered ? { approved_by: who(7).id, accepted_by: customer.id, accepted_at: ago(at(s, 0.14)) } : {}),
      } as never); // prettier-ignore
      for (const [description, amount] of comps) db['fee-components'].push({ ...base(at(s, 0.1)), id: next('component'), offer, description: description as string, amount: amount as number, service: basics.serviceId(s.service) }); // prettier-ignore
    }
    const pay = (
      amount: number,
      state: 'pending' | 'verified' | 'rejected',
      when: number,
      method: 'cash' | 'instapay',
      withJob = r >= 3,
    ) => {
      const pid = next('payment');
      db.payments.push({
        ...base(when), id: pid, request, ...(withJob ? { job } : {}), method, amount, currency: 'EGP', payer: customer.full_name, received: ago(when), state,
        ...(method === 'instapay' ? { transaction_ref: `IP-${70_000 + s.n * 311 + Number(pid.slice(-3))}`, proof: fileFor('cluster') } : { receiver: who(crews[s.team ?? 1]!.driver ?? 14).id }),
        ...(state !== 'pending' ? { verifier: who(24).id, verified: ago(Math.max(1, when - 9)) } : {}), ...(state === 'rejected' ? { rejection: say('The transfer reference does not match', 'رقم التحويل غير مطابق') } : {}),
      } as never); // prettier-ignore
      return pid;
    };
    const methodOf = s.n % 3 === 0 ? 'cash' : 'instapay';
    if (is('fees') && s.n === 6) pay(deposit, 'pending', 14, 'instapay');
    if (is('held')) {
      pay(deposit, 'rejected', 120, 'instapay');
      db['job-holds'].push({ ...base(118), id: next('hold'), request, department: 'Finance', reason: say('The deposit is not verified', 'العربون غير مؤكد'), next_action: say('Ask the customer for a new transfer photo', 'اطلب من العميل صورة تحويل جديدة'), opened: ago(118) } as never); // prettier-ignore
    }
    if (r < 3) {
      if (is('submitted')) task('customer_service', 'CS', s.hazard ? say('Call back: danger on the road', 'اتصل بالعميل: خطر على الطريق') : say('Confirm the request with the customer', 'أكّد الطلب مع العميل'), 'request', request, s, 'queued', undefined, s.hazard ? 5 : 25, s.age); // prettier-ignore
      if (is('review')) task('operations', 'Ops', say('Set the district and the first fees', 'حدد المنطقة والرسوم الأولى'), 'request', request, s, s.n === 4 ? 'claimed' : 'queued', s.n === 4 ? 8 : undefined, 30, 15); // prettier-ignore
      if (is('fees') && s.n === 6) task('finance', 'Finance', say('Verify the deposit', 'تحقق من العربون'), 'request', request, s, 'queued', undefined, 15, 14); // prettier-ignore
      if (is('held')) task('customer_service', 'CS', say('Ask for a new transfer photo', 'اطلب صورة تحويل جديدة'), 'request', request, s, 'claimed', 4, 40, 90); // prettier-ignore
      if (s.scheduled && !is('declined')) db.appointments.push({ ...base(s.age), id: next('appointment'), request, method: 'pickup', requested: clock(s.n % 3 === 0 ? 1 : 2, 11 + (s.n % 4)), location: s.address, capacity: s.n === 3 ? 'pending' : 'available', state: 'requested' }); // prettier-ignore
      continue;
    }

    const paid = pay(deposit, 'verified', at(s, 0.15), methodOf);
    db.allocations.push({ ...base(at(s, 0.15)), id: next('allocation'), payment: paid, component: db['fee-components'].at(-2)!.id, amount: deposit }); // prettier-ignore
    moved('request', request, 'confirmed', at(s, 0.18), 8, 'fees');

    const jobState = is('confirmed') ? 'confirmed' : is('terminated') ? 'terminated' : r >= 14 ? 'closed' : r === 13 ? 'released' : r === 12 ? 'ready' : 'active'; // prettier-ignore
    const custody = s.tow && r >= 5 ? id('custody', s.n) : undefined;
    db.jobs.push({
      ...base(at(s, 0.18), 1 + r), id: job, ref: ref('JOB', 1800 + 34 - s.n), request, vehicle, owner: customer.id, coordinator: who(s.n % 2 ? 8 : 7).id, initial_offer: offer, custody, state: jobState,
      ...(r >= 14 ? { closed_at: ago(at(s, 0.8)) } : {}),
    } as never); // prettier-ignore
    moved('job', job, 'confirmed', at(s, 0.18), 8);
    if (r > 3) moved('job', job, 'active', at(s, 0.24), 8, 'confirmed');
    if (r >= 12) moved('job', job, 'ready', at(s, 0.7), 22, 'active');
    if (r >= 13) moved('job', job, 'released', at(s, 0.75), 24, 'ready');
    if (r >= 14) moved('job', job, 'closed', at(s, 0.8), 7, 'released');
    if (is('terminated')) moved('job', job, 'terminated', at(s, 0.4), 7, 'active', s.issue);
    if (is('confirmed')) {
      task('operations', 'Ops', say('Send a team', 'أرسل فريقًا'), 'job', job, s, s.n === 12 ? 'claimed' : 'queued', s.n === 12 ? 8 : undefined, 10, 20); // prettier-ignore
      continue;
    }

    if (s.team) {
      const crew = crews[s.team]!;
      const state = is('enroute')
        ? 'accepted'
        : is('onsite', 'towing')
          ? 'arrived'
          : is('terminated')
            ? 'cancelled'
            : 'completed';
      const dispatch = id('dispatch', s.n);
      db.dispatches.push({
        ...base(at(s, 0.3)), id: dispatch, job, team: id('team', s.team), district: basics.districtId(s.district), unit: id('unit', crew.unit), origin: s.address, destination: s.tow ? (s.shop === 2 ? basics.place.second : basics.place.main) : undefined,
        eta: is('enroute') ? ahead(9) : ago(at(s, 0.5)), readiness: { qualifications: true, equipment: true, supplies: true, vehicle_ready: true, checklist: [] }, assigned: ago(at(s, 0.3)), accepted: ago(at(s, 0.33)), state,
        ...(crew.engineer ? { engineer: who(crew.engineer).id } : {}), ...(crew.technician ? { technician: who(crew.technician).id } : {}), ...(crew.driver ? { driver: who(crew.driver).id } : {}),
        ...(state === 'arrived' || state === 'completed' ? { arrived: ago(at(s, 0.45)) } : {}), ...(state === 'completed' ? { finished: ago(at(s, 0.55)) } : {}), ...(state === 'cancelled' ? { reason: s.issue } : {}),
      } as never); // prettier-ignore
      if (s.n === 13) {
        db.dispatches.push({ ...base(34), id: id('dispatch', 100 + s.n), job, team: id('team', 2), district: basics.districtId('CENTRE'), origin: s.address, readiness: {}, assigned: ago(34), state: 'failed', reason: say('The van had a flat tyre', 'إطار سيارة الخدمة كان فارغًا') } as never); // prettier-ignore
        db.delays.push({ ...base(33), id: next('delay'), job, dispatch, source: 'company', starts: ago(33), ends: ago(22), reason: say('First van had a flat tyre, a second team was sent', 'إطار السيارة الأولى كان فارغًا وتم إرسال فريق آخر') }); // prettier-ignore
      }
    }
    if (is('terminated')) continue;

    // The work order. On the road it is the visit itself.
    const workState = is('enroute') ? 'authorized' : is('onsite') ? 'in_progress' : is('towing', 'received') ? 'pending' : is('diagnosed', 'priced', 'quoted') ? 'pending' : is('parts') ? 'authorized' : is('repair') ? 'in_progress' : 'completed'; // prettier-ignore
    db['work-orders'].push({
      ...base(at(s, 0.3), 1 + (r % 5)), id: work, ref: `WO-${4100 - s.n}`, job, item, scope: plan.scope, state: workState, ...(roadside ? {} : { workshop: shopOf(s) }),
      ...(is('failed') ? {} : {}), due: r >= 12 ? ago(at(s, 0.7)) : ahead(180 + (s.n % 5) * 240), notes: s.issue,
    } as never); // prettier-ignore
    moved('work_order', work, 'pending', at(s, 0.3), 8);
    if (['authorized', 'in_progress', 'completed'].includes(workState))
      moved('work_order', work, 'authorized', at(s, 0.5), 17, 'pending');
    if (['in_progress', 'completed'].includes(workState))
      moved('work_order', work, 'in_progress', at(s, 0.55), 16, 'authorized');
    if (workState === 'completed') moved('work_order', work, 'completed', at(s, 0.66), 16, 'in_progress');
    if (r >= 5) for (const [i, p] of plan.photos.entries()) attach('work_order', work, p, i === 2 && r >= 11 ? 'after' : 'before', i === 1 ? 'operations' : 'customer', at(s, 0.5)); // prettier-ignore

    if (custody) custodyOf(s, custody, job, customer.full_name, r);
    if (roadside) {
      if (r >= 14) finish(s, job, work, plan, customer.full_name, fees, comps as [string, number][], []);
      continue;
    }

    // Diagnosis, quote and parts.
    if (r >= 7) {
      const diagnosis = id('diagnosis', s.n);
      if (s.n === 17) diagnosisLabor.set(id('diagnosis', 100 + s.n), plan.labor);
      diagnosisLabor.set(diagnosis, plan.labor);
      if (s.n === 17) db.diagnoses.push({ ...base(at(s, 0.36)), id: id('diagnosis', 100 + s.n), work, workshop: shopOf(s), author: techOf(s), form: fill(basics.templateId.diagnosis, work, techOf(s), at(s, 0.36)), symptoms: plan.symptoms, findings: say('Front shocks look old', 'المساعدان يبدوان قديمين'), components: [plan.components[0]!], proposed: plan.proposed, severity: 'medium', eta: ahead(600), state: 'returned', notes: say('Add the measured play of the links', 'أضف قياس حركة الوصلات') }); // prettier-ignore
      db.diagnoses.push({ ...base(at(s, 0.42)), id: diagnosis, work, workshop: shopOf(s), author: techOf(s), form: fill(basics.templateId.diagnosis, work, techOf(s), at(s, 0.42)), symptoms: plan.symptoms, findings: plan.findings, components: plan.components, proposed: plan.proposed, severity: plan.severity, eta: ahead(420 + (s.n % 4) * 300), state: is('diagnosed') ? 'submitted' : 'validated' }); // prettier-ignore
      if (is('diagnosed')) {
        task('technical', 'Technical', say('Check the diagnosis', 'راجع التشخيص'), 'diagnosis', work, s, 'queued', undefined, 50, 22); // prettier-ignore
        for (const p of plan.parts) db['part-requests'].push({ ...base(at(s, 0.45)), id: next('part'), work, description: p.name, qty: p.qty, unit: p.unit, specification: p.spec, condition: 'new', brand: p.brand, requested_by: techOf(s), needed: ahead(1_500), state: 'sourcing' } as never); // prettier-ignore
        for (const pr of db['part-requests'].slice(-plan.parts.length)) offersFor(pr.id, plan.parts[0]!.cost, s); // prettier-ignore
      }
    }
    const quote = id('quote', s.n);
    const partRows: { id: string; line: string }[] = [];
    if (r >= 8) {
      const quoteState = is('priced') ? 'review' : is('quoted') ? 'published' : 'accepted';
      const cost = plan.labor + plan.parts.reduce((x, p) => x + p.cost * p.qty, 0);
      const sale = plan.labor + 20_000 + plan.parts.reduce((x, p) => x + p.selling * p.qty, 0);
      const discount = s.n % 4 === 0 ? 10_000 : 0;
      db.quotations.push({
        ...base(at(s, 0.46), 2), id: quote, job, ref: ref('Q', 900 + 34 - s.n), revision: 1, kind: 'repair', policy: basics.policyId.pricing, expires: is('priced', 'quoted') ? ahead(5 * D) : ago(at(s, 0.5) - 1), terms: say('Valid for 7 days. 30% deposit before we order parts.', 'صالح لمدة 7 أيام. عربون 30% قبل طلب القطع.'), currency: 'EGP',
        cost_basis: cost, fixed: 10_000, rate: 0.12, minimum: 15_000, company_fee: 20_000, discount, total: sale - discount, deposit: Math.round((sale * 0.3) / 1000) * 1000, state: quoteState, ...(is('priced') ? {} : { issued: ago(at(s, 0.48)) }),
      } as never); // prettier-ignore
      db['quote-lines'].push({ ...base(at(s, 0.46)), id: next('quoteLine'), quote, work, kind: 'labor', description: plan.scope, qty: 1, unit: say('job', 'عمل'), cost: plan.labor, selling: plan.labor + 20_000, discount: 0, fee: 0, total: plan.labor + 20_000 } as never); // prettier-ignore
      for (const p of plan.parts) {
        const line = next('quoteLine');
        const pid = next('part');
        partRows.push({ id: pid, line });
        db['quote-lines'].push({ ...base(at(s, 0.46)), id: line, quote, work, part: pid, kind: 'part', description: p.name, qty: p.qty, unit: p.unit, cost: p.cost, selling: p.selling, discount: 0, fee: 0, total: p.selling * p.qty, brand: p.brand, condition: 'new', warranty: say('6 months', '6 أشهر') } as never); // prettier-ignore
        db['part-requests'].push({ ...base(at(s, 0.45)), id: pid, work, description: p.name, qty: p.qty, unit: p.unit, specification: p.spec, condition: 'new', brand: p.brand, requested_by: techOf(s), needed: ahead(900), state: r >= 10 ? 'issued' : is('parts') ? 'ordered' : 'available' } as never); // prettier-ignore
        offersFor(pid, p.cost, s);
      }
      if (is('priced')) task('finance', 'Finance', say('Review the quote before it goes out', 'راجع عرض السعر قبل إرساله'), 'quotation', quote, s, 'queued', undefined, 35, 30); // prettier-ignore
    }
    if (r >= 9) {
      pay(db.quotations.at(-1)!.deposit, 'verified', at(s, 0.52), methodOf);
      const supplier = plan.parts[0]?.from ?? 5;
      const purchase = id('purchase', s.n);
      const total = plan.parts.reduce((x, p) => x + p.cost * p.qty, 0);
      db.purchases.push({ ...base(at(s, 0.53)), id: purchase, ref: ref('PO', 610 + 34 - s.n), kind: 'job', job, provider: id('provider', supplier), location: s.shop === 2 ? basics.place.second : basics.place.main, terms: say('Pay within 14 days', 'السداد خلال 14 يومًا'), total, revision: 1, state: is('parts') ? 'partial' : r >= 12 ? 'closed' : 'received' } as never); // prettier-ignore
      for (const [i, p] of plan.parts.entries()) {
        const line = next('purchaseLine');
        db['purchase-lines'].push({ ...base(at(s, 0.53)), id: line, purchase, quote_line: partRows[i]!.line, description: p.name, qty: p.qty, unit: p.unit, cost: p.cost } as never); // prettier-ignore
        if (is('parts') && i > 0) continue;
        db.movements.push({ ...base(at(s, 0.56)), id: next('movement'), line, kind: 'receive', qty: p.qty, source: basics.providerRows[supplier - 1]!.name, destination: say('Store', 'المخزن'), receiver: who(20).id, occurred: ago(at(s, 0.56)) } as never); // prettier-ignore
        if (r >= 10) {
          db.movements.push({ ...base(at(s, 0.58)), id: next('movement'), line, work, kind: 'issue', qty: p.qty, source: say('Store', 'المخزن'), destination: s.shop === 2 ? basics.place.second : basics.place.main, receiver: techOf(s), occurred: ago(at(s, 0.58)) } as never); // prettier-ignore
          db.consumptions.push({ ...base(at(s, 0.6)), id: next('consumption'), work, movement: db.movements.at(-1)!.id, description: p.name, qty: p.qty, unit: p.unit, technician: techOf(s) } as never); // prettier-ignore
        }
      }
      if (is('parts')) task('procurement', 'Proc', say('Receive the second part', 'استلم القطعة الثانية'), 'purchase', purchase, s, 'claimed', 20, 200, 120); // prettier-ignore
    }
    if (is('repair')) task('technical', 'Workshop', say('Finish the repair and add photos', 'أكمل الإصلاح وأضف الصور'), 'work_order', work, s, s.n === 20 ? 'claimed' : 'returned', 16, 90, 130); // prettier-ignore

    if (r >= 11) {
      db['repair-logs'].push({ ...base(at(s, 0.66)), id: next('repair'), work, technician: techOf(s), provider: shopOf(s), performed: plan.performed, tests: plan.tests, result: 'pass', completed: ago(at(s, 0.66)), rating: 5, outcome: say('The car drives well', 'السيارة تعمل جيدًا') } as never); // prettier-ignore
      const report = id('qc', s.n);
      if (s.n !== 23) {
        const result = is('qc') ? 'draft' : is('failed') ? 'fail' : s.n === 25 ? 'conditional' : 'pass';
        db['qc-reports'].push({ ...base(at(s, 0.7)), id: report, work, form: fill(basics.templateId.qc, work, who(22).id, at(s, 0.7), is('failed') ? 'leaks' : undefined), method: 'physical', reviewer: who(22).id, findings: is('failed') ? say('Oil is still visible around the sump gasket', 'ما زال الزيت ظاهرًا حول جوان الكارتير') : s.n === 25 ? say('A small scratch on the door, it was there before', 'خدش صغير على الباب كان موجودًا من قبل') : say('All checks passed on the road test', 'نجحت كل الفحوصات في اختبار الطريق'), critical: is('failed'), result, ...(result === 'draft' ? {} : { decided: ago(at(s, 0.71)) }) } as never); // prettier-ignore
        basics.questionRows.filter((q) => q.template === basics.templateId.qc).forEach((q) =>
          db['qc-items'].push({ ...base(at(s, 0.7)), id: next('eligibility'), report, criterion: q.id, result: is('failed') && q.code === 'leaks' ? 'fail' : 'pass', critical: q.critical } as never)); // prettier-ignore
        for (const p of ['wheel', 'engine'])
          attach('qc_report', report, p, 'qc_evidence', 'operations', at(s, 0.7));
        if (result === 'conditional') db['release-exceptions'].push({ ...base(at(s, 0.71)), id: next('exception'), report, findings: say('A small scratch on the door', 'خدش صغير على الباب'), owner: customer.id, accepted: ago(at(s, 0.72)), state: 'accepted' } as never); // prettier-ignore
      }
      if (is('qc')) task('quality', 'QC', s.n === 23 ? say('Check the finished car', 'افحص السيارة بعد الإصلاح') : say('Decide on the finished check', 'اتخذ قرار الفحص'), s.n === 23 ? 'work_order' : 'qc_report', s.n === 23 ? work : report, s, s.n === 23 ? 'queued' : 'claimed', s.n === 23 ? undefined : 22, 45, 70); // prettier-ignore
      if (is('failed')) {
        const again = id('work', 100 + s.n);
        db['work-orders'].push({ ...base(at(s, 0.74)), id: again, ref: `WO-${4200 - s.n}`, job, item, workshop: shopOf(s), correction_of: work, failed_qc: report, scope: say('Replace the sump gasket again and clean', 'إعادة تغيير جوان الكارتير والتنظيف'), due: ahead(240), state: 'in_progress' } as never); // prettier-ignore
        task('technical', 'Workshop', say('Correct the repair after the quality check', 'صحح الإصلاح بعد فحص الجودة'), 'work_order', again, s, 'queued', undefined, 60, 50); // prettier-ignore
      }
    }
    if (r >= 12) finish(s, job, work, plan, customer.full_name, fees, comps as [string, number][], db['quote-lines'].filter((l) => l.quote === quote)); // prettier-ignore
  }

  function offersFor(part: string, cost: number, s: Story) {
    db['supplier-offers'].push({ ...base(at(s, 0.46)), id: next('supplierOffer'), part, provider: id('provider', 5), cost, available: 4, valid_until: ahead(6 * D), terms: say('Delivery today', 'التسليم اليوم') } as never); // prettier-ignore
    db['supplier-offers'].push({ ...base(at(s, 0.46)), id: next('supplierOffer'), part, provider: id('provider', 6), cost: Math.round(cost * 1.12), available: 2, valid_until: ahead(9 * D), terms: say('Delivery tomorrow, original part', 'التسليم غدًا، قطعة أصلية') } as never); // prettier-ignore
  }

  function custodyOf(s: Story, custody: string, job: string, name: string, r: number) {
    const moving = s.step === 'towing';
    const crew = crews[s.team ?? 1]!;
    const driver = who(crew.driver ?? 12);
    const shop = s.shop === 2 ? basics.place.second : basics.place.main;
    db.custodies.push({ ...base(at(s, 0.5)), id: custody, vehicle: id('vehicle', s.owner), opened: ago(at(s, 0.5)), state: r >= 14 ? 'returned' : 'held', ...(r >= 14 ? { returned: ago(at(s, 0.78)) } : {}) } as never); // prettier-ignore
    const sealed = (
      n: number,
      kind: RecordOf<'handover'>['kind'],
      from: string,
      to: string,
      share: number,
      state: RecordOf<'handover'>['state'],
      km: number,
      location: string,
    ) => {
      const h = id('handover', s.n * 10 + n);
      const digest = `${s.n}${n}ab34cd56ef7890`.padEnd(16, '0');
      db.handovers.push({
        ...base(at(s, share)), id: h, custody, job, kind, from_party: from, to_party: to, location, captured: ago(at(s, share)), pin_at: ago(at(s, share)), lat: s.at[0], lon: s.at[1], mileage: basics.vehicleRows[s.owner - 1]!.mileage! + km, fuel_pct: 45,
        exterior: say('Small scratch on the rear door', 'خدش صغير على الباب الخلفي'), interior: say('Clean', 'نظيفة'), damage: n === 1 ? s.issue : say('None', 'لا يوجد'), belongings: say('Child seat, sunglasses', 'مقعد طفل، نظارة شمس'), keys: say('One key', 'مفتاح واحد'), digest, state,
        ...(state === 'verified' ? { verifier: who(8).id, verified_at: ago(Math.max(1, at(s, share) - 12)) } : {}),
      } as never); // prettier-ignore
      const sign = (capacity: string, party: string) => db.signatures.push({ ...base(at(s, share)), id: next('signature'), handover: h, party, capacity, proof: fileFor('interior'), digest, signed_at: ago(at(s, share)) } as never); // prettier-ignore
      sign('field', kind === 'return' ? who(7).name : driver.name);
      if (!(moving && n === 1)) sign('customer', name);
      for (const p of ['damage', 'odometer', 'interior'])
        attach('handover', h, p, 'handover_evidence', 'operations', at(s, share));
      return h;
    };
    const first = sealed(1, 'pickup', name, driver.name, 0.48, moving ? 'pending' : 'verified', 0, s.address);
    db.legs.push({ ...base(at(s, 0.4)), id: next('leg'), job, custody, dispatch: id('dispatch', s.n), kind: 'pickup', mode: 'tow', origin: s.address, destination: shop, offer: id('offer', s.n), departure: first, planned: ago(at(s, 0.45)), started: ago(at(s, 0.5)), ...(moving ? {} : { finished: ago(at(s, 0.56)) }), state: moving ? 'moving' : 'completed' } as never); // prettier-ignore
    if (moving) {
      task('operations', 'Ops', say('Check the pickup photos and signature', 'راجع صور الاستلام والتوقيع'), 'handover', first, s, 'queued', undefined, 20, 12); // prettier-ignore
      return;
    }
    sealed(2, 'workshop', driver.name, who(16).name, 0.56, 'verified', 1, shop);
    if (r < 12) return;
    const home = s.n % 2 === 0;
    const state = r >= 14 ? 'completed' : s.n === 27 ? 'failed' : 'planned';
    const back =
      r >= 14
        ? sealed(3, 'return', who(8).name, name, 0.78, 'verified', 9, home ? s.address : shop)
        : undefined;
    db.deliveries.push({ ...base(at(s, 0.72)), id: next('delivery'), custody, job, method: home ? 'home' : 'collection', location: home ? s.address : shop, recipient: name, planned: r >= 14 ? ago(at(s, 0.78)) : clock(s.n === 25 ? 0 : 1, s.n === 27 ? 13 : 17), state, ...(back ? { return_event: back } : {}), ...(state === 'failed' ? { reason: say('The owner did not answer the phone', 'لم يرد المالك على الهاتف') } : {}) } as never); // prettier-ignore
    if (r < 14) {
      db.legs.push({ ...base(at(s, 0.72)), id: next('leg'), job, custody, kind: 'delivery', mode: home ? 'drive' : 'drive', origin: shop, destination: home ? s.address : shop, planned: clock(1, 16), state: 'planned' } as never); // prettier-ignore
      task('operations', 'Ops', say('Plan the car return', 'خطط لإعادة السيارة'), 'custody', custody, s, 'queued', undefined, 120, 60); // prettier-ignore
    }
  }

  function finish(
    s: Story,
    job: string,
    work: string,
    plan: RepairPlan,
    name: string,
    fees: number,
    comps: [string, number][],
    lines: RecordOf<'quote_line'>[],
  ) {
    const r = rank[s.step];
    const invoice = id('invoice', s.n);
    const total = fees + lines.reduce((x, l) => x + l.total, 0);
    const state = r >= 13 ? 'settled' : s.n === 25 ? 'draft' : 'issued';
    db.invoices.push({ ...base(at(s, 0.72)), id: invoice, ref: ref('INV', 700 + 34 - s.n), revision: 1, job, currency: 'EGP', discount: 0, taxes: 0, total, state, ...(state === 'draft' ? {} : { issued: ago(at(s, 0.73)) }) } as never); // prettier-ignore
    comps.forEach(([description, amount]) => db['invoice-lines'].push({ ...base(at(s, 0.72)), id: next('invoiceLine'), invoice, component: id('component', 1), description, qty: 1, price: amount, discount: 0, total: amount } as never)); // prettier-ignore
    lines.forEach((l) => db['invoice-lines'].push({ ...base(at(s, 0.72)), id: next('invoiceLine'), invoice, quote_line: l.id, description: l.description, qty: l.qty, price: l.selling, discount: 0, total: l.total } as never)); // prettier-ignore
    const payLast = (pState: 'pending' | 'verified', when: number) => {
      const pid = next('payment');
      const method = s.n % 2 ? 'cash' : 'instapay';
      db.payments.push({ ...base(when), id: pid, request: id('request', s.n), job, method, amount: Math.round(total * 0.6), currency: 'EGP', payer: name, received: ago(when), state: pState, ...(method === 'instapay' ? { transaction_ref: `IP-${88_000 + s.n * 97}`, proof: fileFor('cluster') } : { receiver: who(25).id }), ...(pState === 'verified' ? { verifier: who(24).id, verified: ago(Math.max(1, when - 20)) } : {}) } as never); // prettier-ignore
      if (pState === 'verified') db.allocations.push({ ...base(when), id: next('allocation'), payment: pid, invoice_line: db['invoice-lines'].at(-1)!.id, amount: Math.round(total * 0.6) }); // prettier-ignore
    };
    if (r >= 13) payLast('verified', at(s, 0.75));
    else if (s.n === 26) {
      payLast('pending', 21);
      task('finance', 'Finance', say('Verify the last payment', 'تحقق من الدفعة الأخيرة'), 'payment', db.payments.at(-1)!.id, s, 'claimed', 24, 25, 21); // prettier-ignore
    } else task('finance', 'Finance', say('Issue the invoice', 'أصدر الفاتورة'), 'invoice', invoice, s, 'queued', undefined, 55, 80); // prettier-ignore
    if (r < 14) return;
    const scores = [5, 5, 4, 5, 2];
    const n = s.n - 28;
    const words = [say('Fast and polite, thank you!', 'سرعة وأدب، شكرًا لكم!'), say('The team arrived in 25 minutes.', 'وصل الفريق خلال 25 دقيقة.'), say('Good work, the car was ready one day late.', 'عمل جيد لكن السيارة تأخرت يومًا.'), say('I followed every step in the app.', 'تابعت كل خطوة في التطبيق.'), say('The problem came back after a week.', 'عادت المشكلة بعد أسبوع.')]; // prettier-ignore
    db.surveys.push({ ...base(at(s, 0.82)), id: next('survey'), job, invited: ago(at(s, 0.82)), score: scores[n % 5], comments: words[n % 5], responded: ago(at(s, 0.86)) } as never); // prettier-ignore
    const line = lines.find((l) => l.kind === 'part');
    if (line) db.warranties.push({ ...base(at(s, 0.8)), id: next('warranty'), line: line.id, provider: id('provider', plan.parts[0]!.from), terms: say('6 months or 10,000 km.\nParts and labour.\nNormal wear is not covered.', '6 أشهر أو 10,000 كم.\nالقطع والعمل.\nلا يشمل التآكل الطبيعي.'), start_event: say('Day of installation', 'يوم التركيب'), starts: ago(at(s, 0.66)), ends: ahead(180 * D - s.age), exclusions: say('Tyres, accidents', 'الإطارات والحوادث') } as never); // prettier-ignore
  }

  extras();
  return db;

  /** What happens around the jobs: support, approvals, spending, people calling. */
  function extras() {
    const support = (n: number, story: number, kind: RecordOf<'support_case'>['kind'], state: RecordOf<'support_case'>['state'], hours: number, summary: string, more: object = {}) =>
      db['support-cases'].push({ ...base(hours * 60), id: id('case', n), ref: ref('CASE', 320 + 10 - n), customer: id('customer', stories[story - 1]!.owner), job: id('job', story), vehicle: id('vehicle', stories[story - 1]!.owner), kind, summary, priority: n <= 2, opened: ago(hours * 60), state, owner: who(n % 2 ? 3 : 4).id, ...more } as never); // prettier-ignore
    support(
      1,
      32,
      'callback',
      'open',
      3,
      say('The engine light came back after a week', 'عادت لمبة المحرك بعد أسبوع'),
    );
    support(
      2,
      30,
      'warranty',
      'open',
      9,
      say('A front pad makes noise, it is under warranty', 'تيل الفرامل يصدر صوتًا وهو داخل الضمان'),
    );
    support(
      3,
      27,
      'complaint',
      'review',
      26,
      say('The delivery was late by two hours', 'تأخر التسليم ساعتين'),
    );
    support(4, 31, 'complaint', 'resolved', 70, say('The invoice had the wrong plate number', 'رقم اللوحة في الفاتورة خاطئ'), { resolution: say('A corrected invoice was sent', 'تم إرسال فاتورة مصححة') }); // prettier-ignore
    support(5, 28, 'other', 'closed', 120, say('Asked how to book a regular service', 'استفسار عن حجز صيانة دورية'), { resolution: say('Explained the steps in the app', 'تم شرح الخطوات في التطبيق') }); // prettier-ignore
    support(
      6,
      29,
      'dispute',
      'review',
      50,
      say('Does not agree with the battery price', 'اعتراض على سعر البطارية'),
    );
    const warranty = db.warranties[0]?.id;
    const claim = (n: number, of: number, issue: string, more: object = {}) => db.claims.push({ ...base(n * 300), id: id('claim', n), support: id('case', of), coverage: warranty, issue, decision: 'pending', ...more } as never); // prettier-ignore
    claim(1, 2, say('Front pad noise after 900 km', 'صوت من التيل الأمامي بعد 900 كم'));
    claim(2, 1, say('Engine light after spark plug change', 'لمبة المحرك بعد تغيير الشمعات'), { reviewer: who(3).id, eligibility: say('Inside the 6 months', 'داخل مدة الستة أشهر') }); // prettier-ignore
    claim(3, 4, say('Cabin filter came loose', 'فلتر المقصورة غير مثبت'), { decision: 'accepted', reviewer: who(3).id, eligibility: say('Covered', 'مغطى'), resolution: say('Fixed for free', 'تم الإصلاح مجانًا') }); // prettier-ignore
    task('customer_service', 'CS', say('Call the customer about the case', 'اتصل بالعميل بخصوص الشكوى'), 'support_case', id('case', 1), stories[31]!, 'claimed', 4, 30, 100); // prettier-ignore

    const contact = (n: number, owner: number, channel: string, direction: string, hours: number, summary: string, outcome: string, more: object = {}) =>
      db.interactions.push({ ...base(hours * 60), id: id('interaction', n), customer: id('customer', owner), agent: who(4 + (n % 3)).id, channel, direction, occurred: ago(hours * 60), summary, outcome, visibility: 'related', ...more } as never); // prettier-ignore
    contact(1, 1, 'phone', 'inbound', 1, say('Asked when the brakes will be finished', 'سأل عن موعد انتهاء الفرامل'), say('Told: the quote comes today', 'تم إبلاغه: عرض السعر يصل اليوم'), { job: id('job', 16), follow_up: ahead(120) }); // prettier-ignore
    contact(2, 14, 'whatsapp', 'outbound', 3, say('Sent the AC quote', 'إرسال عرض سعر التكييف'), say('Will answer this evening', 'سترد مساء اليوم'), { job: id('job', 18), follow_up: ahead(300) }); // prettier-ignore
    contact(3, 17, 'phone', 'outbound', 2, say('Deposit photo is not clear', 'صورة العربون غير واضحة'), say('Will send a new one', 'سيرسل صورة جديدة'), { request: id('request', 8), follow_up: ago(20) }); // prettier-ignore
    contact(4, 18, 'phone', 'inbound', 3, say('The engine light is on again', 'لمبة المحرك أضاءت مرة أخرى'), say('Opened a support case', 'تم فتح شكوى'), { job: id('job', 32), visibility: 'team' }); // prettier-ignore
    contact(5, 7, 'app', 'inbound', 20, say('Asked for home delivery', 'طلب التوصيل للمنزل'), say('Booked for tomorrow', 'تم الحجز للغد'), { job: id('job', 26), completed: ago(1000) }); // prettier-ignore

    const visit = (n: number, story: number, day: number, hour: number, state: string, more: object = {}) => db.appointments.push({ ...base(900 + n * 50), id: id('appointment', 100 + n), request: id('request', story), method: n % 2 ? 'dropoff' : 'pickup', requested: clock(day, hour), ...(state === 'requested' ? {} : { confirmed: clock(day, hour) }), location: n % 2 ? basics.place.main : stories[story - 1]!.address, assigned: who(8).id, capacity: 'available', state, ...more } as never); // prettier-ignore
    visit(1, 17, -1, 12, 'completed');
    visit(2, 18, 0, 10, 'completed');
    visit(3, 22, 0, 13, 'confirmed');
    visit(4, 25, 0, 16, 'confirmed');
    visit(5, 26, 1, 11, 'rescheduled', { reason: say('The customer is travelling', 'العميل مسافر') });
    visit(6, 31, 1, 14, 'confirmed');

    // Decisions that need two people.
    const adjust = (
      n: number,
      kind: string,
      story: number,
      amount: number,
      state: string,
      reason: string,
      more: object = {},
    ) => {
      const p = db.payments.filter((x) => x.job === id('job', story)).at(-1);
      db.adjustments.push({ ...base(n * 210), id: id('adjustment', n), payment: p?.id, kind, amount, reason, destination: say('The InstaPay account it came from', 'حساب إنستاباي الذي حُوّل منه'), state, ...more } as never); // prettier-ignore
    };
    adjust(
      1,
      'refund',
      32,
      60_000,
      'requested',
      say('One day late and the fault came back', 'تأخير يوم وعودة العطل'),
    );
    adjust(
      2,
      'refund',
      29,
      15_000,
      'approved',
      say('Charged for a service that was not done', 'تم حساب خدمة لم تُنفذ'),
    );
    adjust(3, 'credit', 30, 20_000, 'applied', say('Loyal customer, late delivery', 'عميل دائم وتأخر التسليم'), { payment: undefined, invoice: id('invoice', 30), destination: undefined }); // prettier-ignore
    const vote = (n: number, target_type: string, target: string, action: string, voter: number, capacity: string, when: number, dep: DepartmentCode, reason?: string, decision = 'approve') =>
      db.approvals.push({ ...base(when), id: id('approval', n), target_type, target, revision: 1, action, department: departmentId(dep), voter: who(voter).id, capacity, decision, reason, voted_at: ago(when) } as never); // prettier-ignore
    vote(
      1,
      'adjustment',
      id('adjustment', 1),
      'refund',
      23,
      'finance',
      90,
      'finance',
      say('The amount is right', 'المبلغ صحيح'),
    );
    vote(2, 'adjustment', id('adjustment', 2), 'refund', 23, 'finance', 600, 'finance');
    vote(3, 'adjustment', id('adjustment', 2), 'refund', 1, 'super', 500, 'finance');
    const exception = (n: number, target_type: string, target: string, action: string, requester: number, state: string, reason: string, when: number) =>
      db['exception-records'].push({ ...base(when), id: id('exceptionRecord', n), target_type, target, revision: 1, action, requester: who(requester).id, reason, state } as never); // prettier-ignore
    exception(1, 'job', id('job', 32), 'reopen', 8, 'pending', say('The same fault came back inside the warranty', 'عاد نفس العطل داخل الضمان'), 160); // prettier-ignore
    exception(2, 'handover', id('handover', 151), 'missing_signature', 8, 'pending', say('The owner left before signing, there are photos', 'غادر المالك قبل التوقيع وتوجد صور'), 35); // prettier-ignore
    exception(
      3,
      'job',
      id('job', 30),
      'reopen',
      7,
      'applied',
      say('Noise after the repair', 'صوت بعد الإصلاح'),
      6 * D,
    );
    vote(
      4,
      'job',
      id('job', 32),
      'reopen',
      7,
      'operations',
      120,
      'operations',
      say('Agree, we check it again for free', 'موافق، سنفحصها مجانًا'),
    );
    vote(5, 'handover', id('handover', 151), 'missing_signature', 1, 'super', 25, 'operations');
    vote(
      6,
      'quotation',
      id('quote', 22),
      'discount',
      23,
      'finance',
      200,
      'finance',
      say('Loyal customer', 'عميل دائم'),
    );
    // The owner agreed to these first; the head of the department holds the other seat.
    vote(7, 'quotation', id('quote', 17), 'discount', 1, 'super', 48, 'finance', say('A company with nine cars', 'شركة لديها تسع سيارات')); // prettier-ignore
    vote(8, 'purchase', id('purchase', 101), 'internal_purchase', 1, 'super', 75, 'procurement', say('The vans need tyres before winter', 'سيارات الخدمة تحتاج إطارات قبل الشتاء')); // prettier-ignore
    vote(9, 'work_order', id('work', 14), 'scope_change', 1, 'super', 65, 'technical', say('The owner agreed to the extra repair', 'وافق المالك على الإصلاح الإضافي')); // prettier-ignore
    vote(10, 'work_order', id('work', 24), 'conditional_release', 1, 'super', 55, 'quality', say('Only the horn is late, the owner knows', 'البوق فقط متأخر والمالك يعلم')); // prettier-ignore

    // Holds, purchases for the company, spending and partner payments.
    db['job-holds'].push({ ...base(400), id: next('hold'), request: id('request', 19), job: id('job', 19), work: id('work', 19), department: 'Proc', reason: say('One shock absorber is still with the supplier', 'أحد المساعدين ما زال عند المورد'), next_action: say('Receive the part, then clear the hold', 'استلم القطعة ثم أزل الإيقاف'), opened: ago(400) } as never); // prettier-ignore
    db['job-holds'].push({ ...base(3000), id: next('hold'), request: id('request', 21), job: id('job', 21), department: 'Finance', reason: say('The second deposit was not verified', 'العربون الثاني لم يكن مؤكدًا'), next_action: say('Verify the transfer', 'تحقق من التحويل'), opened: ago(3000), cleared: ago(2800), cleared_by: who(24).id } as never); // prettier-ignore
    const order = (n: number, state: string, total: number, provider: number, more: object) => db.purchases.push({ ...base(n * 500), id: id('purchase', 100 + n), ref: ref('PO', 650 + n), provider: id('provider', provider), location: basics.place.main, terms: say('Pay within 30 days', 'السداد خلال 30 يومًا'), total, revision: 1, state, ...more } as never); // prettier-ignore
    order(1, 'draft', 372_000, 7, { kind: 'internal', department: departmentId('operations') });
    order(2, 'approved', 148_000, 5, { kind: 'job', job: id('job', 20) });
    order(3, 'ordered', 96_000, 6, { kind: 'internal', department: departmentId('technical') });
    order(4, 'draft', 214_000, 5, { kind: 'job', job: id('job', 24) });
    const orderLine = (n: number, purchase: number, name: string, qty: number, cost: number) => db['purchase-lines'].push({ ...base(400), id: id('purchaseLine', 200 + n), purchase: id('purchase', 100 + purchase), description: name, qty, unit: say('piece', 'قطعة'), cost } as never); // prettier-ignore
    orderLine(1, 1, say('Tyres for the service vans', 'إطارات لسيارات الخدمة'), 4, 93_000);
    orderLine(2, 2, say('Brake callipers', 'كاليبر فرامل'), 2, 74_000);
    orderLine(3, 3, say('Torque wrench set', 'طقم مفاتيح عزم'), 1, 96_000);
    orderLine(4, 4, say('Sump gasket and sealant', 'جوان كارتير ومادة مانعة للتسريب'), 2, 107_000);
    task('procurement', 'Proc', say('Compare two offers and choose', 'قارن العرضين واختر'), 'part_request', db['part-requests'].find((p) => p.state === 'sourcing')!.id, stories[15]!, 'queued', undefined, 70, 45); // prettier-ignore

    const spend = (n: number, payee: string, category: string, amount: number, state: string, days: number, more: object = {}) =>
      db.expenses.push({ ...base(days * D + 60), id: id('expense', n), payee, category: basics.lookupId('expense_category', category), amount, incurred: dayOf(daysAgo(days)), document: `D-${3300 + n * 17}`, state, evidence: fileFor('odometer'), ...more } as never); // prettier-ignore
    spend(1, basics.providerRows[2]!.name, 'partner', 180_000, 'draft', 1, {
      job: id('job', 21),
      provider: id('provider', 3),
    });
    spend(2, basics.providerRows[4]!.name, 'parts', 262_000, 'approved', 2, { job: id('job', 20), provider: id('provider', 5), purchase: id('purchase', 20) }); // prettier-ignore
    spend(3, say('Misr Petroleum', 'مصر للبترول'), 'fuel', 74_500, 'draft', 0);
    spend(4, basics.providerRows[7]!.name, 'towing', 95_000, 'approved', 3, {
      job: id('job', 33),
      provider: id('provider', 8),
    });
    spend(5, say('Office rent, Smouha', 'إيجار المكتب، سموحة'), 'office', 1_800_000, 'approved', 20);
    spend(6, basics.providerRows[5]!.name, 'parts', 378_000, 'disputed', 4, {
      job: id('job', 19),
      provider: id('provider', 6),
    });
    spend(7, say('City Cleaning', 'سيتي للنظافة'), 'office', 120_000, 'approved', 9);
    const settle = (n: number, provider: number, amount: number, state: string, more: object = {}) => db.settlements.push({ ...base(n * 700), id: id('settlement', n), provider: id('provider', provider), payee: basics.providerRows[provider - 1]!.name, amount, method: 'bank', reference: `S-${900 + n}`, state, ...more } as never); // prettier-ignore
    settle(1, 5, 262_000, 'pending');
    settle(2, 8, 95_000, 'approved');
    settle(3, 6, 340_000, 'paid', { paid_at: ago(2 * D), proof: fileFor('cluster') });
    settle(4, 3, 150_000, 'paid', { paid_at: ago(6 * D), proof: fileFor('cluster') });
    task('finance', 'Finance', say('Match the partner payment', 'طابق دفعة الشريك'), 'settlement', id('settlement', 2), stories[32]!, 'queued', undefined, 240, 300); // prettier-ignore

    const cash = (n: number, person: number, day: number, expected: number, variance: number, state: string, reason?: string) => db['cash-batches'].push({ ...base(day * D + 90), id: id('batch', n), agent: who(person).id, day: dayOf(daysAgo(day)), expected, actual: expected + variance, variance, state, reason, ...(state === 'settled' ? { reviewer: who(24).id } : {}) } as never); // prettier-ignore
    cash(1, 12, 0, 185_000, 0, 'submitted');
    cash(
      2,
      13,
      0,
      240_000,
      -5_000,
      'submitted',
      say('One 50 pound note was torn', 'ورقة فئة 50 جنيهًا كانت ممزقة'),
    );
    cash(3, 14, 1, 92_000, 0, 'settled');
    cash(4, 30, 1, 130_000, 0, 'settled');
    cash(5, 12, 2, 210_000, -20_000, 'disputed', say('One receipt is missing', 'يوجد إيصال مفقود'));

    const bay = (n: number, story: number, resource: number, from: number, to: number, state = 'booked') => db.reservations.push({ ...base(200), id: id('reservation', n), work: id('work', story), resource: id('resource', resource), starts: clock(0, from), ends: clock(0, to), priority: n % 3, state } as never); // prettier-ignore
    bay(1, 20, 1, 9, 13);
    bay(2, 21, 2, 10, 16);
    bay(3, 24, 1, 13, 15);
    bay(4, 19, 3, 12, 14);
    bay(5, 20, 5, 9, 13);
    bay(6, 21, 6, 10, 16);
    bay(7, 16, 4, 14, 16);
    bay(8, 23, 8, 11, 12);

    const track = (n: number, over: object, state: string) => db.tracking.push({ ...base(80), id: id('tracking', n), device: n % 2 ? `GPS-${20 + n}` : `PHONE-${n}`, authority: id('approval', 1), starts: ago(80), state, ...over } as never); // prettier-ignore
    track(1, { unit: id('unit', 2), job: id('job', 15) }, 'active');
    track(2, { unit: id('unit', 4), job: id('job', 13) }, 'active');
    track(3, { unit: id('unit', 1) }, 'active');
    track(4, { vehicle: id('vehicle', 7), job: id('job', 15) }, 'active');
    track(5, { unit: id('unit', 6) }, 'interrupted');
    db.feedback.push({ ...base(500), id: id('feedback', 1), work: id('work', 21), workshop: id('provider', 1), author: who(16).id, findings: say('The turbo hose is close to its end, tell Operations before the car leaves', 'خرطوم التيربو قرب نهايته، يرجى إبلاغ العمليات قبل خروج السيارة'), recommendations: say('Offer it to the customer at the next service', 'اعرضه على العميل في الصيانة القادمة'), recorded: ago(500) } as never); // prettier-ignore
    task('customer_service', 'CS', say('Confirm the visit of tomorrow', 'أكّد موعد الغد'), 'request', id('request', 5), stories[4]!, 'queued', undefined, 180, 55); // prettier-ignore
    task('hr', 'HR', say('Two certificates end this month', 'شهادتان تنتهيان هذا الشهر'), 'staff', who(12).id, stories[0]!, 'queued', undefined, 600, 200); // prettier-ignore
    // Every demo person has something of their own on My work.
    task(
      'operations',
      'Ops',
      say('Read the new repair prices before they start', 'راجع أسعار الإصلاح الجديدة قبل بدء العمل بها'),
      'policy',
      basics.policyId.pricingNext,
      stories[14]!,
      'claimed',
      1,
      90,
      80,
    );
    task(
      'customer_service',
      'CS',
      say('Call the customer who gave two stars', 'اتصل بالعميل الذي أعطى نجمتين'),
      'support_case',
      id('case', 2),
      stories[30]!,
      'claimed',
      3,
      45,
      70,
    );
    task(
      'customer_service',
      'CS',
      say('Write down what the customer said', 'سجّل ما قاله العميل'),
      'request',
      id('request', 3),
      stories[2]!,
      'returned',
      4,
      35,
      95,
    );
    task(
      'operations',
      'Ops',
      say('Find out why the team was late', 'اعرف سبب تأخر الفريق'),
      'job',
      id('job', 13),
      stories[12]!,
      'claimed',
      7,
      50,
      60,
    );
    task(
      'technical',
      'Technical',
      say('Agree the repair steps with the workshop', 'اتفق مع الورشة على خطوات الإصلاح'),
      'work_order',
      id('work', 19),
      stories[18]!,
      'claimed',
      15,
      75,
      50,
    );
    task(
      'procurement',
      'Proc',
      say('Ask the new supplier for the tax card', 'اطلب البطاقة الضريبية من المورد الجديد'),
      'part_request',
      db['part-requests'][1]!.id,
      stories[16]!,
      'claimed',
      19,
      160,
      90,
    );
    task(
      'quality',
      'QC',
      say('Check the photos of the last three reports', 'راجع صور آخر ثلاثة تقارير'),
      'work_order',
      id('work', 24),
      stories[23]!,
      'claimed',
      21,
      110,
      75,
    );
    task(
      'quality',
      'QC',
      say('Add the brake test numbers', 'أضف أرقام اختبار الفرامل'),
      'work_order',
      id('work', 23),
      stories[22]!,
      'returned',
      22,
      40,
      65,
    );
    task(
      'finance',
      'Finance',
      say('Look at the partner account before payday', 'راجع حساب الشريك قبل موعد الدفع'),
      'settlement',
      id('settlement', 1),
      stories[31]!,
      'claimed',
      23,
      200,
      120,
    );
    task('hr', 'HR', say('Answer the leave asked for next week', 'رد على طلب إجازة الأسبوع القادم'), 'staff', who(5).id, stories[0]!, 'claimed', 26, 150, 85); // prettier-ignore
    task('hr', 'HR', say('Finish the file of the new technician', 'أكمل ملف الفنية الجديدة'), 'staff', who(29).id, stories[0]!, 'claimed', 27, 300, 260); // prettier-ignore
  }
}

/** Evidence photos: the file id carries the picture's position, so a link can be answered without a table. */
const pictures = ['cluster', 'damage', 'engine', 'hall', 'hands', 'headlamp', 'hoist', 'interior', 'odometer', 'tread', 'tyre', 'wheel', 'workshop']; // prettier-ignore
export const fileFor = (picture: string) => id('file', pictures.indexOf(picture) + 1);
export const pictureOf = (file: string) =>
  file.startsWith(id('file', 0).slice(0, 26)) ? pictures[Number(file.slice(-10)) - 1] : undefined;

const roleNames: [string, string, string, DepartmentCode | undefined][] = [
  ['SA', 'Super admin', 'المدير العام للنظام', undefined], ['Manager', 'Department manager', 'مدير قسم', undefined], ['CS', 'Customer service', 'خدمة العملاء', 'customer_service'],
  ['Ops', 'Operations officer', 'مسؤول عمليات', 'operations'], ['OpsManager', 'Operations manager', 'مدير العمليات', 'operations'], ['Fleet', 'Fleet supervisor', 'مشرف الأسطول', 'operations'],
  ['Technical', 'Technical office', 'المكتب الفني', 'technical'], ['Workshop', 'Workshop', 'الورشة', 'technical'], ['Proc', 'Purchasing', 'المشتريات', 'procurement'], ['ProcManager', 'Purchasing manager', 'مدير المشتريات', 'procurement'],
  ['QC', 'Quality inspector', 'مفتش جودة', 'quality'], ['QCManager', 'Quality manager', 'مدير الجودة', 'quality'], ['Finance', 'Accountant', 'محاسب', 'finance'], ['FinanceManager', 'Finance manager', 'مدير مالي', 'finance'],
  ['Cashier', 'Cashier', 'أمين خزينة', 'finance'], ['HR', 'Human resources', 'الموارد البشرية', 'hr'], ['Executive', 'Executive', 'الإدارة العليا', undefined], ['Employee', 'Employee', 'موظف', undefined],
]; // prettier-ignore
export const roleId = (code: string) => id('role', roleNames.findIndex((r) => r[0] === code) + 1);
export const roleRows: RecordOf<'role'>[] = roleNames.map(([code, en, ar, d]) => ({
  ...base(300_000), id: roleId(code), code, label: say(en, ar), active: true, ...(d ? { department: departmentId(d) } : {}),
})); // prettier-ignore

export const jobRecords = build();
export { departmentName };
