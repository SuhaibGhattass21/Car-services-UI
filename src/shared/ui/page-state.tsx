'use client';

import { Lock, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { CarLine } from '@/shared/brand/loader';
import { ApiProblem } from '@/shared/api/problem';
import { useProblemText } from '@/shared/i18n/problem';
import { Button } from './button';
import { Ref } from './data';

function Shell({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 rounded-card border border-line bg-surface px-6 py-12 text-center">
      {icon}
      <p className="text-lg font-semibold">{title}</p>
      {children}
    </div>
  );
}

/** Nothing here yet. Says what to do next; `action` is the one useful button. */
export function Empty({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <Shell icon={<CarLine still className="w-20 text-line-strong" />} title={children}>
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
export function Denied() {
  const t = useTranslations('page');
  return (
    <Shell icon={<Lock aria-hidden className="size-8 text-muted" />} title={t('denied')}>
      <p className="text-muted">{t('deniedHelp')}</p>
    </Shell>
  );
}

/** A setting nobody has decided yet. Names the decision; shows no default. */
export function NotConfigured({ decision }: { decision: string }) {
  const t = useTranslations('page');
  return (
    <Shell icon={<CarLine still className="w-20 text-line-strong" />} title={t('notConfigured')}>
      <p className="text-muted">{t.rich('notConfiguredHelp', { id: () => <Ref>{decision}</Ref> })}</p>
    </Shell>
  );
}
