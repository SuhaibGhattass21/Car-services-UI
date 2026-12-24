import { FleetUnitPage } from '@/features/dispatch/ui/fleet-pages';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/dispatch/fleet/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Fleet']}>
      <FleetUnitPage id={id} />
    </RequireRoles>
  );
}
