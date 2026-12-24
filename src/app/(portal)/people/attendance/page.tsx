import { AttendancePage } from '@/features/people/ui/attendance';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Manager', 'HR']}>
      <AttendancePage />
    </RequireRoles>
  );
}
