import type { ReactNode } from 'react';
import { WelcomePanel } from '@/shared/brand/welcome-panel';
import { LanguageToggle } from '../(portal)/_shell/prefs';

// Signed-out pages: the welcome panel on the reading side, the form beside it on canvas.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh content-start lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:content-stretch">
      <WelcomePanel />
      <div className="relative grid">
        <div className="absolute end-4 top-4 z-10">
          <LanguageToggle />
        </div>
        <main className="grid content-center justify-items-center p-6 pt-20 lg:px-10 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
