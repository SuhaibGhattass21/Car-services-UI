import { SettlementPage } from '@/features/billing/ui/settlements';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/finance/settlements/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Finance', 'FinanceManager']}>
      <SettlementPage id={id} />
    </RequireRoles>
  );
}
