import { Suspense } from 'react';
import { SettlementsPage } from '@/features/billing/ui/settlements';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Finance', 'FinanceManager']}>
      <Suspense>
        <SettlementsPage />
      </Suspense>
    </RequireRoles>
  );
}
