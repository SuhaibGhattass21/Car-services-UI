import { PartnerPage } from '@/features/procurement/ui/partners';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/procurement/partners/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Proc', 'Ops', 'Finance']}>
      <PartnerPage id={id} />
    </RequireRoles>
  );
}
