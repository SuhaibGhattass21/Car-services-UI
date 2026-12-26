import type { DepartmentCode, Level } from '@/domain/access';
import type { Role } from '@/domain/roles';
import type { RecordOf } from '@/shared/api/types';
import { base, daysAgo, id, say } from './kit';

export interface Person {
  n: number;
  id: string;
  name: string;
  title: string;
  department?: DepartmentCode;
  level: Level | 'field';
  roles: Role[];
  photo: string;
  /** Has a portal account. Field crews use the field app and have none. */
  login?: string;
  /** Signs in with a second factor: Super Admin and the people who approve money. */
  mfa?: boolean;
  /** Offered as a one-click account on the sign-in page. */
  quick?: boolean;
  since: string;
}

const photo = (p: string) => `/demo/people/${p}.webp`;
type Row = [
  string,
  string,
  string,
  string,
  DepartmentCode | undefined,
  Person['level'],
  Role[],
  string,
  Partial<Person>?,
];

const M: Role = 'Manager';
const E: Role = 'Employee';
const rows: Row[] = [
  ['Adham Mansour', 'أدهم منصور', 'Super admin', 'المدير العام للنظام', undefined, 'owner', ['SA'], 'm2', { login: 'super.admin', mfa: true, quick: true }],
  ['Laila Fawzy', 'ليلى فوزي', 'Chief executive', 'الرئيسة التنفيذية', undefined, 'viewer', ['Executive'], 'w2', { login: 'executive', quick: true }],
  ['Nourhan Adel', 'نورهان عادل', 'Customer service manager', 'مديرة خدمة العملاء', 'customer_service', 'head', [M, 'CS', E], 'w1', { login: 'cs.admin', quick: true }],
  ['Youssef Samir', 'يوسف سمير', 'Call centre agent', 'موظف مركز الاتصال', 'customer_service', 'employee', ['CS', E], 'm4', { login: 'cs.staff', quick: true }],
  ['Habiba Tarek', 'حبيبة طارق', 'Call centre agent', 'موظفة مركز الاتصال', 'customer_service', 'employee', ['CS', E], 'w5', { login: 'habiba.tarek' }],
  ['Mostafa Galal', 'مصطفى جلال', 'Front desk', 'موظف الاستقبال', 'customer_service', 'employee', ['CS', E], 'm3', { login: 'mostafa.galal' }],
  ['Tarek Hegazy', 'طارق حجازي', 'Operations manager', 'مدير العمليات', 'operations', 'head', [M, 'OpsManager', 'Ops', 'Fleet', E], 'm1', { login: 'ops.admin', quick: true }],
  ['Mina Farid', 'مينا فريد', 'Dispatcher', 'مسؤول توجيه الفرق', 'operations', 'employee', ['Ops', E], 'm5', { login: 'ops.staff', quick: true }],
  ['Amr Saad', 'عمرو سعد', 'Fleet supervisor', 'مشرف الأسطول', 'operations', 'employee', ['Fleet', E], 'm12', { login: 'amr.saad' }],
  ['Karim Zaki', 'كريم زكي', 'Field engineer', 'مهندس ميداني', 'operations', 'field', [], 'm8'],
  ['Sherif Nabil', 'شريف نبيل', 'Field engineer', 'مهندس ميداني', 'operations', 'field', [], 'm3'],
  ['Hassan Ragab', 'حسن رجب', 'Tow driver', 'سائق ونش', 'operations', 'field', [], 'm7'],
  ['Islam Fathy', 'إسلام فتحي', 'Tow driver', 'سائق ونش', 'operations', 'field', [], 'm5'],
  ['Mahmoud Gaber', 'محمود جابر', 'Field technician', 'فني ميداني', 'operations', 'field', [], 'm11'],
  ['Dina Kamal', 'دينا كمال', 'Head of the technical office', 'رئيسة المكتب الفني', 'technical', 'head', [M, 'Technical', 'Workshop', E], 'w4', { login: 'tech.admin', quick: true }],
  ['Ramy Lotfy', 'رامي لطفي', 'Workshop technician', 'فني الورشة', 'technical', 'employee', ['Workshop', E], 'm7', { login: 'tech.staff', quick: true }],
  ['Waleed Anwar', 'وليد أنور', 'Technical engineer', 'مهندس فني', 'technical', 'employee', ['Technical', E], 'm10', { login: 'waleed.anwar' }],
  ['Sameh Hafez', 'سامح حافظ', 'Car electrician', 'كهربائي سيارات', 'technical', 'field', [], 'm11'],
  ['Hany Boshra', 'هاني بشرى', 'Purchasing manager', 'مدير المشتريات', 'procurement', 'head', [M, 'ProcManager', 'Proc', E], 'm9', { login: 'proc.admin', quick: true }],
  ['Salma Refaat', 'سلمى رفعت', 'Buyer', 'مسؤولة شراء', 'procurement', 'employee', ['Proc', E], 'w9', { login: 'proc.staff', quick: true }],
  ['Mona Shaker', 'منى شاكر', 'Quality manager', 'مديرة الجودة', 'quality', 'head', [M, 'QCManager', 'QC', E], 'w3', { login: 'qc.admin', quick: true }],
  ['Omar Fathy', 'عمر فتحي', 'Quality inspector', 'مفتش جودة', 'quality', 'employee', ['QC', E], 'm3', { login: 'qc.staff', quick: true }],
  ['Ghada Sobhy', 'غادة صبحي', 'Finance manager', 'المديرة المالية', 'finance', 'head', [M, 'FinanceManager', 'Finance', 'Cashier', E], 'w10', { login: 'finance.admin', mfa: true, quick: true }],
  ['Peter Maher', 'بيتر ماهر', 'Accountant', 'محاسب', 'finance', 'employee', ['Finance', E], 'm12', { login: 'finance.staff', quick: true }],
  ['Aya Hamdy', 'آية حمدي', 'Cashier', 'أمينة الخزينة', 'finance', 'employee', ['Cashier', E], 'w8', { login: 'aya.hamdy' }],
  ['Rania Selim', 'رانيا سليم', 'HR manager', 'مديرة الموارد البشرية', 'hr', 'head', [M, 'HR', E], 'w11', { login: 'hr.admin', quick: true }],
  ['Khaled Nasr', 'خالد نصر', 'HR specialist', 'أخصائي موارد بشرية', 'hr', 'employee', ['HR', E], 'm2', { login: 'hr.staff', quick: true }],
  ['Fady Naguib', 'فادي نجيب', 'Field engineer', 'مهندس ميداني', 'operations', 'field', [], 'm10'],
  ['Reem Ashraf', 'ريم أشرف', 'Field technician', 'فنية ميدانية', 'operations', 'field', [], 'w7'],
  ['Ashraf Ezzat', 'أشرف عزت', 'Tow driver', 'سائق ونش', 'operations', 'field', [], 'm1'],
]; // prettier-ignore

export const people: Person[] = rows.map(([en, ar, ten, tar, department, level, roles, p, more], i) => ({
  n: i + 1,
  id: id('staff', i + 1),
  name: say(en, ar),
  title: say(ten, tar),
  department,
  level,
  roles,
  photo: photo(p),
  since: daysAgo(200 + ((i * 137) % 900)),
  ...more,
}));
/** By position in the list above, first is 1. */
export const who = (n: number) => people[n - 1]!;
export const whoIs = (of: string | null | undefined) => people.find((p) => p.id === of);

export const demoPassword = 'AutoServe@2026';
export const demoCode = '123456';

const names: Record<DepartmentCode, [string, string]> = {
  customer_service: ['Customer Service', 'خدمة العملاء'],
  operations: ['Operations and Fleet', 'العمليات والأسطول'],
  technical: ['Workshop and Technical', 'الورشة والمكتب الفني'],
  procurement: ['Procurement', 'المشتريات'],
  quality: ['Quality Control', 'مراقبة الجودة'],
  finance: ['Finance', 'المالية'],
  hr: ['Human Resources', 'الموارد البشرية'],
};
const codes = Object.keys(names) as DepartmentCode[];
export const departmentId = (code: DepartmentCode) => id('department', codes.indexOf(code) + 1);
export const departmentRows: RecordOf<'department'>[] = codes.map((code) => ({
  ...base(200_000),
  id: departmentId(code),
  code,
  name_en: names[code][0],
  name_ar: names[code][1],
  active: true,
}));
export const departmentName = (code: DepartmentCode) => say(...names[code]);
const headOf = (d?: DepartmentCode) => people.find((p) => p.department === d && p.level === 'head');

export const staffRows: RecordOf<'staff'>[] = people.map((p) => ({
  ...base(150_000),
  id: p.id,
  actor: p.id,
  employee_no: `AS-${1000 + p.n}`,
  full_name: p.name,
  phone: `+2010${String(20_000_000 + p.n * 377_111).slice(0, 8)}`,
  department: departmentId(p.department ?? 'operations'),
  ...(p.level === 'employee' || p.level === 'field'
    ? { manager: headOf(p.department)?.id }
    : { manager: people[0]!.id }),
  job_title: p.title,
  employment: p.n === 18 || p.n === 30 ? ('contractor' as const) : ('employee' as const),
  start_date: p.since.slice(0, 10),
  active: true,
}));
