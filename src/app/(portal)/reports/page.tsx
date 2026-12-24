import { ReportsIndex } from '@/features/reports/ui/reports';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Executive', 'Manager', 'Finance']}>
      <ReportsIndex />
    </RequireRoles>
  );
}
