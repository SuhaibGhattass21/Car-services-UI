import { type Role, type Session } from './roles';

/** The seven departments of the business requirements. Colour and picture follow the department everywhere. */
export const departments = [
  'customer_service',
  'operations',
  'technical',
  'procurement',
  'quality',
  'finance',
  'hr',
] as const;
export type DepartmentCode = (typeof departments)[number];

export const levels = ['owner', 'viewer', 'head', 'employee'] as const;
/** Owner: Super Admin. Head: runs one department. Employee: works in one. Viewer: Executive, reads reports only. */
export type Level = (typeof levels)[number];

export type PageState = 'open' | 'locked' | 'hidden';

/**
 * What the server says about one page for this person. It sends `page:<id>` for a page that is on and `page:<id>:off` for
 * a page of their department that is still off. A session with no `page:` entry is an older server: the role decides.
 */
export function pageState(session: Session, page: string): PageState | undefined {
  if (session.roles.includes('SA')) return 'open';
  if (!session.permissions.some((p) => p.startsWith('page:'))) return undefined;
  if (session.permissions.includes(`page:${page}`)) return 'open';
  return session.permissions.includes(`page:${page}:off`) ? 'locked' : 'hidden';
}

/** Which department's room a person works in. Decides the picture and the words of their dashboard, never a permission. */
const homes: [DepartmentCode, Role[]][] = [
  ['customer_service', ['CS']],
  ['operations', ['OpsManager', 'Ops', 'Fleet']],
  ['technical', ['Technical', 'Workshop']],
  ['procurement', ['ProcManager', 'Proc']],
  ['quality', ['QCManager', 'QC']],
  ['finance', ['FinanceManager', 'Finance', 'Cashier']],
  ['hr', ['HR']],
];
export type Desk = DepartmentCode | 'owner' | 'executive' | 'staff';
export function deskOf(session: Session): Desk {
  if (session.roles.includes('SA')) return 'owner';
  const own = homes.find(([, held]) => held.some((r) => session.roles.includes(r)));
  if (own) return own[0];
  return session.roles.includes('Executive') ? 'executive' : 'staff';
}
