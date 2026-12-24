import { http, HttpResponse } from 'msw';
import type { Session } from '@/domain/roles';

/** Tests and local dev pick a role with the `mock-roles` cookie, e.g. "Ops,OpsManager". */
let signedIn = false;
export const resetSession = () => {
  signedIn = false;
};

const problem = (status: number, code: string) => HttpResponse.json({ code, message: 'x' }, { status });

export const session = [
  http.get('*/api/v1/auth/me', ({ cookies }) => {
    const roles = decodeURIComponent(cookies['mock-roles'] ?? 'SA').split(',');
    // A cookie saying "none" is a signed-out browser until someone signs in through the mock.
    if (roles[0] === 'none' && !signedIn) return problem(401, 'unauthenticated');
    const body: Session = {
      actor_id: '00000000-0000-4000-8000-000000000001',
      roles: roles[0] === 'none' ? ['SA'] : roles,
      permissions: [],
      expires_at: '2099-01-01T00:00:00Z',
    };
    return HttpResponse.json(body);
  }),
  // Login "mfa" needs a second factor ("123456"); password "wrong" is refused; anything else signs in.
  http.post('*/api/v1/auth/staff', async ({ request }) => {
    const body = (await request.json()) as { login: string; password: string; second_factor?: string };
    if (body.password === 'wrong') return problem(401, 'invalid_credentials');
    if (body.login === 'mfa' && !body.second_factor) return problem(401, 'mfa_required');
    if (body.login === 'mfa' && body.second_factor !== '123456') return problem(401, 'invalid_credentials');
    signedIn = true;
    return HttpResponse.json({ expires_at: '2099-01-01T00:00:00Z' });
  }),
  http.post('*/api/v1/auth/refresh', () => HttpResponse.json({ expires_at: '2099-01-01T00:00:00Z' })),
  http.post('*/api/v1/auth/mfa/enroll', () =>
    HttpResponse.json({
      id: '00000000-0000-4000-8000-000000000001',
      version: 1,
      correlation: crypto.randomUUID(),
    }),
  ),
];
