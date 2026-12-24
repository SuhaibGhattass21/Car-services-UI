import { Suspense } from 'react';
import { WorkOrdersPage } from '@/features/technical/ui/work-orders';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Ops', 'Technical', 'Workshop', 'QC']}>
      <Suspense>
        <WorkOrdersPage />
      </Suspense>
    </RequireRoles>
  );
}
