import { WorkOrderPage } from '@/features/technical/ui/work-orders';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/work-orders/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Ops', 'Technical', 'Workshop', 'QC']}>
      <WorkOrderPage id={id} />
    </RequireRoles>
  );
}
