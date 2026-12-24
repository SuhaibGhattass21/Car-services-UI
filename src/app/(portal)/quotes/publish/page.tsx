import { PublishPage } from '@/features/quotes/ui/publish-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Ops', 'Technical']}>
      <PublishPage />
    </RequireRoles>
  );
}
