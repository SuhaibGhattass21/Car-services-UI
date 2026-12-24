import { PolicyDetail } from '@/features/catalog/ui/policy-detail';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/settings/policies/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['SA', 'Finance']}>
      <PolicyDetail id={id} />
    </RequireRoles>
  );
}
