import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' };
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });
export const roleOps = uuid(9101);
export const rule = (n: number, operation: string, active = true) => ({
  ...stamp,
  id: uuid(9200 + n),
  role: roleOps,
  operation,
  scope: 'department' as const,
  active,
});

export const access = [
  http.get('*/api/v1/departments', () =>
    HttpResponse.json({
      items: [
        { ...stamp, id: uuid(9001), code: 'OPS', name_en: 'Operations', name_ar: 'العمليات', active: true },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/departments', () => receipt('department')),
  http.get('*/api/v1/roles', () =>
    HttpResponse.json({
      items: [
        {
          ...stamp,
          id: roleOps,
          code: 'ops',
          label: 'Operations officer',
          department: uuid(9001),
          active: true,
        },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/roles', () => receipt('role')),
  http.get('*/api/v1/grant-rules', () =>
    HttpResponse.json({
      items: [rule(1, 'GET /jobs'), rule(2, 'POST /tasks/{id}/claim'), rule(3, 'GET /requests', false)],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/grant-rules', () => receipt('rule')),
  http.post('*/api/v1/roles/:id/permissions', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/identities', () => receipt('identity')),
  http.post('*/api/v1/identities/:id/disable', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/staff-roles', () =>
    HttpResponse.json({
      items: [{ ...stamp, id: uuid(9301), staff: uuid(200), role: roleOps, starts: '2026-01-01T00:00:00Z' }],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/staff-roles', () => receipt('staff-role')),
  http.get('*/api/v1/delegations', () =>
    HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(9401),
          department: uuid(9001),
          manager: uuid(200),
          delegate: uuid(202),
          starts: '2020-01-01T00:00:00Z',
          ends: '2020-02-01T00:00:00Z',
          reason: 'Annual leave',
        },
        {
          ...stamp,
          id: uuid(9402),
          department: uuid(9001),
          manager: uuid(200),
          delegate: uuid(202),
          starts: '2020-01-01T00:00:00Z',
          ends: '2099-01-01T00:00:00Z',
          reason: 'Long cover',
        },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/delegations', () => receipt('delegation')),
];
