import { CustodyPage } from '@/features/custody/ui/custody';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/custody/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Ops', 'CS']}>
      <CustodyPage id={id} />
    </RequireRoles>
  );
}
