import { PartnersPage } from '@/features/procurement/ui/partners';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Proc', 'Ops', 'Finance']}>
      <PartnersPage />
    </RequireRoles>
  );
}
