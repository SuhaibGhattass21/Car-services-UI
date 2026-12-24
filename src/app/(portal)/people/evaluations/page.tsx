import { EvaluationsPage } from '@/features/people/ui/training';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Manager', 'HR']}>
      <EvaluationsPage />
    </RequireRoles>
  );
}
