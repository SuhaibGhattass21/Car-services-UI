import { http, HttpResponse } from 'msw';
import type { Session } from '@/domain/roles';

/** Tests and local dev pick a role with the `mock-roles` cookie, e.g. "Ops,OpsManager". */
export const session = [
  http.get('*/api/v1/auth/me', ({ cookies }) => {
    const roles = decodeURIComponent(cookies['mock-roles'] ?? 'SA').split(',');
    if (roles[0] === 'none')
      return HttpResponse.json({ code: 'unauthenticated', message: '' }, { status: 401 });
    const body: Session = {
      actor_id: '00000000-0000-4000-8000-000000000001',
      roles,
      permissions: [],
      expires_at: '2099-01-01T00:00:00Z',
    };
    return HttpResponse.json(body);
  }),
];
