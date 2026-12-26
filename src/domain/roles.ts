// Portal roles from the Contract Dictionary. Guest, Customer, Rep, Engineer, Tech, Driver, Collector and Device
// belong to the Flutter apps and never sign in here.
export const roles = [
  'SA',
  'HR',
  'Manager',
  'Ops',
  'OpsManager',
  'Fleet',
  'CS',
  'Technical',
  'Workshop',
  'QC',
  'QCManager',
  'Finance',
  'FinanceManager',
  'Cashier',
  'Proc',
  'ProcManager',
  'Executive',
  'Employee',
] as const;
export type Role = (typeof roles)[number];

/** Who the person is, for the greeting and the account card. Proposed to the backend: docs/contract/proposed.md P-01. */
export interface Profile {
  name: string;
  title: string;
  department?: string;
  photo?: string;
}

export interface Session {
  actor_id: string;
  roles: string[];
  permissions: string[];
  expires_at: string;
  profile?: Profile;
}

/**
 * The Super Admin runs the whole company, so the portal opens every screen and action to that role. Decisions that need
 * two people are safe: a seat counts the voter, not the role, so one person can never fill both (shared/approvals/seats).
 */
export const everything = (session: Session): Session =>
  session.roles.includes('SA') ? { ...session, roles: [...roles] } : session;

// The only place that knows how a permission is spelled. See docs/contract/gaps.md G-03.
export const can = (session: Session, operation: string) => session.permissions.includes(operation);
export const hasRole = (session: Session, ...allowed: Role[]) =>
  allowed.some((r) => session.roles.includes(r));
