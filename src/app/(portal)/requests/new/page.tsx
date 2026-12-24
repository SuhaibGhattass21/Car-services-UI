import { NewRequest } from '@/features/intake/ui/new-request';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS', 'Ops']}>
      <NewRequest />
    </RequireRoles>
  );
}
