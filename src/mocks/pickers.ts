import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const base = { version: 1, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' };
const lookup = (n: number, family: string, code: string, en: string, ar: string, parent?: number) => ({
  id: uuid(n),
  family,
  code,
  parent: parent ? uuid(parent) : undefined,
  label_en: en,
  label_ar: ar,
});

export const lookups = [
  lookup(101, 'make', 'kia', 'Kia', 'كيا'),
  lookup(102, 'make', 'toyota', 'Toyota', 'تويوتا'),
  lookup(111, 'model', 'sportage', 'Sportage', 'سبورتاج', 101),
  lookup(112, 'model', 'cerato', 'Cerato', 'سيراتو', 101),
  lookup(121, 'model', 'corolla', 'Corolla', 'كورولا', 102),
  lookup(131, 'color', 'white', 'White', 'أبيض'),
  lookup(161, 'service', 'tow', 'Tow', 'سحب'),
  lookup(162, 'service', 'battery', 'Battery jump', 'تشغيل البطارية'),
  lookup(141, 'category', 'towing', 'Towing', 'سحب'),
  lookup(151, 'bundle', 'winter', 'Winter pack', 'باقة الشتاء'),
  lookup(171, 'expense_category', 'fuel', 'Fuel', 'وقود'),
  lookup(172, 'expense_category', 'cleaning', 'Cleaning', 'نظافة'),
];
export const staff = ['Mona Hassan', 'Mona Hassan', 'Omar Fathy'].map((full_name, i) => ({
  ...base,
  id: uuid(200 + i),
  actor: uuid(300 + i),
  employee_no: `E-${1000 + i}`,
  full_name,
  phone: '+201000000000',
  department: uuid(400),
  job_title: i === 1 ? 'Dispatcher' : 'Technician',
  employment: 'employee' as const,
  start_date: '2024-01-01',
  active: true,
}));
export const customers = ['Karim Adel', 'Salma Nabil'].map((full_name, i) => ({
  ...base,
  id: uuid(500 + i),
  actor: uuid(600 + i),
  full_name,
  source: 'app' as const,
  registered_at: `2026-0${i + 1}-10T09:00:00Z`,
}));
export const vehicles = [
  { plate: 'س ط ع 4821', make: 101, model: 111, year: 2021 },
  { plate: 'ا ب ج 1234', make: 102, model: 121, year: 2019 },
].map((v, i) => ({
  ...base,
  id: uuid(700 + i),
  make: uuid(v.make),
  model: uuid(v.model),
  model_year: v.year,
  plate: v.plate,
  normalized_plate: v.plate.replaceAll(' ', ''),
}));
export const partners = [
  { id: uuid(800), kind: 'workshop' as const, capabilities: ['brakes', 'engine'], availability: 'Today' },
  { id: uuid(801), kind: 'tow' as const, capabilities: [], availability: 'Busy until 16:00' },
];

const page = <T>(items: T[]) => HttpResponse.json({ items, next_cursor: null });

export const pickers = [
  http.get('*/api/v1/reference/:family', ({ params, request }) => {
    const parent = new URL(request.url).searchParams.get('parent');
    return page(lookups.filter((l) => l.family === params.family && (!parent || l.parent === parent)));
  }),
  http.get('*/api/v1/staff', () => page(staff)),
  http.get('*/api/v1/customers', () => page(customers)),
  http.get('*/api/v1/vehicles', () => page(vehicles)),
  http.get('*/api/v1/partners/availability', () => page(partners)),
];
