import { Suspense } from 'react';
import { AdjustmentsPage } from '@/features/billing/ui/adjustments';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Finance', 'FinanceManager', 'SA']}>
      <Suspense>
        <AdjustmentsPage />
      </Suspense>
    </RequireRoles>
  );
}
