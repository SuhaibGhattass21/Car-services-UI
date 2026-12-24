import { Suspense } from 'react';
import { AuditPage } from '@/features/audit/ui/audit';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['SA']}>
      <Suspense>
        <AuditPage />
      </Suspense>
    </RequireRoles>
  );
}
