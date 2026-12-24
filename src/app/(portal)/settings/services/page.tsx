import { Suspense } from 'react';
import { ServicesPage } from '@/features/catalog/ui/services-page';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['SA']}>
      <Suspense>
        <ServicesPage />
      </Suspense>
    </RequireRoles>
  );
}
