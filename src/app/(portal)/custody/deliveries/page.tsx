import { DeliveriesPage } from '@/features/custody/ui/deliveries';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS', 'Ops']}>
      <DeliveriesPage />
    </RequireRoles>
  );
}
