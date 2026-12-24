import { Suspense } from 'react';
import { PeoplePage } from '@/features/people/ui/people';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['HR', 'SA']}>
      <Suspense>
        <PeoplePage />
      </Suspense>
    </RequireRoles>
  );
}
