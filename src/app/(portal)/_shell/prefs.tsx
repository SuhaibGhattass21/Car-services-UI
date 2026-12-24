'use client';

import { Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { dirOf, localeCookie, themeCookie } from '@/shared/i18n/config';
import { setCookie } from '@/shared/lib/cookie';
import { Button } from '@/shared/ui/button';
import { Select } from '@/shared/ui/controls';

/** Both choices apply to the page at once and are remembered in cookies the server reads on the next load. */
export function LanguageToggle() {
  const t = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();
  return (
    <Button
      variant="quiet"
      className="max-md:px-2"
      lang={locale === 'ar' ? 'en' : 'ar'}
      onClick={() => {
        const next = locale === 'ar' ? 'en' : 'ar';
        setCookie(localeCookie, next);
        document.documentElement.lang = next;
        document.documentElement.dir = dirOf(next);
        router.refresh();
      }}
    >
      <Languages aria-hidden className="size-5" />
      <span className="max-md:sr-only">{t('language')}</span>
    </Button>
  );
}

export function ThemeToggle() {
  const t = useTranslations('common.theme');
  const [theme, setTheme] = useState(() =>
    typeof document === 'undefined' ? 'light' : (document.documentElement.dataset.theme ?? 'system'),
  );
  return (
    <Select
      aria-label={t('label')}
      className="w-36 max-md:w-24 max-md:px-2"
      bare
      value={theme}
      onChange={(next) => {
        const v = next || 'light';
        setTheme(v);
        setCookie(themeCookie, v);
        if (v === 'system') delete document.documentElement.dataset.theme;
        else document.documentElement.dataset.theme = v;
      }}
      options={[
        { value: 'light', label: t('light') },
        { value: 'dark', label: t('dark') },
        { value: 'system', label: t('system') },
      ]}
    />
  );
}
