import { Suspense } from 'react';
import { PartsPage } from '@/features/procurement/ui/parts';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Technical', 'Proc']}>
      <Suspense>
        <PartsPage />
      </Suspense>
    </RequireRoles>
  );
}
