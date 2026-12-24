import { WorkshopBoard } from '@/features/workshop/ui/board';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Workshop']}>
      <WorkshopBoard />
    </RequireRoles>
  );
}
