import { FeedbackPage } from '@/features/technical/ui/feedback';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/work-orders/[id]/feedback'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Workshop', 'Technical', 'OpsManager', 'Ops', 'SA']}>
      <FeedbackPage work={id} />
    </RequireRoles>
  );
}
