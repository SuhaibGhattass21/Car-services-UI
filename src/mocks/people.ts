import { http, HttpResponse } from 'msw';
import { staff as listed } from './pickers';

const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });
const contractor = {
  ...listed[2]!,
  employment: 'contractor' as const,
  full_name: 'Samir Kamel',
  manager: listed[0]!.id,
};
const all = [...listed.slice(0, 2), contractor];

export const peopleMock = [
  http.get('*/api/v1/staff/:id', ({ params }) => {
    const s = all.find((x) => x.id === params.id);
    return s ? HttpResponse.json(s) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.post('*/api/v1/staff/:id/suspend', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/staff', () => receipt('00000000-0000-4000-8000-000000041999')),
];
