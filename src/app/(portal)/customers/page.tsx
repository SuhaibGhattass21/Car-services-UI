import { Suspense } from 'react';
import { CustomersPage } from '@/features/customers/ui/customers';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS', 'Ops']}>
      <Suspense>
        <CustomersPage />
      </Suspense>
    </RequireRoles>
  );
}
