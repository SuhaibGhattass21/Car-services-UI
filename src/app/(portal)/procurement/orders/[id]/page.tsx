import { OrderPage } from '@/features/procurement/ui/orders';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/procurement/orders/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Proc', 'ProcManager', 'Finance']}>
      <OrderPage id={id} />
    </RequireRoles>
  );
}
