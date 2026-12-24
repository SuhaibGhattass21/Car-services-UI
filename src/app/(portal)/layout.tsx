import type { ReactNode } from 'react';
import { SessionGate } from '@/features/access/ui/session-gate';

// Everything behind the session lives under this folder. The shell (2.4) is added here.
export default function PortalLayout({ children }: { children: ReactNode }) {
  return <SessionGate>{children}</SessionGate>;
}
