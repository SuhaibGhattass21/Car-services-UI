import { Suspense } from 'react';
import { FleetPage } from '@/features/dispatch/ui/fleet-pages';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Fleet']}>
      <Suspense>
        <FleetPage />
      </Suspense>
    </RequireRoles>
  );
}
