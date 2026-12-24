import { WarrantiesPage } from '@/features/support/ui/warranties';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS', 'Technical']}>
      <WarrantiesPage />
    </RequireRoles>
  );
}
