import { Suspense } from 'react';
import { QuotesPage } from '@/features/quotes/ui/quotes';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['Finance']}>
      <Suspense>
        <QuotesPage />
      </Suspense>
    </RequireRoles>
  );
}
