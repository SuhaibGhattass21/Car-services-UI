import { HandoverPage } from '@/features/custody/ui/handover';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/handovers/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Ops']}>
      <HandoverPage id={id} />
    </RequireRoles>
  );
}
