import { TeamsPage } from '@/features/dispatch/ui/teams-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Ops']}>
      <TeamsPage />
    </RequireRoles>
  );
}
