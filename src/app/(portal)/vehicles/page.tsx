import { Suspense } from 'react';
import { VehiclesPage } from '@/features/customers/ui/vehicles';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS', 'Technical']}>
      <Suspense>
        <VehiclesPage />
      </Suspense>
    </RequireRoles>
  );
}
