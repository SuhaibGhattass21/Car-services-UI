import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';

/** The job's work orders, to attach a quote line to one. */
export const workOrdersForJob = (job: string) =>
  queryOptions({
    queryKey: ['jobs', job, 'work-orders', 'for-quote'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/work-orders', { params: { query: { job, limit: 100 } }, signal })),
    retry: false,
  });
