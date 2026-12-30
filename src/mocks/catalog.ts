import { http, HttpResponse } from 'msw';
import { lookups as base } from './pickers';

const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });
const full = () =>
  base.map((l) => ({
    ...l,
    version: 1,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    active: true,
  }));
let options = full();
export const resetCatalog = () => {
  options = full();
};

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z' };
export const draftTemplate = uuid(8001);
export const publishedTemplate = uuid(8002);
const seedTemplates = () => [
  {
    ...stamp,
    id: draftTemplate,
    kind: 'intake' as const,
    code: 'intake-basic',
    revision: 1,
    rules: {},
    state: 'draft' as const,
  },
  {
    ...stamp,
    id: publishedTemplate,
    kind: 'workflow' as const,
    code: 'roadside',
    revision: 3,
    rules: {
      steps: [
        { code: 'diagnose', department: 'Technical' },
        { code: 'quote', department: 'Finance', predecessors: ['diagnose'] },
      ],
    },
    state: 'published' as const,
  },
];
const q = (n: number, template: string, position: number, over: object = {}) => ({
  ...stamp,
  id: uuid(8100 + n),
  template,
  code: `q${n}`,
  position,
  label_en: `Question ${n}`,
  label_ar: `سؤال ${n}`,
  kind: 'boolean' as const,
  required: false,
  critical: false,
  ...over,
});
const seedQuestions = () => [
  q(1, draftTemplate, 1),
  q(2, draftTemplate, 2, {
    kind: 'choice',
    options: ['hood', 'exhaust'],
    condition: { question_code: 'q1', operator: 'eq', values: ['true'] },
  }),
  q(3, publishedTemplate, 1),
  q(4, publishedTemplate, 2, { condition: { question_code: 'q3', operator: 'eq', values: ['true'] } }),
];
let templates = seedTemplates();
let questions = seedQuestions();
export const resetTemplates = () => {
  templates = seedTemplates();
  questions = seedQuestions();
};
export const activePolicy = uuid(8201);
export const draftPolicy = uuid(8202);
const seedPolicies = () => [
  {
    ...stamp,
    id: activePolicy,
    family: 'pricing',
    scope: 'tow',
    revision: 1,
    values: { fixed_minor: 10000, minimum_minor: 5000, rate: 0.1, rounding_method: 'nearest_5' },
    effective_at: '2026-12-01T00:00:00Z',
    state: 'approved' as const,
  },
  {
    ...stamp,
    id: draftPolicy,
    family: 'pricing',
    scope: 'tow',
    revision: 2,
    values: {
      fixed_minor: 12000,
      minimum_minor: 5000,
      rate: 0.1,
      rounding_method: 'nearest_10',
      eligible_components: ['labor'],
    },
    state: 'draft' as const,
  },
];
let policies = seedPolicies();
export const resetPolicies = () => {
  policies = seedPolicies();
};
export const readyService = uuid(8301);
export const unreadyService = uuid(8302);
const svc = (id: string, over: object) => ({
  ...stamp,
  id,
  code: 'tow-basic',
  revision: 1,
  category: uuid(131),
  name_en: 'Basic tow',
  name_ar: 'سحب أساسي',
  description_en: 'd',
  description_ar: 'و',
  priority: 'emergency' as const,
  methods: ['tow'],
  price_mode: 'fixed' as const,
  workflow: publishedTemplate,
  intake: publishedTemplate,
  qc: publishedTemplate,
  pricing: uuid(8201),
  active: false,
  ...over,
});
const seedServices = () => [
  svc(readyService, {}),
  svc(unreadyService, { code: 'brakes', qc: draftTemplate, pricing: uuid(8202) }),
];
let services = seedServices();
let eligibilities: { id: string; service: string; make: string }[] = [
  { id: uuid(8401), service: readyService, make: uuid(101) },
];
export const resetServices = () => {
  services = seedServices();
  eligibilities = [{ id: uuid(8401), service: readyService, make: uuid(101) }];
};
let counter = 0;

export const catalog = [
  http.get('*/api/v1/services', () => HttpResponse.json({ items: services, next_cursor: null })),
  http.get('*/api/v1/services/:id', ({ params }) => {
    const x = services.find((y) => y.id === params.id);
    return x ? HttpResponse.json(x) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.post('*/api/v1/services', () => receipt(uuid(9800 + ++counter))),
  http.post('*/api/v1/services/:id/activate', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/services/:id/retire', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/eligibilities', ({ request }) => {
    const sv = new URL(request.url).searchParams.get('service');
    return HttpResponse.json({
      items: eligibilities.filter((e) => !sv || e.service === sv).map((e) => ({ ...stamp, ...e })),
      next_cursor: null,
    });
  }),
  http.post('*/api/v1/eligibilities', () => receipt('eligibility')),
  http.get('*/api/v1/bundle-items', () => HttpResponse.json({ items: [], next_cursor: null })),
  http.post('*/api/v1/bundle-items', () => receipt('bundle')),
  http.get('*/api/v1/policies', () => HttpResponse.json({ items: policies, next_cursor: null })),
  http.get('*/api/v1/policies/:id', ({ params }) => {
    const p = policies.find((x) => x.id === params.id);
    return p ? HttpResponse.json(p) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.post('*/api/v1/policies', () => receipt(uuid(9900 + ++counter))),
  http.post('*/api/v1/policies/:id/approve', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/policies/:id/retire', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/templates', ({ request }) => {
    const state = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({
      items: templates.filter((t) => !state || t.state === state),
      next_cursor: null,
    });
  }),
  http.get('*/api/v1/templates/:id', ({ params }) => {
    const t = templates.find((x) => x.id === params.id);
    return t ? HttpResponse.json(t) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/questions', ({ request }) => {
    const tpl = new URL(request.url).searchParams.get('template');
    return HttpResponse.json({
      items: questions.filter((x) => !tpl || x.template === tpl),
      next_cursor: null,
    });
  }),
  http.post('*/api/v1/templates', () => receipt(uuid(9000 + ++counter))),
  http.post('*/api/v1/questions', () => receipt(uuid(9500 + ++counter))),
  http.post('*/api/v1/templates/:id/publish', ({ params }) => {
    const t = templates.find((x) => x.id === params.id);
    if (t) Object.assign(t, { state: 'published', version: t.version + 1 });
    return receipt(String(params.id));
  }),
  http.post('*/api/v1/templates/:id/retire', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/lookups', () => HttpResponse.json({ items: options, next_cursor: null })),
  http.post('*/api/v1/lookups', () => receipt('lookup')),
  http.patch('*/api/v1/records/:id/metadata', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/references/:id/merge', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/records/:id/archive', ({ params }) => receipt(String(params.id))),
];
