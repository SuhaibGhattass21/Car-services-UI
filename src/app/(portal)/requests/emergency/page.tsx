import { EmergencyForm } from '@/features/intake/ui/emergency-form';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS']}>
      <EmergencyForm />
    </RequireRoles>
  );
}
