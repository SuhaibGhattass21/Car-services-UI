import { CustomerPage } from '@/features/customers/ui/customers';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/customers/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['CS', 'Ops', 'SA']}>
      <CustomerPage id={id} />
    </RequireRoles>
  );
}
