import { PeopleAccess } from '@/features/access/ui/people-access';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['SA']}>
      <PeopleAccess />
    </RequireRoles>
  );
}
