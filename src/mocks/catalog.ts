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

export const catalog = [
  http.get('*/api/v1/lookups', () => HttpResponse.json({ items: options, next_cursor: null })),
  http.post('*/api/v1/lookups', () => receipt('lookup')),
  http.patch('*/api/v1/records/:id/metadata', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/references/:id/merge', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/records/:id/archive', ({ params }) => receipt(String(params.id))),
];
