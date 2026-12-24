import { AppointmentsPage } from '@/features/intake/ui/appointments-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS', 'Ops']}>
      <AppointmentsPage />
    </RequireRoles>
  );
}
