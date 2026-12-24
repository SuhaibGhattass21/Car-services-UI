import { Suspense } from 'react';
import { JobsPage } from '@/features/jobs/ui/jobs-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Ops', 'CS', 'Finance', 'Technical', 'QC']}>
      <Suspense>
        <JobsPage />
      </Suspense>
    </RequireRoles>
  );
}
