import { Suspense } from 'react';
import { RatingsPage } from '@/features/support/ui/ratings';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['CS']}>
      <Suspense>
        <RatingsPage />
      </Suspense>
    </RequireRoles>
  );
}
