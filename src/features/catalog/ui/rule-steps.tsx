'use client';

import { useTranslations } from 'next-intl';
import type { RuleStep } from '../rules';

/** The readable list beside the JSON: each step, who owns it, and what must finish before it. */
export function RuleSteps({ steps }: { steps: RuleStep[] }) {
  const t = useTranslations('catalog.forms');
  if (!steps.length) return <p className="text-muted">{t('rulesNone')}</p>;
  return (
    <ol aria-label={t('stepsTitle')} className="grid gap-2">
      {steps.map((s, i) => (
        <li key={s.code} className="grid gap-0.5 rounded-md border border-line bg-surface p-3">
          <span className="font-semibold">
            {`${i + 1}.`} <span dir="ltr">{s.code}</span>
          </span>
          <span className="text-sm text-muted">
            {[
              s.department && t('owner', { department: s.department }),
              s.predecessors.length > 0 && t('after', { steps: s.predecessors.join(', ') }),
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </li>
      ))}
    </ol>
  );
}
