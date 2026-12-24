import { LiveMap } from '@/features/tracking/ui/live-map';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Ops', 'Fleet']}>
      <LiveMap />
    </RequireRoles>
  );
}
