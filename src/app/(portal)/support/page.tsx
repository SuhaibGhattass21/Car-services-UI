import { Suspense } from 'react';
import { SupportPage } from '@/features/support/ui/support';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS', 'Ops', 'Manager', 'Finance']}>
      <Suspense>
        <SupportPage />
      </Suspense>
    </RequireRoles>
  );
}
