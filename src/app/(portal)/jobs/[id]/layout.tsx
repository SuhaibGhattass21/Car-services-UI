import type { ReactNode } from 'react';
import { RequireRoles } from '@/shared/session';
import { JobTabs } from './job-tabs';

export default async function JobLayout({ children, params }: LayoutProps<'/jobs/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['Ops', 'CS', 'Finance', 'Technical', 'QC']}>
      <JobTabs id={id}>{children as ReactNode}</JobTabs>
    </RequireRoles>
  );
}
