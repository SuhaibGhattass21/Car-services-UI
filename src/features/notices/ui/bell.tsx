'use client';

import { useQuery } from '@tanstack/react-query';
import { Bell as BellIcon, CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { Popover } from 'radix-ui';
import { useState } from 'react';
import type { Notice } from '@/shared/api/proposed';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Age } from '@/shared/ui/data';
import { Art } from '@/shared/ui/picture';
import { noticesQuery, useReadNotices } from '../api';

const look = {
  info: ['bg-progress-bg text-progress-fg', Info],
  success: ['bg-success-bg text-success-fg', CircleCheck],
  warning: ['bg-waiting-bg text-waiting-fg', TriangleAlert],
  danger: ['bg-danger-bg text-danger-fg', CircleAlert],
} as const;

function Row({ notice: n, onOpen }: { notice: Notice; onOpen: () => void }) {
  const [tone, Icon] = look[n.tone];
  const inside = (
    <>
      <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full', tone)}>
        <Icon className="size-4" />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold">{n.title}</span>
          {!n.read && <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" />}
        </span>
        <span className="text-sm text-muted">{n.detail}</span>
        <span className="text-xs text-subtle">
          <Age at={n.at} />
        </span>
      </span>
    </>
  );
  const box = 'flex w-full gap-3 rounded-md p-3 text-start transition-colors duration-(--quick)';
  return (
    <li>
      {n.href ? (
        <Link href={n.href as Route} onClick={onOpen} className={cn(box, 'hover:bg-accent-soft')}>
          {inside}
        </Link>
      ) : (
        <span className={box}>{inside}</span>
      )}
    </li>
  );
}

/** What happened since the person last looked. The number counts only what is new. */
export function Bell() {
  const t = useTranslations('shell');
  const [open, setOpen] = useState(false);
  const query = useQuery(noticesQuery());
  const read = useReadNotices();
  const items = query.data?.items ?? [];
  const unread = query.data?.unread ?? 0;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={unread ? t('noticesNew', { count: unread }) : t('notices')}
        className="relative grid size-11 place-items-center rounded-md text-ink transition-colors duration-(--quick) hover:bg-sunken"
      >
        <BellIcon aria-hidden className="size-5" />
        {unread > 0 && (
          <span
            aria-hidden
            className="pop absolute end-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-hazard px-1 text-xs leading-none font-semibold text-on-hazard tabular-nums"
          >
            {unread}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          aria-label={t('notices')}
          className="pop z-50 grid max-h-[min(32rem,80dvh)] w-96 max-w-[calc(100vw-1.5rem)] grid-rows-[auto_1fr] rounded-card border border-line bg-raised shadow-float"
        >
          <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4">
            <p className="font-semibold">{t('notices')}</p>
            {unread > 0 && (
              <Button
                size="sm"
                variant="quiet"
                busy={read.isPending}
                onClick={() => read.mutate({ ids: items.filter((n) => !n.read).map((n) => n.id) })}
              >
                {t('noticesRead')}
              </Button>
            )}
          </div>
          {items.length ? (
            <ul className="overflow-y-auto p-2" tabIndex={0} aria-label={t('notices')}>
              {items.map((n) => (
                <Row
                  key={n.id}
                  notice={n}
                  onOpen={() => {
                    if (!n.read) read.mutate({ ids: [n.id] });
                    setOpen(false);
                  }}
                />
              ))}
            </ul>
          ) : (
            <div className="grid justify-items-center gap-2 p-8 text-center text-muted">
              <Art name="empty" size={120} />
              <p>{t('noticesEmpty')}</p>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
