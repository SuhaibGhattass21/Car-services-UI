import { AllocatePage } from '@/features/billing/ui/allocate';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/finance/payments/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Finance']}>
      <AllocatePage id={id} />
    </RequireRoles>
  );
}
