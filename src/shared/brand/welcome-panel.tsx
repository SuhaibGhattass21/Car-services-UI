import { MapPin, ShieldCheck, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Picture } from '@/shared/ui/picture';
import { Logo } from './logo';

const points = [
  ['p1', Wrench],
  ['p2', ShieldCheck],
  ['p3', MapPin],
] as const;

/**
 * The welcome panel, on signed-out pages only. A short navy band under 1024px, the full reading side from there: the
 * tagline, what the portal does in three lines, and the 3D car on a lit floor.
 */
export function WelcomePanel() {
  const t = useTranslations('common');
  const w = useTranslations('auth.welcome');
  return (
    <aside className="night flex min-h-24 items-center p-6 lg:min-h-dvh lg:flex-col lg:items-stretch lg:justify-between lg:p-10 xl:p-14">
      <Logo onNav className="w-40 lg:w-52" />
      <div className="hidden gap-8 lg:grid">
        <p className="rise max-w-md text-4xl font-bold">{t('tagline')}</p>
        <ul className="grid gap-4">
          {points.map(([id, Icon], i) => (
            <li
              key={id}
              className="rise flex items-center gap-3 text-lg text-nav-muted"
              style={{ ['--i' as never]: i + 2 }}
            >
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-md bg-nav-ink/10 text-brand-on-nav"
              >
                <Icon className="size-5" />
              </span>
              {w(id)}
            </li>
          ))}
        </ul>
      </div>
      <span className="floor drive-in hidden lg:block">
        <Picture
          eager
          src="/art/car-front.webp"
          width={592}
          height={272}
          className="mx-auto h-auto w-full max-w-xl"
        />
      </span>
    </aside>
  );
}
