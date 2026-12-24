import { type Role, roles, type Session } from '@/domain/roles';
import { itemFor, mayOpen, nav, navFor } from './nav';

const as = (...held: Role[]): Session => ({ actor_id: 'a', roles: held, permissions: [], expires_at: '' });
const ids = (s: Session) => navFor(s).flatMap((g) => g.items.map((i) => i.id));

test('each role sees exactly the items that name it, plus those for every employee', () => {
  for (const role of roles)
    expect(ids(as(role)), role).toEqual(
      nav.filter((i) => i.roles === 'all' || i.roles.includes(role)).map((i) => i.id),
    );
});

test('what a role sees, spelled out for the roles people hold most', () => {
  expect(ids(as('CS'))).toEqual(
    [
      'work',
      'me',
      'emergency',
      'requests',
      'appointments',
      'jobs',
      'custody',
      'deliveries',
      'customers',
      'vehicles',
      'support',
    ].sort((a, b) => ids(as('CS')).indexOf(a as never) - ids(as('CS')).indexOf(b as never)),
  );
  expect(ids(as('Cashier'))).toEqual(['work', 'me', 'payments']);
  expect(ids(as('Executive'))).toEqual(['work', 'me', 'reports', 'exports']);
  expect(ids(as('SA'))).toContain('audit');
  expect(ids(as('Ops'))).not.toContain('audit');
  expect(ids(as('Workshop'))).toContain('workshop');
});

test('several roles add up, and no one sees an item twice', () => {
  const both = ids(as('Finance', 'Proc'));
  expect(new Set(both).size).toBe(both.length);
  expect(both).toEqual(expect.arrayContaining(['invoices', 'orders']));
});

test('a path belongs to the longest item that contains it', () => {
  expect(itemFor('/dispatch/teams/7')?.id).toBe('teams');
  expect(itemFor('/dispatch')?.id).toBe('dispatch');
  expect(itemFor('/requests/emergency')?.id).toBe('emergency');
  expect(itemFor('/account')).toBeUndefined();
});

test('the page guard reads the same list, and an unlisted page is open to everyone', () => {
  expect(mayOpen('/finance/invoices/3', as('CS'))).toBe(false);
  expect(mayOpen('/finance/invoices/3', as('Finance'))).toBe(true);
  expect(mayOpen('/account', as('CS'))).toBe(true);
});

test('every item has a label in both languages', async () => {
  const { messages } = await import('@/messages');
  for (const l of ['en', 'ar'] as const)
    for (const i of nav) expect(messages[l].nav.items[i.id], `${l} ${i.id}`).toBeTruthy();
});
