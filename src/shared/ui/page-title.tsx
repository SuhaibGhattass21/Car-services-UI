'use client';

import { CircleQuestionMark, type LucideIcon, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Popover } from 'radix-ui';
import { createContext, type ReactNode, useContext } from 'react';

/** What the shell knows about the page on screen. The words live in messages/guide, one entry for each menu item. */
export interface PageInfo {
  icon: LucideIcon;
  /** One sentence: what this page is for. Only on the page itself, not on the records under it. */
  intro?: string;
  /** Two or three steps for a person who opens it for the first time. */
  steps?: string[];
}
export const PageInfoContext = createContext<PageInfo | null>(null);

function Help({ steps, title }: { steps: string[]; title: string }) {
  const t = useTranslations('page');
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={t('help')}
        className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors duration-(--quick) hover:bg-accent-soft hover:text-link"
      >
        <CircleQuestionMark aria-hidden className="size-5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={16}
          aria-label={t('helpFor', { page: title })}
          className="pop z-50 grid w-80 max-w-[calc(100vw-2rem)] gap-4 rounded-card border border-line bg-raised p-5 shadow-float"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">{t('helpTitle')}</p>
            <Popover.Close
              aria-label={t('close')}
              className="grid size-8 place-items-center rounded-md text-muted hover:bg-sunken"
            >
              <X aria-hidden className="size-4" />
            </Popover.Close>
          </div>
          <ol className="grid gap-3">
            {steps.map((s, i) => (
              <li key={s} className="flex gap-3 text-sm">
                <span
                  aria-hidden
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-link"
                >
                  {i + 1}
                </span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** The title of a page: its icon, its name, one sentence that says what it is for, and help for a first visit. */
export function PageTitle({ children }: { children: ReactNode }) {
  const info = useContext(PageInfoContext);
  const title = <h1 className="text-2xl font-bold md:text-3xl">{children}</h1>;
  if (!info) return title;
  const Icon = info.icon;
  return (
    <div className="flex min-w-0 items-start gap-4">
      <span
        aria-hidden
        className="grid size-12 shrink-0 place-items-center rounded-card bg-accent-soft text-brand shadow-card max-md:hidden"
      >
        <Icon className="size-6" />
      </span>
      <div className="grid min-w-0 gap-1">
        <div className="flex items-center gap-1">
          {title}
          {!!info.steps?.length && (
            <Help steps={info.steps} title={typeof children === 'string' ? children : ''} />
          )}
        </div>
        {info.intro && <p className="max-w-prose text-muted">{info.intro}</p>}
      </div>
    </div>
  );
}
