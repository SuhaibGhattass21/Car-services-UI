'use client';

import { useQuery } from '@tanstack/react-query';
import { jobByIdQuery } from '@/features/dispatch/api';
import { Updates } from '@/features/jobs/ui/updates';
import { RequireRoles } from '@/shared/session';

/** Only Operations publishes to the customer. The job's reference comes from the job already in the cache. */
export function JobUpdates({ id }: { id: string }) {
  const job = useQuery(jobByIdQuery(id));
  return (
    <RequireRoles roles={['Ops']}>
      <Updates job={id} jobRef={job.data?.ref ?? id.slice(0, 8)} />
    </RequireRoles>
  );
}
