import { LeavePage } from '@/features/people/ui/leave';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Manager']}>
      <LeavePage />
    </RequireRoles>
  );
}
