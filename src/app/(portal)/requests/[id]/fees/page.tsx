import { FeesPage } from '@/features/intake/ui/fees-page';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/requests/[id]/fees'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Ops', 'Finance']}>
      <FeesPage id={id} />
    </RequireRoles>
  );
}
