import { InspectionPage } from '@/features/quality/ui/inspection';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/quality/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['QC', 'QCManager', 'Technical', 'Ops']}>
      <InspectionPage work={id} />
    </RequireRoles>
  );
}
