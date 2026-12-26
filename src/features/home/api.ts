import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';

/** One answer for the whole first screen, already cut to the person's role. Proposed: docs/contract/proposed.md P-05. */
export const homeQuery = () =>
  queryOptions({
    queryKey: ['home'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/home', { signal })),
    refetchInterval: 30_000,
  });
