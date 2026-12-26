// One list for the menu, the page guard and the tests. Roles are the ones the task cards name; the server still decides.
import {
  Banknote,
  BarChart3,
  Boxes,
  Briefcase,
  CalendarClock,
  CalendarDays,
  CalendarOff,
  Car,
  CircleDollarSign,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Hammer,
  Handshake,
  Home,
  Inbox,
  KeyRound,
  Landmark,
  Layers,
  LifeBuoy,
  List,
  ListChecks,
  Map,
  MapPinned,
  Package,
  PhoneCall,
  Receipt,
  Scale,
  ScrollText,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Truck,
  User,
  UserCog,
  UserKey,
  UsersRound,
  Wallet,
  Warehouse,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type enNav from '@/messages/en/nav.json';
import { type PageState, pageState } from '@/domain/access';
import { hasRole, type Role, type Session } from '@/domain/roles';

export type NavGroup =
  'work' | 'intake' | 'ops' | 'tech' | 'money' | 'buy' | 'cust' | 'people' | 'reports' | 'settings';

export type NavId = keyof (typeof enNav)['items'];

export interface NavItem {
  id: NavId;
  href: string;
  group: NavGroup;
  icon: LucideIcon;
  /** Roles that see it. `'all'` is every signed-in employee. */
  roles: Role[] | 'all';
}

export const groups: NavGroup[] = [
  'work',
  'intake',
  'ops',
  'tech',
  'money',
  'buy',
  'cust',
  'people',
  'reports',
  'settings',
];

export const nav: NavItem[] = [
  { id: 'home', href: '/', group: 'work', icon: Home, roles: 'all' },
  { id: 'work', href: '/work', group: 'work', icon: Inbox, roles: 'all' },
  { id: 'team', href: '/team', group: 'work', icon: UsersRound, roles: ['Manager', 'SA', 'Ops'] },
  { id: 'approvals', href: '/approvals', group: 'work', icon: ClipboardCheck, roles: ['Manager', 'SA'] },
  { id: 'me', href: '/me', group: 'work', icon: Clock, roles: 'all' },
  { id: 'emergency', href: '/requests/emergency', group: 'intake', icon: PhoneCall, roles: ['CS'] },
  {
    id: 'requests',
    href: '/requests',
    group: 'intake',
    icon: ClipboardList,
    roles: ['CS', 'Ops', 'Finance'],
  },
  {
    id: 'appointments',
    href: '/requests/appointments',
    group: 'intake',
    icon: CalendarDays,
    roles: ['CS', 'Ops'],
  },
  {
    id: 'jobs',
    href: '/jobs',
    group: 'ops',
    icon: Briefcase,
    roles: ['Ops', 'CS', 'Finance', 'Technical', 'QC'],
  },
  { id: 'dispatch', href: '/dispatch', group: 'ops', icon: Truck, roles: ['Ops', 'Fleet'] },
  { id: 'teams', href: '/dispatch/teams', group: 'ops', icon: UsersRound, roles: ['Ops'] },
  { id: 'fleet', href: '/dispatch/fleet', group: 'ops', icon: Car, roles: ['Fleet'] },
  { id: 'map', href: '/map', group: 'ops', icon: Map, roles: ['Ops', 'Fleet'] },
  { id: 'custody', href: '/custody', group: 'ops', icon: Warehouse, roles: ['Ops', 'CS'] },
  { id: 'deliveries', href: '/custody/deliveries', group: 'ops', icon: Package, roles: ['CS', 'Ops'] },
  {
    id: 'workOrders',
    href: '/work-orders',
    group: 'tech',
    icon: Wrench,
    roles: ['Ops', 'Technical', 'Workshop', 'QC'],
  },
  { id: 'workshop', href: '/workshop', group: 'tech', icon: Hammer, roles: ['Workshop'] },
  {
    id: 'quality',
    href: '/quality',
    group: 'tech',
    icon: ShieldCheck,
    roles: ['QC', 'QCManager', 'Technical', 'Ops'],
  },
  {
    id: 'quotes',
    href: '/quotes',
    group: 'tech',
    icon: FileText,
    roles: ['Finance', 'Technical', 'Ops', 'SA'],
  },
  {
    id: 'payments',
    href: '/finance/payments',
    group: 'money',
    icon: Banknote,
    roles: ['Finance', 'Cashier'],
  },
  { id: 'invoices', href: '/finance/invoices', group: 'money', icon: Receipt, roles: ['Finance'] },
  {
    id: 'adjustments',
    href: '/finance/adjustments',
    group: 'money',
    icon: Scale,
    roles: ['Finance', 'FinanceManager', 'SA'],
  },
  { id: 'cash', href: '/finance/cash', group: 'money', icon: Wallet, roles: ['Finance'] },
  {
    id: 'expenses',
    href: '/finance/expenses',
    group: 'money',
    icon: CircleDollarSign,
    roles: ['Finance', 'FinanceManager'],
  },
  {
    id: 'settlements',
    href: '/finance/settlements',
    group: 'money',
    icon: Landmark,
    roles: ['Finance', 'FinanceManager'],
  },
  {
    id: 'partners',
    href: '/procurement/partners',
    group: 'buy',
    icon: Handshake,
    roles: ['Proc', 'Ops', 'Finance'],
  },
  { id: 'parts', href: '/procurement/parts', group: 'buy', icon: Boxes, roles: ['Technical', 'Proc'] },
  {
    id: 'orders',
    href: '/procurement/orders',
    group: 'buy',
    icon: ShoppingCart,
    roles: ['Proc', 'ProcManager'],
  },
  { id: 'customers', href: '/customers', group: 'cust', icon: User, roles: ['CS', 'Ops'] },
  { id: 'vehicles', href: '/vehicles', group: 'cust', icon: Car, roles: ['CS', 'Technical', 'SA'] },
  {
    id: 'support',
    href: '/support',
    group: 'cust',
    icon: LifeBuoy,
    roles: ['CS', 'Ops', 'Manager', 'Finance'],
  },
  { id: 'teamAccess', href: '/team/access', group: 'people', icon: UserKey, roles: ['Manager', 'SA'] },
  { id: 'people', href: '/people', group: 'people', icon: UserCog, roles: ['HR', 'SA'] },
  { id: 'roster', href: '/people/roster', group: 'people', icon: CalendarClock, roles: ['HR', 'Manager'] },
  {
    id: 'attendance',
    href: '/people/attendance',
    group: 'people',
    icon: ListChecks,
    roles: ['Manager', 'HR'],
  },
  { id: 'leave', href: '/people/leave', group: 'people', icon: CalendarOff, roles: ['Manager'] },
  {
    id: 'training',
    href: '/people/training',
    group: 'people',
    icon: GraduationCap,
    roles: ['HR', 'Manager'],
  },
  {
    id: 'reports',
    href: '/reports',
    group: 'reports',
    icon: BarChart3,
    roles: ['Executive', 'Manager', 'Finance'],
  },
  {
    id: 'exports',
    href: '/reports/exports',
    group: 'reports',
    icon: Download,
    roles: ['Executive', 'Manager', 'Finance'],
  },
  { id: 'lists', href: '/settings/lists', group: 'settings', icon: List, roles: ['SA'] },
  { id: 'forms', href: '/settings/forms', group: 'settings', icon: ClipboardList, roles: ['SA'] },
  {
    id: 'policies',
    href: '/settings/policies',
    group: 'settings',
    icon: SlidersHorizontal,
    roles: ['SA', 'Finance'],
  },
  { id: 'services', href: '/settings/services', group: 'settings', icon: Layers, roles: ['SA'] },
  { id: 'access', href: '/settings/access', group: 'settings', icon: KeyRound, roles: ['SA'] },
  { id: 'districts', href: '/settings/districts', group: 'settings', icon: MapPinned, roles: ['SA', 'Ops'] },
  { id: 'audit', href: '/settings/audit', group: 'settings', icon: ScrollText, roles: ['SA'] },
];

/** Everyone always has these: a person can never be locked out of their own work, time and home. */
export const always: NavId[] = ['home', 'work', 'me'];

/** Open, locked (their department has it, nobody turned it on for them yet) or hidden. */
export const stateOf = (item: NavItem, session: Session): PageState => {
  if (always.includes(item.id)) return 'open';
  return (
    pageState(session, item.id) ??
    (item.roles === 'all' || hasRole(session, ...item.roles) ? 'open' : 'hidden')
  );
};
export const canSee = (item: NavItem, session: Session) => stateOf(item, session) === 'open';

/** What the menu shows this person, by group, in the order above. Locked pages stay in place, with a lock. */
export const navFor = (session: Session) =>
  groups
    .map((group) => ({
      group,
      items: nav
        .filter((i) => i.group === group)
        .map((i) => ({ ...i, state: stateOf(i, session) }))
        .filter((i) => i.state !== 'hidden'),
    }))
    .filter((g) => g.items.length > 0);

/** The item that owns a path: the longest address that is the path or a parent of it. */
export const itemFor = (path: string) =>
  [...nav]
    .sort((a, b) => b.href.length - a.href.length)
    .find((i) => path === i.href || (i.href !== '/' && path.startsWith(`${i.href}/`)));

/**
 * Pages inside a menu item's folder that a different set of roles may open (the item's roles cannot open them, and
 * the menu does not list them). They are reached by a link on the page that owns them.
 */
export const exceptions: { match: RegExp; roles: Role[] }[] = [
  // Restricted workshop feedback (R-12): readers are Operations Manager, Operations and Super Admin; writers Workshop and Technical.
  { match: /^\/work-orders\/[^/]+\/feedback$/, roles: ['Workshop', 'Technical', 'OpsManager', 'Ops', 'SA'] },
  // Provider warranties are recorded by Technical as well as Customer Service (task 10.5).
  { match: /^\/support\/warranties$/, roles: ['CS', 'Technical'] },
  // Evaluations are the Manager's; HR reads them (task 11.5).
  { match: /^\/people\/evaluations$/, roles: ['Manager', 'HR'] },
];

/** A path with no menu item (for example /account) is open to every signed-in person. */
export const pathState = (path: string, session: Session): PageState => {
  const exception = exceptions.find((e) => e.match.test(path));
  if (exception) return hasRole(session, ...exception.roles) ? 'open' : 'hidden';
  const item = itemFor(path);
  return item ? stateOf(item, session) : 'open';
};
export const mayOpen = (path: string, session: Session) => pathState(path, session) === 'open';
