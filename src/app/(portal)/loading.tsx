import { useTranslations } from 'next-intl';
import { Loader } from '@/shared/brand/loader';

/**
 * Shown the moment a link is pressed, while the next page is made. The menu and the top bar stay where they are, so
 * the person sees that something is happening and not a frozen screen. Nothing shows for the first 150ms.
 */
export default function PortalLoading() {
  const t = useTranslations('page');
  return (
    <div aria-busy="true" className="late grid gap-4">
      <Loader label={t('loading')} />
      <div className="grid gap-3" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="shimmer h-14 rounded-md" />
        ))}
      </div>
    </div>
  );
}
