import { Suspense } from 'react';
import { InvoicesPage } from '@/features/billing/ui/invoices';

export default function Page() {
  return (
    <Suspense>
      <InvoicesPage />
    </Suspense>
  );
}
