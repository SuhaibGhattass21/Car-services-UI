import { QuotePage } from '@/features/quotes/ui/quotes';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/quotes/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Finance', 'SA']}>
      <QuotePage id={id} />
    </RequireRoles>
  );
}
