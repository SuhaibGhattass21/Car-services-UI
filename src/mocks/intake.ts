import { http, HttpResponse } from 'msw';

const receipt = (id: string) => HttpResponse.json({ id, version: 1, correlation: crypto.randomUUID() });
export const intake = [
  http.post('*/api/v1/call-center/emergencies', () => receipt('00000000-0000-4000-8000-00000000a001')),
  http.post('*/api/v1/requests/:id/verify-contact', ({ params }) => receipt(String(params.id))),
];
