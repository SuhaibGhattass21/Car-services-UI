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
  // Invitation or recovery "used" is a spent link; "plain" needs no second factor; anything else enrols one.
  http.post('*/api/v1/auth/activate', async ({ request }) => {
    const { invitation } = (await request.json()) as { invitation: string };
    if (invitation === 'used') return problem(409, 'invitation_used');
    if (invitation === 'plain') return HttpResponse.json({});
    return HttpResponse.json({
      enrollment: 'otpauth://totp/AutoServe:demo?secret=JBSWY3DPEHPK3PXP&issuer=AutoServe',
    });
  }),
  http.post('*/api/v1/auth/activation-factor', async ({ request }) => {
    const { code } = (await request.json()) as { code: string };
    return code === '123456' ? HttpResponse.json({ activated: true }) : problem(401, 'invalid_code');
  }),
  http.post('*/api/v1/auth/recover', () =>
    HttpResponse.json({
      id: '00000000-0000-4000-8000-000000000001',
      version: 1,
      correlation: crypto.randomUUID(),
    }),
  ),
  http.post('*/api/v1/auth/reset', async ({ request }) => {
    const { recovery } = (await request.json()) as { recovery: string };
    if (recovery === 'used') return problem(409, 'recovery_used');
    return HttpResponse.json({
      id: '00000000-0000-4000-8000-000000000001',
      version: 1,
      correlation: crypto.randomUUID(),
    });
  }),
  http.post('*/api/v1/auth/logout', () =>
    HttpResponse.json({
      id: '00000000-0000-4000-8000-000000000001',
      version: 1,
      correlation: crypto.randomUUID(),
    }),
  ),
  http.get('*/api/v1/auth/sessions', () =>
    HttpResponse.json({
      items: [
        {
          id: '00000000-0000-4000-8000-0000000000a1',
          device: 'Chrome on Windows',
          created_at: '2026-12-20T08:00:00Z',
          expires_at: '2026-12-21T08:00:00Z',
          mfa_at: '2026-12-20T08:01:00Z',
        },
        {
          id: '00000000-0000-4000-8000-0000000000a2',
          device: 'Safari on iPhone',
          created_at: '2026-12-18T10:00:00Z',
          expires_at: '2026-12-25T10:00:00Z',
        },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/auth/sessions/:id/revoke', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
  ),
];
