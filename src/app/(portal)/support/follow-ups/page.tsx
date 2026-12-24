import { FollowUpsPage } from '@/features/customers/ui/interactions';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS', 'Ops']}>
      <FollowUpsPage />
    </RequireRoles>
  );
}
