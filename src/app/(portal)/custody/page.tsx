import { Suspense } from 'react';
import { CustodyListPage } from '@/features/custody/ui/custody';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Ops', 'CS']}>
      <Suspense>
        <CustodyListPage />
      </Suspense>
    </RequireRoles>
  );
}
