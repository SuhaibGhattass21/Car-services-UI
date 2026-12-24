import { Suspense } from 'react';
import { FormsList } from '@/features/catalog/ui/forms-list';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['SA']}>
      <Suspense>
        <FormsList />
      </Suspense>
    </RequireRoles>
  );
}
