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

export interface Session {
  actor_id: string;
  roles: string[];
  permissions: string[];
  expires_at: string;
}

// The only place that knows how a permission is spelled. See docs/contract/gaps.md G-03.
export const can = (session: Session, operation: string) => session.permissions.includes(operation);
export const hasRole = (session: Session, ...allowed: Role[]) =>
  allowed.some((r) => session.roles.includes(r));
