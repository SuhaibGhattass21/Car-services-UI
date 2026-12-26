import { useTranslations } from 'next-intl';
import { Logo, MARK } from './logo';

/**
 * The welcome panel: sign-in only. A short navy band under 1024px, the full reading side from there.
 * The slot at the bottom stays empty until an approved photo exists (G-16).
 */
export function WelcomePanel() {
  const t = useTranslations('common');
  return (
    <aside className="welcome grid min-h-28 content-between gap-10 p-6 lg:min-h-dvh lg:p-12">
      <svg viewBox="0 0 100 45.4" aria-hidden className="welcome-mark">
        <path d={MARK} />
      </svg>
      <div className="relative z-10 grid gap-6">
        <Logo onNav className="w-44 lg:w-56" />
        <p className="hidden max-w-md text-4xl font-bold lg:block"><bdi lang="en">{t('tagline')}</bdi></p>
      </div>
      <div data-slot="photo" className="relative z-10 hidden" />
    </aside>
  );
}
