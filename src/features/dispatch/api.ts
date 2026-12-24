import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import type { RecordOf } from '@/shared/api/types';
import { useCommand } from '@/shared/api/use-command';

export type District = RecordOf<'district'>;
export const districtKeys = { all: ['districts'] as const };

export const districtsQuery = () =>
  queryOptions({
    queryKey: districtKeys.all,
    queryFn: ({ signal }) => unwrap(api.GET('/districts', { params: { query: { limit: 200 } }, signal })),
  });

export const useCreateDistrict = () =>
  useCommand(
    (body: { code: string; name: string; boundary: Record<string, unknown>; active: boolean }, headers) =>
      unwrap(api.POST('/districts', { params: { header: headers }, body })),
    { refresh: [districtKeys.all] },
  );
