import { FormDetail } from '@/features/catalog/ui/form-detail';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/settings/forms/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['SA']}>
      <FormDetail id={id} />
    </RequireRoles>
  );
}
