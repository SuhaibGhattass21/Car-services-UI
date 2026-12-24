import { NewHandover } from '@/features/custody/ui/handover';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/custody/[id]/handover/new'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Ops']}>
      <NewHandover custody={id} />
    </RequireRoles>
  );
}
