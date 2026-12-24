import { AccessPage } from '@/features/access/ui/access-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['SA']}>
      <AccessPage />
    </RequireRoles>
  );
}
