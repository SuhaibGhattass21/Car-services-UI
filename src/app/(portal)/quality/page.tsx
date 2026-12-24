import { Suspense } from 'react';
import { QualityPage } from '@/features/quality/ui/inspection';
import { RequireRoles } from '@/shared/session';

export default function Page() {
  return (
    <RequireRoles roles={['QC', 'QCManager', 'Technical', 'Ops']}>
      <Suspense>
        <QualityPage />
      </Suspense>
    </RequireRoles>
  );
}
