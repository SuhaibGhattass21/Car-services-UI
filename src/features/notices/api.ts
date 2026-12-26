import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { useCommand } from '@/shared/api/use-command';

/** Staff notices are a proposed operation: docs/contract/proposed.md P-06. */
export const noticesQuery = () =>
  queryOptions({
    queryKey: ['notices'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/me/notices', { signal })),
    refetchInterval: 60_000,
    retry: false,
  });

export const useReadNotices = () =>
  useCommand(
    (body: { ids: string[] }, headers) =>
      unwrap(api.POST('/me/notices/read', { params: { header: headers }, body })),
    { refresh: [['notices']] },
  );
