'use client';

import { useQuery } from '@tanstack/react-query';
import { JobWork } from '@/features/technical/ui/work-orders';
import { jobByIdQuery } from '@/features/dispatch/api';

/** The Work tab: it needs the job's request for the service items, which the job page already holds in cache. */
export function JobWorkTab({ id }: { id: string }) {
  const job = useQuery(jobByIdQuery(id));
  return job.data ? <JobWork job={id} request={job.data.request} /> : null;
}
