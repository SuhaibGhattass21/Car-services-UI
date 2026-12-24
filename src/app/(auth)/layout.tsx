import type { ReactNode } from 'react';
import { WelcomePanel } from '@/shared/brand/welcome-panel';

// Signed-out pages: the welcome panel on the reading side, the form beside it on canvas.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <WelcomePanel />
      <main className="grid content-center justify-items-center p-6 lg:p-12">{children}</main>
    </div>
  );
}
