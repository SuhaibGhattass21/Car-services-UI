import { ExpensePage } from '@/features/billing/ui/expenses';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/finance/expenses/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Finance', 'FinanceManager']}>
      <ExpensePage id={id} />
    </RequireRoles>
  );
}
