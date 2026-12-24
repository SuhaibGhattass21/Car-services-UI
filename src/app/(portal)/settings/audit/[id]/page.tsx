import { AuditEventPage } from '@/features/audit/ui/audit';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/settings/audit/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['SA']}>
      <AuditEventPage id={id} />
    </RequireRoles>
  );
}
