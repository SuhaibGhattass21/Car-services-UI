import { RequestPage } from '@/features/intake/ui/request-page';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/requests/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['CS', 'Ops', 'Finance']}>
      <RequestPage id={id} />
    </RequireRoles>
  );
}
