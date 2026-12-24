import { CashPage } from '@/features/billing/ui/cash';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Finance']}>
      <CashPage />
    </RequireRoles>
  );
}
