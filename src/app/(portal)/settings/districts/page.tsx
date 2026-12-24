import { DistrictsPage } from '@/features/dispatch/ui/districts-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['SA', 'Ops']}>
      <DistrictsPage />
    </RequireRoles>
  );
}
