import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { SessionGate } from '@/features/access/ui/session-gate';
import { Shell } from './_shell/shell';

// Everything behind the session lives under this folder.
export default async function PortalLayout({ children }: { children: ReactNode }) {
  const collapsed = (await cookies()).get('nav-collapsed')?.value === '1';
  return (
    <SessionGate>
      <Shell collapsed={collapsed}>{children}</Shell>
    </SessionGate>
  );
}
