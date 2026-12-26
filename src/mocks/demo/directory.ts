// Any id of the demo company in words: a name, a line under it, a photo.
import type { DirectoryEntry } from '@/shared/api/proposed';
import { say } from './kit';
import { departmentName, people } from './people';
import { carPhoto, customerPhoto, servicePlans, serviceId, unitKind, unitPhoto } from './world/basics';
import { db, find } from './world';

type Entry = Omit<DirectoryEntry, 'id'>;
const two = (a: string, b: string, more = '') => {
  const [x, y] = [a, b] as unknown as { en: string; ar: string }[];
  return say(`${x!.en} ${y!.en}${more}`, `${x!.ar} ${y!.ar}${more}`);
};
const index = (list: { id: string }[], of: string) => list.findIndex((x) => x.id === of);
const label = (of?: string) => {
  const l = db.lookups.find((x) => x.id === of);
  return l ? say(l.label_en, l.label_ar) : say('Car', 'سيارة');
};

export const carName = (of: string) => {
  const v = db.vehicles.find((x) => x.id === of);
  return v ? two(label(v.make), label(v.model), ` ${v.model_year}`) : say('Car', 'سيارة');
};
export const carPicture = (of: string, size: '' | '-s' = '-s') => {
  const v = db.vehicles.find((x) => x.id === of);
  const base = v && carPhoto.get(v.model);
  return base ? `${base}${size}.webp` : undefined;
};
export const partPicture = (description: unknown) => {
  const name =
    typeof description === 'object' && description ? (description as { en: string }).en : String(description);
  const table: [RegExp, string][] = [
    [/pad|disc|calliper/i, 'disc'], [/plug/i, 'plug'], [/shock|link/i, 'shock'], [/battery/i, 'battery'], [/filter|pump|clutch|gasket/i, 'filter'], [/tyre/i, 'tyre'], [/oil/i, 'oil'], [/regulator|lamp/i, 'lamp'],
  ]; // prettier-ignore
  const hit = table.find(([r]) => r.test(name));
  return hit ? `/demo/parts/${hit[1]}.webp` : undefined;
};

const record = (name: string, of: string, href: (id: string) => string, title: (r: Record<string, unknown>) => Partial<Entry>): Entry | undefined => {
  const r = find(name, of);
  return r ? { kind: 'record', label: '', href: href(of), ...title(r) } : undefined;
}; // prettier-ignore
const jobLine = (job: unknown) => {
  const j = db.jobs.find((x) => x.id === job);
  return j ? { detail: carName(j.vehicle), photo: carPicture(j.vehicle) } : {};
};
const workLine = (work: unknown) => jobLine(db['work-orders'].find((w) => w.id === work)?.job);

const readers: ((of: string) => Entry | undefined)[] = [
  (of) => {
    const p = people.find((x) => x.id === of);
    return p && { kind: 'person', label: p.name, detail: p.title, photo: p.photo, href: `/people/${of}` };
  },
  (of) => {
    const i = index(db.customers, of);
    return i < 0 ? undefined : { kind: 'customer', label: db.customers[i]!.full_name, photo: customerPhoto[i], href: `/customers/${of}` }; // prettier-ignore
  },
  (of) => {
    const v = db.vehicles.find((x) => x.id === of);
    return v && { kind: 'vehicle', label: carName(of), detail: v.plate, photo: carPicture(of), href: `/vehicles/${of}` };
  },
  (of) => {
    const p = db.providers.find((x) => x.id === of);
    return p && { kind: 'partner', label: p.name, detail: p.address, href: `/procurement/partners/${of}` };
  },
  (of) => {
    const t = db.teams.find((x) => x.id === of);
    return t && { kind: 'team', label: t.name, href: '/dispatch/teams' };
  },
  (of) => {
    const i = index(db['fleet-units'], of);
    if (i < 0) return undefined;
    const u = db['fleet-units'][i]!;
    return { kind: 'unit', label: u.kind, detail: u.plate, photo: unitPhoto(unitKind[i] ?? 'van'), href: `/dispatch/fleet/${of}` };
  },
  (of) => {
    const d = db.departments.find((x) => x.id === of);
    return d && { kind: 'term', label: departmentName(d.code as never) };
  },
  (of) => {
    const d = db.districts.find((x) => x.id === of);
    return d && { kind: 'district', label: d.name };
  },
  (of) => {
    const l = db.lookups.find((x) => x.id === of);
    return l && { kind: 'term', label: label(of) };
  },
  (of) => {
    const s = servicePlans.find((x) => serviceId(x.code) === of);
    return s && { kind: 'term', label: say(s.en, s.ar), photo: `/demo/parts/${s.art}.webp`, href: `/settings/services/${of}` };
  },
  (of) => record('roles', of, () => '/settings/access', (r) => ({ kind: 'term', label: r.label as string })),
  (of) => record('jobs', of, (x) => `/jobs/${x}`, (r) => ({ label: r.ref as string, ...jobLine(of) })),
  (of) => record('requests', of, (x) => `/requests/${x}`, (r) => ({ label: r.ref as string, detail: carName(r.vehicle as string), photo: carPicture(r.vehicle as string) })),
  (of) => record('work-orders', of, (x) => `/work-orders/${x}`, (r) => ({ label: r.ref as string, ...workLine(of), detail: r.scope as string })),
  (of) => record('quotations', of, (x) => `/quotes/${x}`, (r) => ({ label: r.ref as string, ...jobLine(r.job) })),
  (of) => record('invoices', of, (x) => `/finance/invoices/${x}`, (r) => ({ label: r.ref as string, ...jobLine(r.job) })),
  (of) => record('payments', of, (x) => `/finance/payments/${x}`, (r) => ({ label: r.payer as string, detail: (r.transaction_ref as string) ?? say('Cash', 'نقدًا') })),
  (of) => record('purchases', of, (x) => `/procurement/orders/${x}`, (r) => ({ label: r.ref as string, detail: db.providers.find((p) => p.id === r.provider)?.name })),
  (of) => record('part-requests', of, (x) => `/procurement/parts/${x}`, (r) => ({ label: r.description as string, detail: r.brand as string, photo: partPicture(r.description) })),
  (of) => record('support-cases', of, (x) => `/support/${x}`, (r) => ({ label: r.ref as string, detail: r.summary as string })),
  (of) => record('custodies', of, (x) => `/custody/${x}`, (r) => ({ label: carName(r.vehicle as string), detail: db.vehicles.find((v) => v.id === r.vehicle)?.plate, photo: carPicture(r.vehicle as string) })),
  (of) => record('handovers', of, (x) => `/handovers/${x}`, (r) => ({ label: r.location as string, ...jobLine(r.job) })),
  (of) => record('qc-reports', of, (x) => `/quality/${x}`, (r) => ({ label: db['work-orders'].find((w) => w.id === r.work)?.ref ?? say('Quality check', 'فحص الجودة'), ...workLine(r.work) })),
  (of) => record('diagnoses', of, () => '/work-orders', (r) => ({ label: r.findings as string, ...workLine(r.work) })),
  (of) => record('adjustments', of, (x) => `/finance/adjustments/${x}`, (r) => ({ label: r.reason as string, detail: db.payments.find((p) => p.id === r.payment)?.payer })),
  (of) => record('expenses', of, (x) => `/finance/expenses/${x}`, (r) => ({ label: r.payee as string, detail: r.document as string })),
  (of) => record('settlements', of, (x) => `/finance/settlements/${x}`, (r) => ({ label: r.payee as string, detail: r.reference as string })),
  (of) => record('policies', of, (x) => `/settings/policies/${x}`, (r) => ({ label: r.family === 'pricing' ? (r.scope === 'tow' ? say('Towing prices', 'أسعار السحب') : say('Repair prices', 'أسعار الإصلاح')) : say('Deposit rule', 'قاعدة العربون'), detail: say(`Version ${String(r.revision)}`, `الإصدار ${String(r.revision)}`) })),
  (of) => record('templates', of, (x) => `/settings/forms/${x}`, (r) => ({ label: r.code as string })),
  (of) => record('resources', of, () => '/workshop', (r) => ({ label: r.label as string })),
  (of) => record('claims', of, (x) => `/support/claims/${x}`, (r) => ({ label: r.issue as string })),
  (of) => record('warranties', of, () => '/support/warranties', (r) => ({ label: r.start_event as string })),
  (of) => record('dispatches', of, () => '/dispatch', (r) => ({ label: db.teams.find((t) => t.id === r.team)?.name, ...jobLine(r.job) })),
  (of) => record('shifts', of, () => '/people/roster', (r) => ({ label: people.find((p) => p.id === r.staff)?.name, photo: people.find((p) => p.id === r.staff)?.photo })),
  (of) => record('leave-requests', of, () => '/people/leave', (r) => ({ label: people.find((p) => p.id === r.staff)?.name, photo: people.find((p) => p.id === r.staff)?.photo })),
  (of) => record('fee-offers', of, () => '/requests', () => ({ label: say('Fee offer', 'عرض الرسوم') })),
  (of) => record('deliveries', of, () => '/custody/deliveries', (r) => ({ label: r.recipient as string, ...jobLine(r.job) })),
  (of) => record('quote-lines', of, () => '/quotes', (r) => ({ label: r.description as string, photo: partPicture(r.description) })),
  (of) => record('purchase-lines', of, () => '/procurement/orders', (r) => ({ label: r.description as string, photo: partPicture(r.description) })),
]; // prettier-ignore

export function named(of: string): DirectoryEntry | undefined {
  for (const read of readers) {
    const e = read(of);
    if (e) return { id: of, ...e };
  }
  return undefined;
}
