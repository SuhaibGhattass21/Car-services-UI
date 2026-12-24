import { TowDecision } from '@/features/dispatch/ui/tow-decision';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/jobs/[id]/tow'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Ops', 'Finance']}>
      <TowDecision jobId={id} />
    </RequireRoles>
  );
}
