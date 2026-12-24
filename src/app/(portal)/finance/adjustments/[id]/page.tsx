import { AdjustmentPage } from '@/features/billing/ui/adjustments';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/finance/adjustments/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Finance', 'FinanceManager', 'SA']}>
      <AdjustmentPage id={id} />
    </RequireRoles>
  );
}
