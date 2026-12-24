import { MovementsPage } from '@/features/procurement/ui/movements';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/procurement/orders/[id]/movements'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Proc']}>
      <MovementsPage purchase={id} />
    </RequireRoles>
  );
}
