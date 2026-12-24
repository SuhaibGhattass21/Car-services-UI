import { DiagnosisPage } from '@/features/technical/ui/diagnosis';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/work-orders/[id]/diagnosis'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Technical', 'Workshop', 'Ops']}>
      <DiagnosisPage work={id} />
    </RequireRoles>
  );
}
