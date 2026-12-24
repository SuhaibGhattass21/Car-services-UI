import { Suspense } from 'react';
import { ExpensesPage } from '@/features/billing/ui/expenses';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Finance', 'FinanceManager']}>
      <Suspense>
        <ExpensesPage />
      </Suspense>
    </RequireRoles>
  );
}
