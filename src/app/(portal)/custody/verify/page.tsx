import { Suspense } from 'react';
import { VerifyInbox } from '@/features/custody/ui/verification';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Ops']}>
      <Suspense>
        <VerifyInbox />
      </Suspense>
    </RequireRoles>
  );
}
