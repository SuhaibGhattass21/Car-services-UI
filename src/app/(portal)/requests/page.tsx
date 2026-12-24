import { Suspense } from 'react';
import { RequestsPage } from '@/features/intake/ui/requests-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS', 'Ops', 'Finance']}>
      <Suspense>
        <RequestsPage />
      </Suspense>
    </RequireRoles>
  );
}
