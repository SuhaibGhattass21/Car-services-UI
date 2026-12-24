// The tabs of a job page, with the roles that see each. A tab is listed here when its phase is built: the later
// phases add their line (and set `built`) instead of editing the page. Tests read this list.
import type { Role } from '@/domain/roles';

export interface JobTab {
  id: 'overview' | 'work' | 'quotes' | 'parts' | 'custody' | 'money';
  /** Path under /jobs/[id]. Empty is the overview. */
  path: string;
  roles: Role[] | 'all';
  /** False until the phase that owns the page ships. Unbuilt tabs are not shown. */
  built: boolean;
}

export const jobTabs: JobTab[] = [
  { id: 'overview', path: '', roles: 'all', built: true },
  { id: 'work', path: '/work', roles: ['Ops', 'Technical', 'QC', 'Workshop'], built: false },
  { id: 'quotes', path: '/quotes', roles: ['Finance', 'Technical', 'Ops', 'Proc'], built: false },
  { id: 'parts', path: '/parts', roles: ['Proc', 'Technical', 'Ops'], built: false },
  { id: 'custody', path: '/custody', roles: ['Ops', 'CS'], built: false },
  { id: 'money', path: '/money', roles: ['Finance'], built: false },
];

export const tabsFor = (roles: string[], opts: { includeUnbuilt?: boolean } = {}) =>
  jobTabs.filter(
    (t) => (t.built || opts.includeUnbuilt) && (t.roles === 'all' || t.roles.some((r) => roles.includes(r))),
  );
