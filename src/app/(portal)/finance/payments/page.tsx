import { PaymentsPage } from '@/features/billing/ui/payments-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Finance', 'Cashier']}>
      <PaymentsPage />
    </RequireRoles>
  );
}
