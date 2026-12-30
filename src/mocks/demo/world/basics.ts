// The parts of the demo company that do not change during a day: places, partners, lists, services, cars and customers.
import type { RecordOf } from '@/shared/api/types';
import { ago, base, daysAgo, id, say } from '../kit';
import { who } from '../people';

const old = base(300_000);
type Lookup = RecordOf<'lookup'>;
let lookups = 0;
const byCode = new Map<string, string>();
const look = (family: string, code: string, en: string, ar: string, parent?: string): Lookup => {
  const row = {
    ...old,
    id: id('lookup', ++lookups),
    family,
    code,
    label_en: en,
    label_ar: ar,
    active: true,
    parent,
  };
  byCode.set(`${family}/${code}`, row.id);
  return row as Lookup;
};
export const lookupId = (family: string, code: string) => byCode.get(`${family}/${code}`)!;

/** make, model, photo, then the names. */
const models: [string, string, string, string, string, string, string][] = [
  ['hyundai', 'accent', 'accent', 'Hyundai', 'هيونداي', 'Accent', 'أكسنت'],
  ['hyundai', 'tucson', 'tucson', 'Hyundai', 'هيونداي', 'Tucson', 'توسان'],
  ['hyundai', 'santa_fe', 'santa-fe', 'Hyundai', 'هيونداي', 'Santa Fe', 'سانتافي'],
  ['kia', 'cerato', 'cerato', 'Kia', 'كيا', 'Cerato', 'سيراتو'],
  ['toyota', 'corolla', 'corolla', 'Toyota', 'تويوتا', 'Corolla', 'كورولا'],
  ['toyota', 'hilux', 'hilux', 'Toyota', 'تويوتا', 'Hilux', 'هايلوكس'],
  ['nissan', 'tiida', 'tiida', 'Nissan', 'نيسان', 'Tiida', 'تيدا'],
  ['nissan', 'x_trail', 'x-trail', 'Nissan', 'نيسان', 'X-Trail', 'إكس تريل'],
  ['mitsubishi', 'lancer', 'lancer', 'Mitsubishi', 'ميتسوبيشي', 'Lancer', 'لانسر'],
  ['renault', 'megane', 'megane', 'Renault', 'رينو', 'Megane', 'ميجان'],
  ['suzuki', 'swift', 'swift', 'Suzuki', 'سوزوكي', 'Swift', 'سويفت'],
  ['opel', 'insignia', 'insignia', 'Opel', 'أوبل', 'Insignia', 'إنسيجنيا'],
  ['mercedes', 'c_class', 'mercedes-c', 'Mercedes-Benz', 'مرسيدس', 'C-Class', 'الفئة C'],
  ['bmw', 'series_3', 'bmw-3', 'BMW', 'بي إم دبليو', '3 Series', 'الفئة الثالثة'],
  ['jeep', 'grand_cherokee', 'cherokee', 'Jeep', 'جيب', 'Grand Cherokee', 'جراند شيروكي'],
];
const makes = [...new Map(models.map((m) => [m[0], m])).values()].map((m) => look('make', m[0], m[3], m[4]));
const modelRows = models.map((m) => look('model', m[1], m[5], m[6], lookupId('make', m[0])));
export const carPhoto = new Map(models.map((m, i) => [modelRows[i]!.id, `/demo/cars/${m[2]}`]));

export const lookupRows: Lookup[] = [
  ...makes,
  ...modelRows,
  look('color', 'white', 'White', 'أبيض'),
  look('color', 'silver', 'Silver', 'فضي'),
  look('color', 'grey', 'Dark grey', 'رمادي داكن'),
  look('color', 'black', 'Black', 'أسود'),
  look('color', 'blue', 'Blue', 'أزرق'),
  look('category', 'roadside', 'Roadside help', 'مساعدة على الطريق'),
  look('category', 'towing', 'Towing', 'سحب السيارات'),
  look('category', 'mechanical', 'Mechanical repair', 'إصلاح ميكانيكي'),
  look('category', 'electrical', 'Electrical and AC', 'كهرباء وتكييف'),
  look('category', 'care', 'Regular care', 'صيانة دورية'),
  look('bundle', 'winter', 'Winter check', 'فحص الشتاء'),
  look('bundle', 'travel', 'Before a long trip', 'قبل السفر الطويل'),
  look('expense_category', 'fuel', 'Fuel', 'وقود'),
  look('expense_category', 'partner', 'Partner workshop', 'ورشة شريكة'),
  look('expense_category', 'parts', 'Spare parts', 'قطع غيار'),
  look('expense_category', 'towing', 'Towing partner', 'شريك سحب'),
  look('expense_category', 'office', 'Office and rent', 'مكتب وإيجار'),
];

export interface ServicePlan {
  code: string;
  en: string;
  ar: string;
  category: string;
  priority: 'emergency' | 'scheduled' | 'either';
  methods: string[];
  low: number;
  minutes: number;
  art: string;
}
/** Money is in piastres, like everywhere in the contract. */
export const servicePlans: ServicePlan[] = [
  { code: 'battery', en: 'Battery help', ar: 'مساعدة البطارية', category: 'roadside', priority: 'emergency', methods: ['roadside', 'onsite'], low: 45_000, minutes: 40, art: 'battery' },
  { code: 'tyre', en: 'Tyre change', ar: 'تغيير إطار', category: 'roadside', priority: 'emergency', methods: ['roadside', 'onsite'], low: 35_000, minutes: 35, art: 'tyre' },
  { code: 'tow', en: 'Tow to a workshop', ar: 'سحب إلى الورشة', category: 'towing', priority: 'emergency', methods: ['tow'], low: 85_000, minutes: 70, art: 'flatbed' },
  { code: 'fuel', en: 'Fuel delivery', ar: 'توصيل وقود', category: 'roadside', priority: 'emergency', methods: ['roadside'], low: 25_000, minutes: 30, art: 'oil' },
  { code: 'brakes', en: 'Brake repair', ar: 'إصلاح الفرامل', category: 'mechanical', priority: 'either', methods: ['pickup', 'dropoff', 'tow'], low: 180_000, minutes: 180, art: 'disc' },
  { code: 'engine', en: 'Engine repair', ar: 'إصلاح المحرك', category: 'mechanical', priority: 'either', methods: ['dropoff', 'tow'], low: 350_000, minutes: 480, art: 'plug' },
  { code: 'suspension', en: 'Suspension repair', ar: 'إصلاح نظام التعليق', category: 'mechanical', priority: 'scheduled', methods: ['pickup', 'dropoff'], low: 220_000, minutes: 240, art: 'shock' },
  { code: 'electrical', en: 'Electrical fault', ar: 'عطل كهربائي', category: 'electrical', priority: 'either', methods: ['onsite', 'dropoff'], low: 90_000, minutes: 120, art: 'lamp' },
  { code: 'ac', en: 'Air conditioning', ar: 'إصلاح التكييف', category: 'electrical', priority: 'scheduled', methods: ['dropoff', 'pickup'], low: 120_000, minutes: 150, art: 'filter' },
  { code: 'oil', en: 'Oil and filter service', ar: 'تغيير الزيت والفلتر', category: 'care', priority: 'scheduled', methods: ['onsite', 'dropoff', 'pickup'], low: 140_000, minutes: 60, art: 'oil' },
  { code: 'check', en: 'Full car check', ar: 'فحص شامل للسيارة', category: 'care', priority: 'scheduled', methods: ['dropoff', 'pickup'], low: 60_000, minutes: 90, art: 'disc' },
]; // prettier-ignore
export const serviceId = (code: string) => id('service', servicePlans.findIndex((s) => s.code === code) + 1);
export const serviceOf = (code: string) => servicePlans.find((s) => s.code === code)!;
export const templateId = { intake: id('template', 1), roadside: id('template', 2), workshop: id('template', 3), diagnosis: id('template', 4), qc: id('template', 5), condition: id('template', 6), draft: id('template', 7) }; // prettier-ignore
export const policyId = { pricing: id('policy', 1), towing: id('policy', 2), deposit: id('policy', 3), pricingNext: id('policy', 4) }; // prettier-ignore

export const serviceRows: RecordOf<'service'>[] = servicePlans.map((s, i) => ({
  ...old,
  id: serviceId(s.code),
  code: s.code,
  revision: i % 4 === 0 ? 2 : 1,
  category: lookupId('category', s.category),
  name_en: s.en,
  name_ar: s.ar,
  description_en: `${s.en}. About ${s.minutes} minutes.`,
  description_ar: `${s.ar}. حوالي ${s.minutes} دقيقة.`,
  priority: s.priority,
  methods: s.methods as never,
  price_mode: s.low > 200_000 ? 'review' : s.low > 80_000 ? 'range' : 'fixed',
  low: s.low,
  high: s.low > 80_000 ? Math.round(s.low * 1.8) : undefined,
  minutes: s.minutes,
  workflow: s.category === 'roadside' ? templateId.roadside : templateId.workshop,
  intake: templateId.intake,
  diagnosis: s.category === 'roadside' ? undefined : templateId.diagnosis,
  qc: templateId.qc,
  pricing: s.category === 'towing' ? policyId.towing : policyId.pricing,
  active: s.code !== 'check',
}));

type Template = RecordOf<'template'>;
const template = (of: string, kind: Template['kind'], code: string, revision: number, over: Partial<Template> = {}): Template => ({
  ...old, id: of, kind, code, revision, rules: {}, state: 'published', ...over,
}); // prettier-ignore
const steps = (...s: [string, string, ...string[]][]) => ({
  steps: s.map(([code, department, ...predecessors]) => ({ code, department, predecessors, approvals: [] as string[], parallel: false })),
}); // prettier-ignore
export const templateRows: Template[] = [
  template(templateId.intake, 'intake', 'emergency-call', 4),
  template(templateId.roadside, 'workflow', 'roadside', 3, {
    rules: steps(['confirm', 'Ops'], ['dispatch', 'Ops', 'confirm'], ['repair', 'Technical', 'dispatch'], ['quality', 'QC', 'repair'], ['payment', 'Finance', 'quality']),
  }),
  template(templateId.workshop, 'workflow', 'workshop', 5, {
    rules: steps(['receive', 'Ops'], ['diagnose', 'Technical', 'receive'], ['quote', 'Finance', 'diagnose'], ['parts', 'Proc', 'quote'], ['repair', 'Workshop', 'parts'], ['quality', 'QC', 'repair'], ['return', 'Ops', 'quality']),
  }),
  template(templateId.diagnosis, 'diagnosis', 'workshop-diagnosis', 2),
  template(templateId.qc, 'qc', 'final-check', 3),
  template(templateId.condition, 'condition', 'car-condition', 2),
  template(templateId.draft, 'intake', 'winter-check', 1, { state: 'draft' }),
]; // prettier-ignore

type Question = RecordOf<'question'>;
let questions = 0;
const ask = (of: string, position: number, code: string, en: string, ar: string, kind: Question['kind'], more: Partial<Question> = {}): Question => ({
  ...old, id: id('question', ++questions), template: of, position, code, label_en: en, label_ar: ar, kind, required: true, critical: false, ...more,
}); // prettier-ignore
export const questionRows: Question[] = [
  ask(templateId.intake, 1, 'starts', 'Does the engine start?', 'هل يعمل المحرك؟', 'boolean'),
  ask(templateId.intake, 2, 'smoke', 'Is there smoke?', 'هل يوجد دخان؟', 'boolean', { critical: true }),
  ask(templateId.intake, 3, 'smoke_from', 'Where does the smoke come from?', 'من أين يخرج الدخان؟', 'choice', { options: ['hood', 'exhaust', 'wheels'], required: false }),
  ask(templateId.intake, 4, 'safe', 'Is the car in a safe place?', 'هل السيارة في مكان آمن؟', 'boolean', { critical: true }),
  ask(templateId.diagnosis, 1, 'sound', 'Unusual sound', 'صوت غير معتاد', 'text', { required: false }),
  ask(templateId.diagnosis, 2, 'codes', 'Fault codes from the computer', 'أكواد الأعطال من الكمبيوتر', 'text', { required: false }),
  ask(templateId.diagnosis, 3, 'photo', 'Photo of the fault', 'صورة العطل', 'photo'),
  ask(templateId.qc, 1, 'brakes', 'The brakes hold under load', 'الفرامل تعمل تحت الحمل', 'boolean', { critical: true }),
  ask(templateId.qc, 2, 'leaks', 'No leaks under the car', 'لا يوجد تسريب أسفل السيارة', 'boolean', { critical: true }),
  ask(templateId.qc, 3, 'wheels', 'The wheel bolts are tight', 'مسامير العجلات مربوطة بإحكام', 'boolean', { critical: true }),
  ask(templateId.qc, 4, 'lights', 'All lights work', 'كل الأنوار تعمل', 'boolean'),
  ask(templateId.qc, 5, 'road', 'Road test finished, no unusual sound', 'تم اختبار الطريق ولا يوجد صوت غير معتاد', 'boolean'),
  ask(templateId.qc, 6, 'clean', 'The car is clean and tools are removed', 'السيارة نظيفة ولا توجد أدوات بداخلها', 'boolean'),
  ask(templateId.condition, 1, 'outside', 'Photo of each side', 'صورة لكل جانب', 'photo'),
  ask(templateId.condition, 2, 'fuel', 'Fuel level', 'مستوى الوقود', 'number'),
  ask(templateId.draft, 1, 'battery', 'Battery test result', 'نتيجة اختبار البطارية', 'choice', { options: ['good', 'weak', 'replace'] }),
  ask(templateId.draft, 2, 'wipers', 'The wipers clean well', 'المساحات تنظف جيدًا', 'boolean', { required: false }),
]; // prettier-ignore

export const policyRows: RecordOf<'policy'>[] = [
  { ...old, id: policyId.pricing, family: 'pricing', scope: 'repair', revision: 3, values: { fixed_minor: 10_000, minimum_minor: 15_000, rate: 0.12, rounding_method: 'nearest_5', eligible_components: ['labor', 'part'] }, effective_at: daysAgo(90), approved_by: who(1).id, state: 'approved' },
  { ...old, id: policyId.towing, family: 'pricing', scope: 'tow', revision: 2, values: { fixed_minor: 60_000, minimum_minor: 85_000, rate: 0.1, rounding_method: 'nearest_10', eligible_components: ['labor', 'part'] }, effective_at: daysAgo(60), approved_by: who(1).id, state: 'approved' },
  { ...old, id: policyId.deposit, family: 'deposit', scope: 'all', revision: 1, values: { schema_version: 1, settings: { percent: 30, minimum_minor: 20_000 } }, effective_at: daysAgo(120), approved_by: who(1).id, state: 'approved' },
  { ...base(2_000), id: policyId.pricingNext, family: 'pricing', scope: 'repair', revision: 4, values: { fixed_minor: 12_000, minimum_minor: 15_000, rate: 0.12, rounding_method: 'nearest_10', eligible_components: ['labor', 'part'] }, state: 'draft' },
]; // prettier-ignore

/** Rough outlines of the areas the teams serve, drawn by hand on the coast of Alexandria. */
const area = (...ring: [number, number][]) => ({ type: 'Polygon', coordinates: [[...ring, ring[0]!]] });
const districts: [string, string, string, ReturnType<typeof area>, boolean][] = [
  ['EAST', 'East: Montaza and Sidi Bishr', 'الشرق: المنتزه وسيدي بشر', area([29.975, 31.255], [30.02, 31.295], [30.07, 31.32], [30.075, 31.27], [30.03, 31.235], [29.99, 31.228]), true],
  ['CENTRE', 'Centre: Smouha and Raml', 'الوسط: سموحة والرمل', area([29.885, 31.215], [29.935, 31.232], [29.975, 31.255], [29.99, 31.228], [29.96, 31.198], [29.905, 31.19]), true],
  ['WEST', 'West: Agami and Dekheila', 'الغرب: العجمي والدخيلة', area([29.7, 31.07], [29.76, 31.12], [29.82, 31.155], [29.86, 31.135], [29.82, 31.08], [29.74, 31.045]), true],
  ['SOUTH', 'South: Amreya and the desert road', 'الجنوب: العامرية والطريق الصحراوي', area([29.76, 31.035], [29.83, 31.075], [29.905, 31.12], [29.95, 31.06], [29.87, 30.98], [29.78, 30.98]), true],
  ['BORG', 'Borg El Arab', 'برج العرب', area([29.49, 30.95], [29.58, 30.96], [29.6, 30.89], [29.52, 30.87]), false],
]; // prettier-ignore
export const districtId = (code: string) => id('district', districts.findIndex((d) => d[0] === code) + 1);
export const districtRows: RecordOf<'district'>[] = districts.map(([code, en, ar, boundary, active]) => ({
  ...old, id: districtId(code), code, name: say(en, ar), boundary: boundary as never, active,
})); // prettier-ignore

type Provider = RecordOf<'provider'>;
const partner = (n: number, en: string, ar: string, kind: Provider['kind'], address: string, capabilities: string[], more: Partial<Provider> = {}): Provider => ({
  ...old, id: id('provider', n), name: say(en, ar), kind, internal: false, phone: `+2034${String(200_000 + n * 7_131)}`, address, contacts: { people: [] }, capabilities, availability: say('Sat to Thu, 9:00 to 18:00', 'السبت إلى الخميس، 9:00 إلى 18:00'), active: true, ...more,
}); // prettier-ignore
export const place = {
  main: say('Main workshop, Smouha', 'الورشة الرئيسية، سموحة'),
  second: say('Second workshop, Agami', 'الورشة الثانية، العجمي'),
};
export const providerRows: Provider[] = [
  partner(1, 'AutoServe Main Workshop', 'ورشة أوتو سيرف الرئيسية', 'workshop', say('14 Victor Emanuel St, Smouha', '14 شارع فيكتور عمانويل، سموحة'), [say('Brakes', 'فرامل'), say('Engine', 'محركات'), say('Suspension', 'تعليق'), say('Electrical', 'كهرباء')], { internal: true, rating: 4.8, lat: 31.2136, lon: 29.9489, contacts: { people: [{ name: 'Dina Kamal', phone: '+201000000001' }] } }),
  partner(2, 'AutoServe Agami Workshop', 'ورشة أوتو سيرف العجمي', 'workshop', say('Km 21, Matrouh Road, Agami', 'الكيلو 21، طريق مطروح، العجمي'), [say('Brakes', 'فرامل'), say('Tyres', 'إطارات'), say('Oil service', 'تغيير زيت')], { internal: true, rating: 4.6, lat: 31.0966, lon: 29.7682 }),
  partner(3, 'Delta Transmission Centre', 'مركز الدلتا لنواقل الحركة', 'workshop', say('Moharam Bek Industrial Area', 'منطقة محرم بك الصناعية'), [say('Gearbox', 'ناقل الحركة'), say('Clutch', 'دبرياج')], { rating: 4.4, lat: 31.1851, lon: 29.9204 }),
  partner(4, 'Pharos Paint and Body', 'فاروس للسمكرة والدهان', 'workshop', say('Abu Qir Road, Mandara', 'طريق أبو قير، المندرة'), [say('Body work', 'سمكرة'), say('Paint', 'دهان')], { rating: 4.1, lat: 31.2784, lon: 30.0121 }),
  partner(5, 'Mediterranean Auto Parts', 'المتوسط لقطع الغيار', 'supplier', say('El Attarin, Alexandria', 'العطارين، الإسكندرية'), [say('Brake parts', 'قطع فرامل'), say('Filters', 'فلاتر'), say('Batteries', 'بطاريات')], { rating: 4.7, lat: 31.1953, lon: 29.9012 }),
  partner(6, 'Nile Genuine Parts', 'النيل لقطع الغيار الأصلية', 'supplier', say('Fouad St, Raml Station', 'شارع فؤاد، محطة الرمل'), [say('Genuine parts', 'قطع أصلية'), say('Suspension', 'تعليق')], { rating: 4.5, lat: 31.2001, lon: 29.9034 }),
  partner(7, 'Corniche Tyres', 'كورنيش للإطارات', 'supplier', say('Sidi Gaber', 'سيدي جابر'), [say('Tyres', 'إطارات'), say('Wheels', 'جنوط')], { rating: 4.2, lat: 31.2202, lon: 29.9413 }),
  partner(8, 'Sea Road Towing', 'طريق البحر للسحب', 'tow', say('Dekheila Port Road', 'طريق ميناء الدخيلة'), [say('Flatbed', 'ونش مسطح'), say('Heavy tow', 'سحب ثقيل')], { rating: 4.3, availability: say('Every day, 24 hours', 'كل يوم، 24 ساعة') }),
  partner(9, 'Alexandria Desert Rescue', 'إنقاذ الإسكندرية الصحراوي', 'tow', say('Desert Road, Km 26', 'الطريق الصحراوي، الكيلو 26'), [say('Flatbed', 'ونش مسطح')], { rating: 3.6, active: false }),
]; // prettier-ignore
export const commercial: Record<string, { pricing: string; terms: string }> = Object.fromEntries(
  providerRows.map((p, i) => [
    p.id,
    {
      pricing: p.kind === 'supplier' ? say('List price less 12%', 'سعر القائمة ناقص 12%') : p.kind === 'tow' ? say('60 EGP for each km after the first 10', '60 جنيهًا لكل كيلومتر بعد أول 10') : say('Hourly labour, 350 EGP', 'أجر الساعة 350 جنيهًا'),
      terms: i % 2 ? say('Pay within 14 days', 'السداد خلال 14 يومًا') : say('Pay within 30 days', 'السداد خلال 30 يومًا'),
    },
  ]),
); // prettier-ignore

type Team = RecordOf<'team'>;
const teams: [string, string, string, string[], Team['status']][] = [
  ['East 1', 'الشرق 1', 'EAST', ['tow', 'battery'], 'busy'],
  ['East 2', 'الشرق 2', 'EAST', ['tyre', 'battery', 'fuel'], 'available'],
  ['Centre 1', 'الوسط 1', 'CENTRE', ['tow', 'electrical'], 'busy'],
  ['Centre 2', 'الوسط 2', 'CENTRE', ['battery', 'tyre', 'fuel'], 'busy'],
  ['West 1', 'الغرب 1', 'WEST', ['tow', 'tyre'], 'available'],
  ['Desert road', 'الطريق الصحراوي', 'SOUTH', ['tow', 'fuel', 'tyre'], 'returning'],
];
export const teamRows: Team[] = teams.map(([en, ar, d, skills, status], i) => ({
  ...old, id: id('team', i + 1), name: say(en, ar), district: districtId(d), skills, status,
})); // prettier-ignore
const crew: [number, number][] = [[1, 12], [1, 10], [2, 14], [3, 13], [3, 11], [4, 28], [4, 29], [5, 30], [6, 13], [6, 28]]; // prettier-ignore
export const memberRows: RecordOf<'team_member'>[] = crew.map(([t, p], i) => ({
  ...old, id: id('member', i + 1), team: id('team', t), staff: who(p).id, starts: daysAgo(60 + i * 9), ...(i === 8 ? { ends: daysAgo(3) } : {}),
})); // prettier-ignore

type Unit = RecordOf<'fleet_unit'>;
const units: [
  string,
  'flatbed' | 'van',
  string,
  number | undefined,
  number | undefined,
  number,
  Unit['status'],
][] = [
  ['ط ن ع 1284', 'flatbed', '3 t', 1, 12, 148_220, 'busy'],
  ['س ر د 5521', 'flatbed', '4 t', 3, 13, 96_410, 'busy'],
  ['ب ج ل 7306', 'van', '800 kg', 2, 14, 71_905, 'available'],
  ['م ص ق 4417', 'van', '800 kg', 4, 29, 58_330, 'busy'],
  ['ع و هـ 9023', 'flatbed', '3 t', 5, 30, 201_770, 'available'],
  ['ق ف ي 3348', 'flatbed', '5 t', 6, 28, 43_180, 'returning'],
  ['ل ن س 6612', 'van', '800 kg', undefined, undefined, 188_940, 'maintenance'],
];
export const unitPhoto = (kind: string) => `/demo/parts/${kind}.webp`;
export const unitKind = units.map((u) => u[1]);
export const unitRows: Unit[] = units.map(([plate, kind, capacity, team, driver, odometer, status], i) => ({
  ...old, id: id('unit', i + 1), plate, kind: kind === 'flatbed' ? say('Flatbed truck', 'ونش مسطح') : say('Service van', 'سيارة خدمة'), capacity, odometer, status,
  ...(team ? { team: id('team', team) } : {}), ...(driver ? { driver: who(driver).id } : {}),
})); // prettier-ignore
const fleetEvent = (n: number, unit: number, kind: RecordOf<'fleet_event'>['kind'], days: number, more: Partial<RecordOf<'fleet_event'>> = {}): RecordOf<'fleet_event'> => ({
  ...base(days * 1440), id: id('fleetEvent', n), unit: id('unit', unit), kind, occurred: daysAgo(days), ...more,
}); // prettier-ignore
export const fleetEventRows = [
  fleetEvent(1, 1, 'fuel', 0, { meter: 148_220, liters: 62 }),
  fleetEvent(2, 1, 'maintenance', 34, { meter: 142_000, next_due: daysAgo(-26), notes: say('Oil, filters and brake check', 'زيت وفلاتر وفحص فرامل') }),
  fleetEvent(3, 1, 'insurance', 351, { next_due: daysAgo(-14), notes: say('Yearly policy', 'وثيقة سنوية') }),
  fleetEvent(4, 2, 'fuel', 1, { meter: 96_310, liters: 70 }),
  fleetEvent(5, 2, 'registration', 340, { next_due: daysAgo(-25) }),
  fleetEvent(6, 3, 'maintenance', 12, { meter: 71_200, next_due: daysAgo(-78) }),
  fleetEvent(7, 4, 'fuel', 0, { meter: 58_320, liters: 41 }),
  fleetEvent(8, 5, 'insurance', 372, { next_due: daysAgo(7), notes: say('Renewal papers sent', 'أُرسلت أوراق التجديد') }),
  fleetEvent(9, 6, 'maintenance', 20, { meter: 42_100, next_due: daysAgo(-70) }),
  fleetEvent(10, 7, 'breakdown', 2, { meter: 188_940, notes: say('Gearbox noise, waiting for a part', 'صوت في ناقل الحركة، بانتظار قطعة') }),
]; // prettier-ignore

/** Customers and their cars: name, photo, car, colour, year, plate, mileage. */
const owners: [string, string, string, string, string, string, number, string, number][] = [
  ['Karim Adel', 'كريم عادل', 'm5', 'cerato', 'white', 'app', 2019, 'س ط ع 4821', 82_400],
  ['Salma Nabil', 'سلمى نبيل', 'w6', 'swift', 'grey', 'call_center', 2014, 'ا ب ج 1234', 121_000],
  ['Mohamed Sorour', 'محمد سرور', 'm1', 'corolla', 'grey', 'call_center', 2007, 'ر ق م 3370', 214_800],
  ['Yasmine Fouad', 'ياسمين فؤاد', 'w4', 'tucson', 'silver', 'app', 2012, 'د ن ل 9186', 148_300],
  ['Omar Shahin', 'عمر شاهين', 'm3', 'lancer', 'silver', 'call_center', 1996, 'ع ب س 2045', 287_100],
  ['Heba Mansi', 'هبة منسي', 'w5', 'accent', 'white', 'app', 2008, 'و ر د 7712', 196_500],
  ['Sherif Wahba', 'شريف وهبة', 'm2', 'mercedes-c', 'silver', 'app', 2010, 'ص ن ع 1000', 133_900],
  ['Nadia Helmy', 'نادية حلمي', 'w3', 'megane', 'grey', 'call_center', 2006, 'ج م ل 6458', 203_700],
  ['Hatem Roushdy', 'حاتم رشدي', 'm9', 'cherokee', 'silver', 'field', 2008, 'ق ط ر 8821', 176_200],
  ['Mariam Botros', 'مريم بطرس', 'w8', 'tiida', 'silver', 'app', 2010, 'ي س ر 5093', 158_600],
  ['Ahmed El Gendy', 'أحمد الجندي', 'm4', 'bmw-3', 'white', 'app', 2009, 'م ل ك 3003', 142_000],
  ['Farida Zaher', 'فريدة زاهر', 'w1', 'santa-fe', 'blue', 'app', 2015, 'ن و ر 2468', 98_750],
  ['Walid Kassem', 'وليد قاسم', 'm12', 'hilux', 'silver', 'field', 2009, 'ط ر ق 7540', 265_400],
  ['Dalia Abaza', 'داليا أباظة', 'w2', 'insignia', 'grey', 'app', 2011, 'ف ر ح 1177', 129_300],
  ['Tamer Zidan', 'تامر زيدان', 'm5', 'x-trail', 'black', 'call_center', 2009, 'ب ح ر 6644', 171_800],
  ['Ingy Sabry', 'إنجي صبري', 'w9', 'cerato', 'white', 'app', 2020, 'ل ط ف 8080', 54_100],
  ['Magdy Iskandar', 'مجدي إسكندر', 'm9', 'corolla', 'grey', 'call_center', 2008, 'ك ر م 4412', 232_000],
  ['Rana Khattab', 'رنا خطاب', 'w11', 'tucson', 'silver', 'app', 2013, 'ه ن د 9310', 116_900],
];
export const customerPhoto = owners.map((o) => `/demo/people/${o[2]}.webp`);
export const phones = owners.map((_, i) => `+2012${String(20_140_000 + i * 713_577).slice(0, 8)}`);
export const customerRows: RecordOf<'customer'>[] = owners.map((o, i) => ({
  ...base(400_000 - i * 17_000),
  id: id('customer', i + 1),
  actor: id('customer', i + 1),
  full_name: say(o[0], o[1]),
  source: o[5] as 'app',
  registered_at: ago(400_000 - i * 17_000),
}));
export const vehicleRows: RecordOf<'vehicle'>[] = owners.map((o, i) => {
  const m = models.find((x) => x[2] === o[3])!;
  return {
    ...base(390_000 - i * 17_000),
    id: id('vehicle', i + 1),
    make: lookupId('make', m[0]),
    model: lookupId('model', m[1]),
    model_year: o[6],
    plate: o[7],
    normalized_plate: o[7].replaceAll(' ', ''),
    color: lookupId('color', o[4]),
    vin: `KNA${String(8_812_340_000_000 + i * 77_123).slice(0, 14)}`,
    mileage: o[8],
    notes: i % 3 === 0 ? say('Rear left tyre is worn', 'الإطار الخلفي الأيسر متآكل') : undefined,
  } as RecordOf<'vehicle'>;
});
export const ownershipRows: RecordOf<'ownership'>[] = owners.map((_, i) => ({
  ...base(390_000 - i * 17_000),
  id: id('ownership', i + 1),
  customer: id('customer', i + 1),
  vehicle: id('vehicle', i + 1),
  starts: ago(390_000 - i * 17_000),
  declaration: ago(390_000 - i * 17_000),
}));
