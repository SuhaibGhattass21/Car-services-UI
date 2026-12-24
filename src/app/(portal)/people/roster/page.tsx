import { RosterPage } from '@/features/people/ui/roster';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['HR', 'Manager']}>
      <RosterPage />
    </RequireRoles>
  );
}
