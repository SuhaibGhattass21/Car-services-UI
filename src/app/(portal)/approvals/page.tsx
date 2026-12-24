import { ApprovalsPage } from '@/features/tasks/ui/approvals-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Manager', 'SA']}>
      <ApprovalsPage />
    </RequireRoles>
  );
}
