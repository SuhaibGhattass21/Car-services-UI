'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Check, Languages, Monitor, Moon, Sun } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { dirOf, localeCookie, themeCookie } from '@/shared/i18n/config';
import { cn } from '@/shared/lib/cn';
import { setCookie } from '@/shared/lib/cookie';
import { Button } from '@/shared/ui/button';

/** Both choices apply to the page at once and are remembered in cookies the server reads on the next load. */
export function LanguageToggle({ onNight = false }: { onNight?: boolean }) {
  const t = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();
  const client = useQueryClient();
  return (
    <Button
      variant="quiet"
      className={
        onNight ? 'px-3 text-nav-ink hover:bg-nav-ink/10 active:bg-nav-ink/10' : 'px-3 max-lg:px-2.5'
      }
      lang={locale === 'ar' ? 'en' : 'ar'}
      onClick={() => {
        const next = locale === 'ar' ? 'en' : 'ar';
        setCookie(localeCookie, next);
        document.documentElement.lang = next;
        document.documentElement.dir = dirOf(next);
        router.refresh();
        // Names and titles come from the server in the reader's language, so they are asked for again.
        void client.invalidateQueries();
      }}
    >
      <Languages aria-hidden className="size-5" />
      <span className="max-lg:sr-only">{t('language')}</span>
    </Button>
  );
}

const themes = { light: Sun, dark: Moon, system: Monitor } as const;
type Theme = keyof typeof themes;

export function ThemeToggle({ onNight = false }: { onNight?: boolean }) {
  const t = useTranslations('common.theme');
  const [theme, setTheme] = useState<Theme>(() =>
    typeof document === 'undefined'
      ? 'light'
      : ((document.documentElement.dataset.theme as Theme | undefined) ?? 'system'),
  );
  const Now = themes[theme];
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={`${t('label')}: ${t(theme)}`}
        className={cn(
          'grid size-11 place-items-center rounded-md transition-colors duration-(--quick)',
          onNight ? 'text-nav-ink hover:bg-nav-ink/10' : 'text-ink hover:bg-sunken',
        )}
      >
        <Now key={theme} aria-hidden className="pop size-5" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="pop z-50 min-w-40 rounded-md border border-line bg-raised p-1.5 shadow-float"
        >
          <DropdownMenu.RadioGroup
            value={theme}
            onValueChange={(v) => {
              setTheme(v as Theme);
              setCookie(themeCookie, v);
              if (v === 'system') delete document.documentElement.dataset.theme;
              else document.documentElement.dataset.theme = v;
            }}
          >
            {(Object.keys(themes) as Theme[]).map((v) => {
              const Icon = themes[v];
              return (
                <DropdownMenu.RadioItem
                  key={v}
                  value={v}
                  className="flex h-10 cursor-pointer items-center gap-2 rounded-sm px-3 text-sm font-semibold outline-none data-highlighted:bg-accent-soft"
                >
                  <Icon aria-hidden className="size-4" />
                  {t(v)}
                  <DropdownMenu.ItemIndicator className="ms-auto">
                    <Check aria-hidden className="size-4 text-brand" />
                  </DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              );
            })}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
