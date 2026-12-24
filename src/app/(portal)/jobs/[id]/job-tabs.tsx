'use client';

import type { ReactNode } from 'react';
import { JobShell } from '@/features/jobs/ui/job-shell';
import { tabsFor } from './tabs';

/** The job frame with this route's tab list. A client file so the function can reach the client component. */
export function JobTabs({ id, children }: { id: string; children: ReactNode }) {
  return (
    <JobShell id={id} tabs={(roles) => tabsFor(roles)}>
      {children}
    </JobShell>
  );
}
