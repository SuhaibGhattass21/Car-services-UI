import { ClaimPage } from '@/features/support/ui/warranties';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/support/claims/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['CS', 'Manager']}>
      <ClaimPage id={id} />
    </RequireRoles>
  );
}
