import { ExceptionsPage } from '@/features/tasks/ui/exceptions-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Manager', 'SA']}>
      <ExceptionsPage />
    </RequireRoles>
  );
}
