import { ListsPage } from '@/features/catalog/ui/lists-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['SA']}>
      <ListsPage />
    </RequireRoles>
  );
}
