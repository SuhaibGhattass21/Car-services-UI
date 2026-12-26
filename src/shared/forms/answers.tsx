'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { RecordOf } from '@/shared/api/types';
import { EvidenceGrid } from '@/shared/evidence/evidence-grid';
import { Ref } from '@/shared/ui/data';
import { ToneBadge } from '@/shared/ui/status';
import { labelOf, optionsOf, type TemplateQuestion } from './questions';

type StoredAnswer = Pick<RecordOf<'answer'>, 'question' | 'status' | 'value' | 'note'>;

/**
 * Read-only. `questions` must be the revision the form was filled with (R-21): its labels and options are
 * shown, never the current ones. A question with no stored answer says so.
 */
export function Answers({ questions, answers }: { questions: TemplateQuestion[]; answers: StoredAnswer[] }) {
  const t = useTranslations('dynamic');
  const locale = useLocale() as 'ar' | 'en';
  const byQuestion = new Map(answers.map((a) => [a.question, a]));
  const show = (q: TemplateQuestion, a: StoredAnswer) => {
    if (a.status === 'unknown') return t('unknown');
    if (a.status === 'na') return t('na');
    const v = (a.value ?? {}) as Record<string, unknown>;
    if (q.kind === 'choice')
      return optionsOf(q, locale).find((o) => o.value === v.code)?.label ?? String(v.code ?? '');
    if (q.kind === 'boolean') return v.value ? t('yes') : t('no');
    if (q.kind === 'photo') {
      const ids = (v.asset_ids as string[] | undefined) ?? [];
      return (
        <div className="grid gap-2">
          {t('photos', { count: ids.length })}
          <EvidenceGrid
            items={ids.map((id) => ({ id, mediaType: 'image/jpeg', label: labelOf(q, locale) }))}
          />
        </div>
      );
    }
    if (q.kind === 'location')
      return (
        <Ref>
          {`${v.lat}, ${v.lon}`}
          {v.address ? ` · ${v.address}` : ''}
        </Ref>
      );
    return String(v.value ?? '');
  };
  return (
    <dl className="grid gap-4 md:grid-cols-2">
      {[...questions]
        .sort((a, b) => a.position - b.position)
        .map((q) => {
          const a = byQuestion.get(q.id);
          return (
            <div key={q.id} className="grid gap-1">
              <dt className="flex flex-wrap items-center gap-2 text-sm text-muted">
                {labelOf(q, locale)}
                {q.critical && <ToneBadge tone="neutral">{t('critical')}</ToneBadge>}
              </dt>
              <dd className="font-semibold">
                {a ? show(q, a) : <span className="text-muted">{t('notAnswered')}</span>}
              </dd>
              {a?.note && <dd className="text-sm text-muted">{a.note}</dd>}
            </div>
          );
        })}
    </dl>
  );
}
