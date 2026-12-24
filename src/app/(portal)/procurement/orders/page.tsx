import { Suspense } from 'react';
import { OrdersPage } from '@/features/procurement/ui/orders';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Proc', 'ProcManager', 'Finance']}>
      <Suspense>
        <OrdersPage />
      </Suspense>
    </RequireRoles>
  );
}
