import { queryOptions } from '@tanstack/react-query';
import type { Role } from '@/domain/roles';
import { api, unwrap } from '@/shared/api/client';
import type { RecordOf } from '@/shared/api/types';

const PAGE = 500;

/** A reference family, cached for the whole session: the options do not change while someone works. */
export const lookupQuery = (family: string, parent?: string) =>
  queryOptions({
    queryKey: ['reference', family, parent ?? null] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/reference/{family}', {
          params: { path: { family }, query: { parent, limit: PAGE } },
          signal,
        }),
      ),
    staleTime: Infinity,
    gcTime: Infinity,
  });

export type Staff = RecordOf<'staff'>;
export const staffQuery = () =>
  queryOptions({
    queryKey: ['staff', 'picker'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/staff', { params: { query: { limit: PAGE } }, signal })),
    staleTime: 5 * 60_000,
    retry: false,
  });

export const customersQuery = () =>
  queryOptions({
    queryKey: ['customers', 'picker'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/customers', { params: { query: { limit: PAGE } }, signal })),
    staleTime: 5 * 60_000,
    retry: false,
  });

export const vehiclesQuery = (filter: { make?: string; model?: string; color?: string } = {}) =>
  queryOptions({
    queryKey: ['vehicles', 'picker', filter] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/vehicles', { params: { query: { ...filter, limit: PAGE } }, signal })),
    staleTime: 60_000,
    retry: false,
  });

export const partnersQuery = (make?: string) =>
  queryOptions({
    queryKey: ['partners', 'availability', make ?? null] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/partners/availability', { params: { query: { make, limit: PAGE } }, signal })),
    staleTime: 30_000,
    retry: false,
  });

/** Districts as a pick list (SA and Operations read it; others get the id field, as with staff). */
export const districtOptionsQuery = () =>
  queryOptions({
    queryKey: ['districts', 'picker'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/districts', { params: { query: { limit: PAGE } }, signal })),
    staleTime: 5 * 60_000,
    retry: false,
  });

/** Approved pricing policies for a new offer. Finance and SA read them; Operations types the policy id. */
export const policyOptionsQuery = () =>
  queryOptions({
    queryKey: ['policies', 'picker'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/policies', { params: { query: { limit: PAGE } }, signal })) as Promise<{
        items: RecordOf<'policy'>[];
      }>,
    staleTime: 60_000,
    retry: false,
  });

/** Records a form can point at, and who may list them in the contract. SA may list everything. */
export const recordLists = {
  request: { path: '/requests', readers: ['CS', 'Ops', 'Finance'] },
  job: { path: '/jobs', readers: ['Ops', 'CS', 'Finance', 'Technical', 'QC'] },
  work: { path: '/work-orders', readers: ['Workshop', 'Ops', 'Technical', 'QC'] },
  unit: { path: '/fleet-units', readers: ['Fleet'] },
  vehicle: { path: '/vehicles', readers: ['CS', 'Technical'] },
  // The contract gives the list to SA alone; the people who fill the forms are proposed as readers too (P-08).
  form: { path: '/templates', readers: ['Technical', 'Workshop', 'QC'] },
  diagnosis: { path: '/diagnoses', readers: ['Technical', 'Workshop'] },
  exception: { path: '/exception-records', readers: ['Manager'] },
  movement: { path: '/movements', readers: ['Proc'] },
  line: { path: '/quote-lines', readers: ['Finance'] },
  payment: { path: '/payments', readers: ['Finance'] },
  invoice: { path: '/invoices', readers: ['Finance'] },
  case: { path: '/support-cases', readers: ['CS', 'Ops'] },
} as const satisfies Record<string, { path: string; readers: readonly Role[] }>;
export type RecordKind = keyof typeof recordLists;

/** Enough to find the record by its number or its car; an older one is pasted. */
const RECENT = 100;
export const recordsQuery = (kind: RecordKind, filter: Record<string, string> = {}) =>
  queryOptions({
    queryKey: ['records', 'picker', kind, filter] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET(recordLists[kind].path as '/jobs', {
          params: { query: { ...filter, limit: RECENT } as never },
          signal,
        }),
      ) as Promise<{ items: { id: string; ref?: string }[] }>,
    staleTime: 60_000,
    retry: false,
  });
