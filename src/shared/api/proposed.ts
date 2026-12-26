// Operations the portal needs and contracts/openapi.json does not have yet. They are typed here, by hand, so nobody
// mistakes them for the agreed contract. Each one is explained in docs/contract/proposed.md. When the backend adds an
// operation to the contract, regenerate schema.d.ts and delete its entry here.
import type { DepartmentCode, Level } from '@/domain/access';
import type { Receipt } from './types';

type Query<Q> = { parameters: { query?: Q; header?: never; path?: never; cookie?: never } };
type Answer<R> = {
  responses: { 200: { headers: Record<string, unknown>; content: { 'application/json': R } } };
};
type Empty = {
  put?: never;
  delete?: never;
  options?: never;
  head?: never;
  patch?: never;
  trace?: never;
};
type Get<R, Q = Record<string, never>> = Empty & { get: Query<Q> & Answer<R>; post?: never };
interface CommandHeader {
  'Idempotency-Key': string;
}
type Post<B, P = undefined> = {
  parameters: { query?: never; header: CommandHeader; cookie?: never } & (P extends undefined
    ? { path?: never }
    : { path: P });
  requestBody: { content: { 'application/json': B } };
} & Answer<Receipt>;

/** One page of the portal for one person. `fixed` cannot be turned off; `restricted` only the Super Admin may turn on. */
export interface PageGrant {
  page: string;
  on: boolean;
  fixed?: boolean;
  restricted?: boolean;
  by?: string;
}
export interface AccessPerson {
  id: string;
  name: string;
  title: string;
  photo?: string;
  login: string;
  department?: DepartmentCode;
  level: Level;
  pages: PageGrant[];
  /** False when the reader may look but not change, for example another head or yourself. */
  editable: boolean;
}
export interface AccessRequest {
  id: string;
  person: string;
  name: string;
  title: string;
  photo?: string;
  department?: DepartmentCode;
  page: string;
  reason: string;
  at: string;
  state: 'pending' | 'approved' | 'rejected';
  decided_by?: string;
}

/** Any record by id, in words a person can read: the portal never shows a raw id. */
export interface DirectoryEntry {
  id: string;
  kind: 'person' | 'customer' | 'vehicle' | 'partner' | 'team' | 'unit' | 'record' | 'district' | 'term';
  label: string;
  detail?: string;
  photo?: string;
  href?: string;
}

export interface Notice {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  detail: string;
  at: string;
  read: boolean;
  href?: string;
}

export interface HomeTile {
  id: string;
  value: number;
  unit: 'count' | 'money' | 'percent' | 'minutes' | 'rating';
  /** The last days, oldest first, for the small line. */
  trend?: number[];
  /** Change against the period before, in percent, worked out by the server. */
  change?: number;
  /** Which direction is good news. */
  better?: 'up' | 'down';
  href?: string;
}
export interface HomeNeed {
  id: string;
  kind:
    | 'request'
    | 'dispatch'
    | 'approval'
    | 'money'
    | 'part'
    | 'quality'
    | 'people'
    | 'support'
    | 'custody'
    | 'access';
  title: string;
  detail: string;
  at?: string;
  urgent?: boolean;
  photo?: string;
  href: string;
}
export interface HomeJob {
  id: string;
  ref: string;
  car: string;
  plate: string;
  photo?: string;
  customer: string;
  place?: string;
  state: 'confirmed' | 'active' | 'ready' | 'released' | 'closed' | 'terminated';
  custody?: boolean;
  working?: boolean;
  lead?: string;
  lead_photo?: string;
  eta?: string;
  href?: string;
}
export interface HomePerson {
  id: string;
  name: string;
  title: string;
  photo?: string;
  status: 'working' | 'free' | 'late' | 'off' | 'leave';
  note?: string;
}
export interface HomeChart {
  id: string;
  unit: 'count' | 'money' | 'percent' | 'minutes';
  shape: 'area' | 'bars' | 'share';
  /** `day` is a date, `label` a word. One of the two names the point. */
  points: { day?: string; label?: string; value: number; compare?: number }[];
}
export interface HomeView {
  tiles: HomeTile[];
  needs: HomeNeed[];
  jobs: HomeJob[];
  people: HomePerson[];
  charts: HomeChart[];
}

export interface Proposed {
  '/home': Get<HomeView>;
  '/directory': Get<{ items: DirectoryEntry[] }, { ids: string }>;
  '/me/notices': Get<{ items: Notice[]; unread: number }>;
  '/me/notices/read': Empty & { get?: never; post: Post<{ ids: string[] }> };
  '/access/people': Get<{ items: AccessPerson[] }>;
  '/access/people/{id}/pages': Empty & {
    get?: never;
    post: Post<{ page: string; on: boolean; reason?: string }, { id: string }>;
  };
  '/access/requests': Empty & {
    get: Get<{ items: AccessRequest[] }>['get'];
    post: Post<{ page: string; reason: string }>;
  };
  '/access/requests/{id}/decide': Empty & {
    get?: never;
    post: Post<{ decision: 'approve' | 'reject' }, { id: string }>;
  };
}
