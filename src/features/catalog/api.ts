import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type Lookup = RecordOf<'lookup'>;

export const lookupKeys = { all: ['lookups'] as const };

/** SA reads every option of every family; the list has no family filter, so families are grouped in the browser (Q21). */
export const lookupsQuery = () =>
  queryOptions({
    queryKey: [...lookupKeys.all, 'all'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/lookups', { params: { query: { limit: 500 } }, signal })),
  });

export interface LookupInput {
  family: string;
  code: string;
  parent?: string;
  label_en: string;
  label_ar: string;
  active: boolean;
}

export const useCreateLookup = () =>
  useCommand(
    (body: LookupInput, headers) => unwrap(api.POST('/lookups', { params: { header: headers }, body })),
    {
      refresh: [lookupKeys.all, ['reference']],
    },
  );

/** Labels are edited through the allow-listed metadata operation. */
export const useRelabel = (option: Pick<Lookup, 'id' | 'version'>) =>
  useCommand(
    (changes: { label_en: string; label_ar: string }, headers) =>
      unwrap(
        api.PATCH('/records/{id}/metadata', {
          params: { path: { id: option.id }, header: { ...headers, ...ifMatch(option.version) } },
          body: { target_type: 'lookup', changes },
        }),
      ),
    { refresh: [lookupKeys.all, ['reference']] },
  );

export const useMerge = (option: Pick<Lookup, 'id' | 'family'>) =>
  useCommand(
    (body: { survivor: string; reason: string }, headers) =>
      unwrap(
        api.POST('/references/{id}/merge', {
          params: { path: { id: option.id }, header: headers },
          body: { family: option.family, ...body },
        }),
      ),
    { refresh: [lookupKeys.all, ['reference']] },
  );

export const useArchive = (option: Pick<Lookup, 'id'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/records/{id}/archive', {
          params: { path: { id: option.id }, header: headers },
          body: { target_type: 'lookup', ...body },
        }),
      ),
    { refresh: [lookupKeys.all, ['reference']] },
  );
