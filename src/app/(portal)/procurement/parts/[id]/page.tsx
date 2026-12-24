import { PartPage } from '@/features/procurement/ui/parts';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/procurement/parts/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Technical', 'Proc']}>
      <PartPage id={id} />
    </RequireRoles>
  );
}
