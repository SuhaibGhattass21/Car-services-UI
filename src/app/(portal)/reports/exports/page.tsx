import { ExportsPage } from '@/features/reports/ui/exports';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Executive', 'Manager', 'Finance']}>
      <ExportsPage />
    </RequireRoles>
  );
}
