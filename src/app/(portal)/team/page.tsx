import { TeamQueue } from '@/features/tasks/ui/team-queue';
import { RequireRoles } from '@/shared/session';

export default function TeamPage() {
  return (
    <RequireRoles roles={['Manager', 'SA', 'Ops']}>
      <TeamQueue />
    </RequireRoles>
  );
}
