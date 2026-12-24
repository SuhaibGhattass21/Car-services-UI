import { ContactsPage } from '@/features/customers/ui/interactions';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/customers/[id]/contacts'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['CS', 'Ops']}>
      <ContactsPage customer={id} />
    </RequireRoles>
  );
}
