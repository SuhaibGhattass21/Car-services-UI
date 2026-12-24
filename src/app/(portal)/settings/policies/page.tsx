import { PoliciesPage } from '@/features/catalog/ui/policies-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['SA', 'Finance']}>
      <PoliciesPage />
    </RequireRoles>
  );
}
