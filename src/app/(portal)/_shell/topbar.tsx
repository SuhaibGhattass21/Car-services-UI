'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, LogOut, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSignOut } from '@/features/access/api';
import { QuickContact } from '@/features/customers/ui/quick-contact';
import { Bell } from '@/features/notices/ui/bell';
import { startLeaving } from '@/shared/api/unauthorized';
import { useSession } from '@/shared/session';
import { Avatar } from '@/shared/ui/picture';
import { itemFor } from '../../nav';
import { LanguageToggle, ThemeToggle } from './prefs';
import { PageSearch } from './search';
import { PhoneMenu } from './sidebar';

/** Where you are, page search, the quick contact note, notices, language, theme and your account. */
export function Topbar() {
  const t = useTranslations('nav');
  const c = useTranslations('common');
  const s = useTranslations('shell');
  const path = usePathname();
  const router = useRouter();
  const client = useQueryClient();
  const signOut = useSignOut();
  const who = useSession().profile;
  const item = itemFor(path);
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-canvas/90 px-3 backdrop-blur-sm md:px-6 print:hidden">
      <PhoneMenu />
      <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-muted max-md:hidden">
        {item ? (
          <>
            <span className="truncate">{t(`groups.${item.group}`)}</span>
            <ChevronRight aria-hidden className="size-4 shrink-0 rtl:rotate-180" />
            <span className="truncate text-ink">{t(`items.${item.id}`)}</span>
          </>
        ) : (
          c('appName')
        )}
      </p>
      <div className="ms-auto flex shrink-0 items-center gap-1 md:gap-1.5">
        <PageSearch />
        <QuickContact />
        <span className="flex items-center gap-1 max-md:hidden md:gap-1.5">
          <LanguageToggle />
          <ThemeToggle />
        </span>
        <Bell />
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            aria-label={t('account')}
            className="flex h-11 items-center gap-2 rounded-md px-1.5 transition-colors duration-(--quick) hover:bg-sunken"
          >
            {who ? (
              <Avatar name={who.name} photo={who.photo} size={34} />
            ) : (
              <UserRound aria-hidden className="size-5" />
            )}
            <ChevronDown aria-hidden className="size-4 text-muted max-md:hidden" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="pop z-50 min-w-60 rounded-md border border-line bg-raised p-1.5 shadow-float"
            >
              {who && (
                <div className="mb-1.5 flex items-center gap-3 border-b border-line px-2 pt-1 pb-3">
                  <Avatar name={who.name} photo={who.photo} size={44} />
                  <div className="grid">
                    <span className="text-xs text-muted">{s('signedInAs')}</span>
                    <span className="font-semibold">{who.name}</span>
                    <span className="text-sm text-muted">{who.title}</span>
                  </div>
                </div>
              )}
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
                onSelect={() => {
                  startLeaving(client);
                  signOut.mutate(undefined, { onSettled: () => router.replace('/sign-in') });
                }}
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
