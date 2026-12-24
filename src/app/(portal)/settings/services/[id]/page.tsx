import { ServiceDetail } from '@/features/catalog/ui/service-detail';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/settings/services/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['SA']}>
      <ServiceDetail id={id} />
    </RequireRoles>
  );
}
