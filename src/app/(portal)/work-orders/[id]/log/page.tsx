import { RepairLogPage } from '@/features/workshop/ui/repair-log';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/work-orders/[id]/log'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Workshop', 'Technical']}>
      <RepairLogPage work={id} />
    </RequireRoles>
  );
}
