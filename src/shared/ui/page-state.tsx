'use client';

import { TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { type ReactNode, createContext, useContext } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { useProblemText } from '@/shared/i18n/problem';
import { Button } from './button';
import { Ref } from './data';
import { Art } from './picture';

/** `page`: this message is the whole page, so its title is the page's heading. */
function Shell({
  icon,
  title,
  page,
  children,
}: {
  icon: ReactNode;
  title: string;
  page?: boolean;
  children?: ReactNode;
}) {
  const Title = page ? 'h1' : 'p';
  return (
    <div className="fade grid justify-items-center gap-3 rounded-card border border-line bg-surface px-6 py-10 text-center">
      {icon}
      <Title className="text-lg font-semibold">{title}</Title>
      {children}
    </div>
  );
}

/** True inside a `Section`: a list that is empty there is one quiet line, not the message of the page. */
export const InSection = createContext(false);

/**
 * Nothing here yet. Says what to do next; `action` is the one useful button. `small` is one quiet line, for a section
 * that has other sections beside it: one big empty picture on a page is a message, three are noise.
 */
export function Empty({
  children,
  action,
  small,
}: {
  children: string;
  action?: ReactNode;
  small?: boolean;
}) {
  const inside = useContext(InSection);
  if (small ?? inside)
    return (
      <div className="fade flex items-center gap-3 rounded-card border border-dashed border-line-strong px-4 py-3 text-muted">
        <Art name="empty" size={44} />
        <p>{children}</p>
        {action}
      </div>
    );
  return (
    <Shell icon={<Art name="empty" size={168} />} title={children}>
      {action}
    </Shell>
  );
}

/** The failure in words, the reference support can search for, and a retry. */
export function Failed({ problem, onRetry }: { problem: unknown; onRetry?: () => void }) {
  const t = useTranslations('page');
  const text = useProblemText();
  const ref = problem instanceof ApiProblem ? problem.correlation : undefined;
  return (
    <div role="alert">
      <Shell icon={<TriangleAlert aria-hidden className="size-8 text-danger-fg" />} title={t('failed')}>
        <p className="max-w-prose text-muted">{text(problem)}</p>
        {ref && (
          <p className="text-sm text-muted">
            {t('reference')}: <Ref>{ref}</Ref>
          </p>
        )}
        {onRetry && <Button onClick={onRetry}>{t('retry')}</Button>}
      </Shell>
    </div>
  );
}

/** 403 and 404 read the same: the portal never says whether a record exists. */
export function Denied({ page }: { page?: boolean }) {
  const t = useTranslations('page');
  return (
    <Shell icon={<Art name="lock" size={120} />} title={t('denied')} page={page}>
      <p className="text-muted">{t('deniedHelp')}</p>
    </Shell>
  );
}

/** An address with no page behind it. */
export function Missing() {
  const t = useTranslations('page');
  return (
    <Shell icon={<Art name="pin" size={140} />} title={t('missing')} page>
      <p className="max-w-prose text-muted">{t('missingHelp')}</p>
      <Button asChild variant="primary">
        <Link href="/">{t('homeLink')}</Link>
      </Button>
    </Shell>
  );
}

/** A page that broke while it was drawn. `digest` is the only thing support needs. */
export function Broken({ digest, onRetry }: { digest?: string; onRetry: () => void }) {
  const t = useTranslations('page');
  return (
    <div role="alert">
      <Shell icon={<Art name="wrench" size={140} />} title={t('broke')} page>
        <p className="max-w-prose text-muted">{t('brokeHelp')}</p>
        {digest && (
          <p className="text-sm text-muted">
            {t('reference')}: <Ref>{digest}</Ref>
          </p>
        )}
        <Button variant="primary" onClick={onRetry}>
          {t('retry')}
        </Button>
      </Shell>
    </div>
  );
}

/** The server did not say who is signed in: it is down, or no server is connected. Never blames the person's role. */
export function Offline({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations('page');
  return (
    <div role="alert">
      <Shell icon={<Art name="wrench" size={140} />} title={t('offline')} page>
        <p className="max-w-prose text-muted">{t('offlineHelp')}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={onRetry}>
            {t('retry')}
          </Button>
          <Button asChild>
            <Link href="/sign-in">{t('signIn')}</Link>
          </Button>
        </div>
      </Shell>
    </div>
  );
}

/** A setting nobody has decided yet. Names the decision; shows no default. */
export function NotConfigured({ decision }: { decision: string }) {
  const t = useTranslations('page');
  return (
    <Shell icon={<Art name="clipboard" size={120} />} title={t('notConfigured')}>
      <p className="text-muted">{t.rich('notConfiguredHelp', { id: () => <Ref>{decision}</Ref> })}</p>
    </Shell>
  );
}
