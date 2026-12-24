'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSignOut } from '@/features/access/api';
import { Button } from '@/shared/ui/button';
import { itemFor } from '../../nav';
import { LanguageToggle, ThemeToggle } from './prefs';

/** The page title, language, theme and the account menu. */
export function Topbar() {
  const t = useTranslations('nav');
  const c = useTranslations('common');
  const path = usePathname();
  const router = useRouter();
  const client = useQueryClient();
  const signOut = useSignOut();
  const item = itemFor(path);
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-canvas px-3 md:px-6 print:hidden">
      <p className="min-w-0 truncate text-lg font-semibold">{item ? t(`items.${item.id}`) : c('appName')}</p>
      <div className="flex shrink-0 items-center gap-1 md:gap-2">
        <LanguageToggle />
        <ThemeToggle />
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button aria-label={t('account')} className="max-md:px-2">
              <UserRound aria-hidden className="size-5" />
              <ChevronDown aria-hidden className="size-4" />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              className="z-50 min-w-48 rounded-md border border-line bg-raised p-1 shadow-float"
            >
              <DropdownMenu.Item asChild>
                <Link
                  href="/account"
                  className="flex h-10 items-center gap-2 rounded-sm px-3 text-sm font-semibold outline-none data-highlighted:bg-accent-soft"
                >
                  <UserRound aria-hidden className="size-4" />
                  {t('account')}
                </Link>
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className="flex h-10 cursor-pointer items-center gap-2 rounded-sm px-3 text-sm font-semibold outline-none data-highlighted:bg-accent-soft"
                onSelect={() =>
                  signOut.mutate(undefined, {
                    onSettled: () => {
                      client.clear();
                      router.replace('/sign-in');
                    },
                  })
                }
              >
                <LogOut aria-hidden className="size-4" />
                {t('signOut')}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
