import { Suspense } from 'react';
import { ClaimsPage } from '@/features/support/ui/warranties';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS', 'Manager']}>
      <Suspense>
        <ClaimsPage />
      </Suspense>
    </RequireRoles>
  );
}
