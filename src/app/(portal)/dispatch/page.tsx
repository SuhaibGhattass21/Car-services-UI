import { DispatchBoard } from '@/features/dispatch/ui/dispatch-board';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Ops', 'Fleet']}>
      <DispatchBoard />
    </RequireRoles>
  );
}
