import { CasePage } from '@/features/support/ui/support';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/support/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['CS', 'Ops', 'Manager', 'Finance']}>
      <CasePage id={id} />
    </RequireRoles>
  );
}
