// One line for each car that came to the company. Every record of a job (request, dispatch, custody, quote, invoice, …)
// is worked out from its line in records.ts, so a job tells the same story on every page.
import { say } from '../kit';

/** How far a story has come. Each step includes the ones before it. */
export const rank = {
  submitted: 0, declined: 0, cancelled: 0, review: 1, fees: 2, held: 2, confirmed: 3, enroute: 4, onsite: 5, towing: 5,
  received: 6, diagnosed: 7, priced: 8, quoted: 8, parts: 9, repair: 10, failed: 11, qc: 11, ready: 12, released: 13, closed: 14, terminated: 4,
} as const; // prettier-ignore
export type Step = keyof typeof rank;

export interface Story {
  n: number;
  /** Position of the customer, and of the car, in basics.ts. */
  owner: number;
  service: string;
  step: Step;
  /** Minutes since the call. */
  age: number;
  district: string;
  at: [number, number];
  address: string;
  issue: string;
  scheduled?: boolean;
  hazard?: boolean;
  tow?: boolean;
  channel?: 'app' | 'call_center' | 'internal';
  team?: number;
  /** Workshop: 1 is the main one, 2 is Agami, 3 the gearbox partner. */
  shop?: number;
  note?: string;
}
const row = (
  n: number, owner: number, service: string, step: Step, age: number, district: string, at: [number, number],
  address: [string, string], issue: [string, string], more: Partial<Story> = {},
): Story => ({ n, owner, service, step, age, district, at, address: say(...address), issue: say(...issue), ...more }); // prettier-ignore
const D = 1440;

export const stories: Story[] = [
  row(1, 5, 'engine', 'submitted', 4, 'EAST', [31.2712, 30.0015], ['Corniche Road, Miami, next to the bus stop', 'طريق الكورنيش، ميامي، بجوار موقف الأتوبيس'], ['Smoke from the engine, the car stopped on the road', 'دخان من المحرك والسيارة توقفت على الطريق'], { hazard: true, tow: true }),
  row(2, 18, 'tyre', 'submitted', 11, 'CENTRE', [31.2241, 29.9436], ['Port Said St, Cleopatra', 'شارع بورسعيد، كليوباترا'], ['Flat front tyre, no spare in the car', 'الإطار الأمامي فارغ ولا يوجد احتياطي'], { channel: 'app' }),
  row(3, 10, 'ac', 'submitted', 48, 'CENTRE', [31.2168, 29.9559], ['Fawzy Moaz St, Smouha', 'شارع فوزي معاذ، سموحة'], ['The air conditioning blows warm air', 'التكييف يخرج هواءً ساخنًا'], { scheduled: true, channel: 'app' }),
  row(4, 16, 'battery', 'review', 19, 'EAST', [31.2583, 29.9882], ['Gamal Abdel Nasser Road, Sidi Bishr', 'طريق جمال عبد الناصر، سيدي بشر'], ['The car does not start, only a click', 'السيارة لا تعمل، صوت طقطقة فقط'], { channel: 'app' }),
  row(5, 14, 'suspension', 'review', 150, 'CENTRE', [31.2293, 29.9512], ['Kafr Abdu, behind the garden', 'كفر عبده، خلف الحديقة'], ['Loud knock from the front right side', 'طرقة عالية من الجهة الأمامية اليمنى'], { scheduled: true }),
  row(6, 11, 'electrical', 'fees', 65, 'CENTRE', [31.2349, 29.9493], ['Stanley Bridge, sea side', 'كوبري ستانلي، جهة البحر'], ['Dashboard lights went off while driving', 'أنوار الطبلون انطفأت أثناء القيادة'], { channel: 'app' }),
  row(7, 13, 'tow', 'fees', 92, 'SOUTH', [31.0312, 29.8574], ['Desert Road, Km 31, towards Cairo', 'الطريق الصحراوي، الكيلو 31، اتجاه القاهرة'], ['Clutch is gone, the car does not move', 'الدبرياج تالف والسيارة لا تتحرك'], { tow: true }),
  row(8, 17, 'brakes', 'held', 210, 'EAST', [31.2829, 30.0121], ['45th Street, Mandara', 'شارع 45، المندرة'], ['The brake pedal goes down to the floor', 'دواسة الفرامل تنزل حتى الأرض'], { tow: true, note: 'deposit' }),
  row(9, 9, 'oil', 'declined', 2 * D, 'BORG', [30.9172, 29.5402], ['New Borg El Arab, third district', 'برج العرب الجديدة، الحي الثالث'], ['Regular oil service at home', 'تغيير زيت دوري في المنزل'], { scheduled: true, channel: 'app' }),
  row(10, 8, 'fuel', 'cancelled', 300, 'WEST', [31.1244, 29.8015], ['Dekheila, port gate 4', 'الدخيلة، بوابة الميناء 4'], ['Out of fuel', 'نفد الوقود'], {}),
  row(11, 3, 'battery', 'confirmed', 38, 'EAST', [31.2684, 29.9954], ['Khaled Ibn El Walid St, Sidi Bishr', 'شارع خالد بن الوليد، سيدي بشر'], ['Battery is empty after a night with the lights on', 'البطارية فارغة بعد ترك الأنوار ليلة كاملة'], {}),
  row(12, 12, 'tow', 'confirmed', 26, 'WEST', [31.0982, 29.7644], ['Agami, Bianchi Road', 'العجمي، طريق بيانكي'], ['Accident, the front wheel does not turn', 'حادث والعجلة الأمامية لا تدور'], { tow: true, hazard: true }),
  row(13, 15, 'tyre', 'enroute', 41, 'CENTRE', [31.2207, 29.9391], ['Sidi Gaber station, main entrance', 'محطة سيدي جابر، المدخل الرئيسي'], ['Rear tyre exploded', 'انفجر الإطار الخلفي'], { team: 4 }),
  row(14, 6, 'battery', 'onsite', 58, 'CENTRE', [31.2422, 29.9631], ['Gleem Bay parking', 'موقف خليج جليم'], ['No power at all in the car', 'لا توجد كهرباء في السيارة'], { channel: 'app', team: 4 }),
  row(15, 7, 'engine', 'towing', 74, 'CENTRE', [31.2104, 29.9287], ['Victor Emanuel Square, Smouha', 'ميدان فيكتور عمانويل، سموحة'], ['Engine temperature went to red, steam from the hood', 'حرارة المحرك وصلت للأحمر وبخار من الكبوت'], { tow: true, team: 3, shop: 1, channel: 'app' }),
  row(16, 1, 'brakes', 'diagnosed', D + 95, 'CENTRE', [31.2171, 29.9602], ['Smouha, Green Plaza', 'سموحة، جرين بلازا'], ['Grinding sound when braking, and the car pulls left', 'صوت احتكاك عند الفرملة والسيارة تميل لليسار'], { tow: true, team: 1, shop: 1, channel: 'app' }),
  row(17, 4, 'suspension', 'priced', D + 340, 'EAST', [31.2761, 30.0083], ['Miami, Al Eskandarany St', 'ميامي، شارع الإسكندراني'], ['The car shakes above 80 km/h', 'السيارة تهتز فوق سرعة 80'], { scheduled: true, tow: true, team: 1, shop: 1 }),
  row(18, 14, 'ac', 'quoted', 2 * D + 60, 'CENTRE', [31.2255, 29.9478], ['Rushdy, Syria St', 'رشدي، شارع سوريا'], ['AC compressor is loud and does not cool', 'صوت كمبروسر التكييف عالٍ ولا يبرّد'], { scheduled: true, tow: true, shop: 1, team: 3, channel: 'app' }),
  row(19, 9, 'suspension', 'parts', 2 * D + 420, 'SOUTH', [31.0521, 29.8733], ['Desert Road, Km 24', 'الطريق الصحراوي، الكيلو 24'], ['Front shock absorber leaks oil', 'المساعد الأمامي يسرب زيتًا'], { tow: true, shop: 1, team: 6 }),
  row(20, 2, 'brakes', 'repair', 2 * D + 200, 'EAST', [31.2512, 29.9771], ['Laurent, Shaarawy St', 'لوران، شارع شعراوي'], ['Brake light is on and the pedal is soft', 'لمبة الفرامل مضيئة والدواسة لينة'], { tow: true, shop: 1, team: 1, channel: 'app' }),
  row(21, 13, 'engine', 'repair', 3 * D + 30, 'WEST', [31.1311, 29.8182], ['Dekheila, El Max Road', 'الدخيلة، طريق المكس'], ['Loses power when going up, black smoke', 'فقدان قوة عند الصعود ودخان أسود'], { tow: true, shop: 1, team: 5 }),
  row(22, 11, 'brakes', 'qc', 3 * D + 280, 'CENTRE', [31.2336, 29.9538], ['Stanley, Corniche', 'ستانلي، الكورنيش'], ['Loud squeak on every stop', 'صرير عالٍ عند كل توقف'], { tow: true, shop: 1, team: 3, scheduled: true, channel: 'app' }),
  row(23, 17, 'electrical', 'qc', 3 * D + 600, 'EAST', [31.2861, 30.0149], ['Montaza Gardens, gate 2', 'حدائق المنتزه، البوابة 2'], ['Battery dies every two days', 'البطارية تفرغ كل يومين'], { tow: true, shop: 2, team: 1 }),
  row(24, 8, 'engine', 'failed', 4 * D + 100, 'CENTRE', [31.2009, 29.9051], ['Raml Station, Saad Zaghloul St', 'محطة الرمل، شارع سعد زغلول'], ['Oil leak under the engine', 'تسريب زيت أسفل المحرك'], { tow: true, shop: 1, team: 3 }),
  row(25, 12, 'oil', 'ready', D + 500, 'WEST', [31.0941, 29.7598], ['Agami, Hannoville', 'العجمي، الهانوفيل'], ['Oil service before a long trip', 'تغيير زيت قبل سفر طويل'], { scheduled: true, tow: true, shop: 2, team: 5, channel: 'app' }),
  row(26, 7, 'suspension', 'ready', 5 * D, 'CENTRE', [31.2119, 29.9444], ['Smouha, Mostafa Kamel St', 'سموحة، شارع مصطفى كامل'], ['Knocking over every bump', 'طرق عند كل مطب'], { tow: true, shop: 1, team: 3, scheduled: true, channel: 'app' }),
  row(27, 16, 'brakes', 'released', 5 * D + 300, 'EAST', [31.2637, 29.9911], ['Sidi Bishr, Mosque St', 'سيدي بشر، شارع الجامع'], ['Hand brake does not hold on a slope', 'فرامل اليد لا تثبت على المنحدر'], { tow: true, shop: 1, team: 1, channel: 'app' }),
  row(28, 1, 'tyre', 'closed', 6 * D, 'CENTRE', [31.2188, 29.9422], ['Sidi Gaber, Port Said St', 'سيدي جابر، شارع بورسعيد'], ['Nail in the rear tyre', 'مسمار في الإطار الخلفي'], { team: 4, channel: 'app' }),
  row(29, 4, 'battery', 'closed', 7 * D + 200, 'EAST', [31.2701, 30.0002], ['Miami, Corniche', 'ميامي، الكورنيش'], ['The car does not start in the morning', 'السيارة لا تعمل في الصباح'], { team: 2 }),
  row(30, 15, 'brakes', 'closed', 9 * D, 'CENTRE', [31.2149, 29.9566], ['Smouha, 14th of May Road', 'سموحة، طريق 14 مايو'], ['Brakes are weak after rain', 'الفرامل ضعيفة بعد المطر'], { tow: true, shop: 1, team: 3 }),
  row(31, 6, 'ac', 'closed', 12 * D, 'EAST', [31.2793, 30.0101], ['Mandara, Al Geish Road', 'المندرة، طريق الجيش'], ['Bad smell and weak air', 'رائحة سيئة وهواء ضعيف'], { tow: true, shop: 1, team: 1, scheduled: true, channel: 'app' }),
  row(32, 18, 'engine', 'closed', 16 * D, 'WEST', [31.1127, 29.7851], ['Agami, Bitash', 'العجمي، البيطاش'], ['Check engine light, uses more fuel', 'لمبة المحرك مضيئة واستهلاك وقود أعلى'], { tow: true, shop: 1, team: 5, channel: 'app' }),
  row(33, 10, 'tow', 'terminated', 3 * D, 'SOUTH', [31.0187, 29.8702], ['Desert Road, Km 34', 'الطريق الصحراوي، الكيلو 34'], ['Owner chose another workshop', 'اختار المالك ورشة أخرى'], { tow: true, team: 6 }),
]; // prettier-ignore

export interface RepairPlan {
  scope: string;
  symptoms: string;
  findings: string;
  components: string[];
  proposed: string;
  severity: string;
  labor: number;
  parts: { name: string; qty: number; unit: string; spec: string; brand: string; cost: number; selling: number; art: string; from: number }[]; // prettier-ignore
  performed: string;
  tests: string;
  photos: string[];
}
const part = (en: string, ar: string, qty: number, unit: [string, string], spec: [string, string], brand: string, cost: number, selling: number, art: string, from = 5) =>
  ({ name: say(en, ar), qty, unit: say(...unit), spec: say(...spec), brand, cost, selling, art, from }); // prettier-ignore
const set: [string, string] = ['set', 'طقم'];
const piece: [string, string] = ['piece', 'قطعة'];

export const repairs: Record<string, RepairPlan> = {
  brakes: {
    scope: say('Replace the front brake pads and discs', 'تغيير تيل وأقراص الفرامل الأمامية'),
    symptoms: say('Grinding when braking, the car pulls to the left', 'صوت احتكاك عند الفرملة والسيارة تميل لليسار'),
    findings: say('Front pads are worn to the metal and the left disc is scored', 'تيل الفرامل الأمامي متآكل حتى المعدن والقرص الأيسر مخدوش'),
    components: [say('Front pads', 'التيل الأمامي'), say('Front discs', 'الأقراص الأمامية')],
    proposed: say('New front pads and both discs, then a brake fluid change', 'تيل أمامي جديد وقرصان جديدان ثم تغيير زيت الفرامل'),
    severity: 'high', labor: 45_000,
    parts: [part('Front brake pads', 'تيل فرامل أمامي', 1, set, ['Ceramic, original size', 'سيراميك، المقاس الأصلي'], 'Bosch', 78_000, 105_000, 'disc'), part('Front brake disc', 'قرص فرامل أمامي', 2, piece, ['Vented, 280 mm', 'مهوّى، 280 مم'], 'Brembo', 92_000, 124_000, 'disc')],
    performed: say('Replaced pads and both front discs, changed the fluid, bled the system', 'تغيير التيل والقرصين الأماميين وزيت الفرامل وتفريغ الهواء'),
    tests: say('Road test 6 km, five full stops from 60 km/h', 'اختبار طريق 6 كم وخمس مرات توقف كامل من سرعة 60'),
    photos: ['wheel', 'hands', 'tread'],
  },
  engine: {
    scope: say('Find and repair the engine fault', 'تحديد عطل المحرك وإصلاحه'),
    symptoms: say('High temperature, steam and loss of power', 'حرارة عالية وبخار وفقدان في القوة'),
    findings: say('The water pump leaks and the spark plugs are burnt', 'طلمبة المياه تسرب وشمعات الاحتراق محروقة'),
    components: [say('Water pump', 'طلمبة المياه'), say('Spark plugs', 'شمعات الاحتراق')],
    proposed: say('New water pump, new spark plugs, then flush the cooling system', 'طلمبة مياه جديدة وشمعات جديدة ثم غسل دورة التبريد'),
    severity: 'critical', labor: 120_000,
    parts: [part('Spark plugs', 'شمعات احتراق', 4, piece, ['Iridium', 'إيريديوم'], 'NGK', 21_000, 29_000, 'plug'), part('Water pump kit', 'طقم طلمبة مياه', 1, set, ['With gasket and coolant', 'مع الجوان وسائل التبريد'], 'Gates', 185_000, 240_000, 'filter', 6)],
    performed: say('Replaced the pump and plugs, flushed the cooling system', 'تغيير الطلمبة والشمعات وغسل دورة التبريد'),
    tests: say('Engine ran 40 minutes at normal temperature, no leak', 'عمل المحرك 40 دقيقة بحرارة طبيعية دون تسريب'),
    photos: ['engine', 'hoist', 'cluster'],
  },
  suspension: {
    scope: say('Replace the front shock absorbers', 'تغيير المساعدين الأماميين'),
    symptoms: say('Knocking over bumps, shaking at speed', 'طرق عند المطبات واهتزاز على السرعة'),
    findings: say('Both front shock absorbers leak and the links are loose', 'المساعدان الأماميان يسربان والوصلات غير ثابتة'),
    components: [say('Front shock absorbers', 'المساعدان الأماميان'), say('Stabiliser links', 'وصلات الميزان')],
    proposed: say('New pair of front shocks and links, then wheel alignment', 'مساعدان جديدان ووصلات جديدة ثم ضبط زوايا'),
    severity: 'medium', labor: 90_000,
    parts: [part('Front shock absorber', 'مساعد أمامي', 2, piece, ['Gas, original size', 'غاز، المقاس الأصلي'], 'KYB', 165_000, 210_000, 'shock', 6), part('Stabiliser link', 'وصلة ميزان', 2, piece, ['Steel', 'صلب'], 'TRW', 24_000, 33_000, 'shock', 6)],
    performed: say('Replaced both shocks and links, aligned the wheels', 'تغيير المساعدين والوصلات وضبط الزوايا'),
    tests: say('Road test 8 km on a rough road, no knock', 'اختبار 8 كم على طريق وعر دون طرق'),
    photos: ['wheel', 'workshop', 'tread'],
  },
  electrical: {
    scope: say('Find the electrical fault and repair the charging system', 'تحديد العطل الكهربائي وإصلاح دائرة الشحن'),
    symptoms: say('Battery loses its charge, lights go weak', 'البطارية تفقد الشحن والأنوار تضعف'),
    findings: say('The alternator gives 12.1 V, the regulator is broken', 'الدينامو يعطي 12.1 فولت ومنظم الشحن تالف'),
    components: [say('Alternator regulator', 'منظم الدينامو'), say('Battery', 'البطارية')],
    proposed: say('New regulator and a new battery', 'منظم جديد وبطارية جديدة'),
    severity: 'medium', labor: 55_000,
    parts: [part('Battery 70 Ah', 'بطارية 70 أمبير', 1, piece, ['12 V, no maintenance', '12 فولت، بدون صيانة'], 'Varta', 210_000, 265_000, 'battery'), part('Alternator regulator', 'منظم دينامو', 1, piece, ['14.4 V', '14.4 فولت'], 'Valeo', 48_000, 66_000, 'lamp')],
    performed: say('Replaced the regulator and the battery, cleaned the contacts', 'تغيير المنظم والبطارية وتنظيف الأطراف'),
    tests: say('Charging at 14.3 V with all lights on', 'الشحن 14.3 فولت مع تشغيل كل الأنوار'),
    photos: ['cluster', 'headlamp', 'engine'],
  },
  ac: {
    scope: say('Repair the air conditioning and refill the gas', 'إصلاح التكييف وإعادة شحن الفريون'),
    symptoms: say('Warm air and a loud compressor', 'هواء ساخن وصوت كمبروسر عالٍ'),
    findings: say('The compressor clutch slips and the cabin filter is blocked', 'قابض الكمبروسر ينزلق وفلتر المقصورة مسدود'),
    components: [say('Compressor', 'الكمبروسر'), say('Cabin filter', 'فلتر المقصورة')],
    proposed: say('New compressor clutch, new filter, vacuum and refill', 'قابض كمبروسر جديد وفلتر جديد وتفريغ وإعادة شحن'),
    severity: 'low', labor: 70_000,
    parts: [part('Compressor clutch', 'قابض كمبروسر', 1, piece, ['Denso type', 'نوع دنسو'], 'Denso', 195_000, 250_000, 'filter', 6), part('Cabin filter', 'فلتر مقصورة', 1, piece, ['Carbon', 'كربون'], 'Mann', 18_000, 26_000, 'filter')],
    performed: say('Replaced the clutch and filter, refilled 520 g of gas', 'تغيير القابض والفلتر وشحن 520 جم فريون'),
    tests: say('Air at 6 °C after ten minutes', 'الهواء 6 درجات بعد عشر دقائق'),
    photos: ['interior', 'engine', 'hands'],
  },
  oil: {
    scope: say('Oil and filter service', 'تغيير الزيت والفلتر'),
    symptoms: say('Regular service', 'صيانة دورية'),
    findings: say('Oil is due, everything else is in good shape', 'موعد تغيير الزيت، وباقي الأجزاء بحالة جيدة'),
    components: [say('Oil', 'الزيت'), say('Oil filter', 'فلتر الزيت')],
    proposed: say('Change the oil and the filter', 'تغيير الزيت والفلتر'),
    severity: 'low', labor: 20_000,
    parts: [part('Engine oil 5W-30', 'زيت محرك 5W-30', 4, ['litre', 'لتر'], ['Full synthetic', 'تخليقي بالكامل'], 'Mobil 1', 18_500, 24_000, 'oil'), part('Oil filter', 'فلتر زيت', 1, piece, ['Original size', 'المقاس الأصلي'], 'Mann', 14_000, 20_000, 'filter')],
    performed: say('Changed the oil and filter, reset the service light', 'تغيير الزيت والفلتر وإعادة ضبط لمبة الصيانة'),
    tests: say('Oil pressure normal, no leak', 'ضغط الزيت طبيعي ولا يوجد تسريب'),
    photos: ['odometer', 'engine', 'hall'],
  },
}; // prettier-ignore
const field = (en: string, ar: string, doneEn: string, doneAr: string, photos: string[], price: number): RepairPlan => ({
  scope: say(en, ar), symptoms: say(en, ar), findings: say(doneEn, doneAr), components: [], proposed: say(en, ar), severity: 'low', labor: price, parts: [],
  performed: say(doneEn, doneAr), tests: say('Checked before leaving', 'تم الفحص قبل المغادرة'), photos,
}); // prettier-ignore
repairs.battery = field(
  'Start the car or change the battery on the spot',
  'تشغيل السيارة أو تغيير البطارية في المكان',
  'Charged the battery, the engine started',
  'تم شحن البطارية وعمل المحرك',
  ['engine', 'cluster', 'headlamp'],
  45_000,
);
repairs.tyre = field(
  'Change the tyre on the spot',
  'تغيير الإطار في المكان',
  'Fitted the spare tyre, pressure 32 psi',
  'تركيب الإطار الاحتياطي، الضغط 32',
  ['tyre', 'tread', 'wheel'],
  35_000,
);
repairs.fuel = field(
  'Deliver fuel',
  'توصيل وقود',
  'Delivered 10 litres',
  'تم توصيل 10 لترات',
  ['odometer', 'cluster', 'wheel'],
  25_000,
);
repairs.tow = field(
  'Tow the car to the workshop',
  'سحب السيارة إلى الورشة',
  'Car delivered to the workshop',
  'تم تسليم السيارة إلى الورشة',
  ['damage', 'wheel', 'headlamp'],
  85_000,
);
