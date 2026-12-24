import { TrainingPage } from '@/features/people/ui/training';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['HR', 'Manager']}>
      <TrainingPage />
    </RequireRoles>
  );
}
