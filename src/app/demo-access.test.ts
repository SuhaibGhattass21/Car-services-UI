import { departments, pageState } from '@/domain/access';
import { everything } from '@/domain/roles';
import {
  grantsOf,
  plans,
  quickAccounts,
  restricted,
  rolesOf,
  sessionFor,
  setPage,
} from '@/mocks/demo/access';
import { people } from '@/mocks/demo/people';
import { nav, pathState, stateOf } from './nav';

const quick = people.filter((p) => p.quick);
const by = (login: string) => people.find((p) => p.login === login)!;
const on = (login: string) =>
  grantsOf(by(login))
    .filter((g) => g.on)
    .map((g) => g.page);

beforeEach(() => localStorage.clear());

test('the sign-in page offers the owner, the executive, and a head and an employee of every department', () => {
  expect(quickAccounts()).toHaveLength(16);
  expect(quick.filter((p) => p.level === 'owner')).toHaveLength(1);
  expect(quick.filter((p) => p.level === 'viewer')).toHaveLength(1);
  for (const d of departments)
    expect(quick.filter((p) => p.department === d).map((p) => p.level)).toEqual(['head', 'employee']);
});

test('every account signs in with a different name', () => {
  const logins = people.flatMap((p) => p.login ?? []);
  expect(new Set(logins).size).toBe(logins.length);
});

test.each(departments)('%s: the head opens every page of the department, the employee only some', (d) => {
  const head = quick.find((p) => p.department === d && p.level === 'head')!;
  const employee = quick.find((p) => p.department === d && p.level === 'employee')!;
  const open = (p: typeof head) => grantsOf(p).filter((g) => g.on).map((g) => g.page); // prettier-ignore
  expect(open(head)).toEqual(expect.arrayContaining(plans[d].pages));
  expect(open(employee).length).toBeGreaterThan(0);
  expect(open(employee).length).toBeLessThan(open(head).length);
  for (const page of open(employee)) expect(open(head)).toContain(page);
});

test('no employee starts with a restricted page', () => {
  for (const p of people.filter((x) => x.level === 'employee'))
    for (const g of grantsOf(p)) if (g.on) expect(restricted).not.toContain(g.page);
});

test('the executive reads reports and nothing else', () => {
  expect(on('executive')).toEqual(['reports', 'exports']);
});

test('a page that is turned on opens it, and brings the smallest role that makes it useful', () => {
  const p = by('cs.staff');
  expect(pageState(sessionFor(p), 'vehicles')).toBe('locked');
  setPage(by('cs.admin'), p, 'vehicles', true);
  expect(pageState(sessionFor(p), 'vehicles')).toBe('open');
  setPage(by('super.admin'), p, 'payments', true);
  expect(rolesOf(p)).toContain('Cashier');
  expect(rolesOf(p)).not.toContain('Finance');
  setPage(by('super.admin'), p, 'payments', false);
  expect(rolesOf(p)).not.toContain('Cashier');
});

test('a page of another department is hidden, not locked', () => {
  expect(pageState(sessionFor(by('hr.staff')), 'payments')).toBe('hidden');
});

test('every page of the plans exists in the menu', () => {
  for (const d of departments)
    for (const page of [...plans[d].pages, ...plans[d].head]) expect(nav.map((x) => x.id)).toContain(page);
});

test('the menu agrees with the server: a page that is on opens, one that is off shows a lock', () => {
  for (const p of people.filter((x) => x.login)) {
    const session = everything(sessionFor(p));
    for (const g of grantsOf(p)) {
      const item = nav.find((x) => x.id === g.page)!;
      expect(`${p.login} ${g.page} ${stateOf(item, session)}`).toBe(
        `${p.login} ${g.page} ${g.on ? 'open' : 'locked'}`,
      );
    }
  }
});

test('typing the address of a page is no way around the lock', () => {
  const session = sessionFor(by('cs.staff'));
  expect(pathState('/vehicles', session)).toBe('locked');
  expect(pathState('/finance/settlements', session)).toBe('hidden');
  expect(pathState('/customers', session)).toBe('open');
});
