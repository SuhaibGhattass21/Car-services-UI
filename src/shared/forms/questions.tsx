import type { RecordOf } from '@/shared/api/types';
import type { Locale } from '@/shared/i18n/config';

/** A question as `GET /templates/{id}/fields` gives it: the record without its bookkeeping. */
export type TemplateQuestion = Omit<
  RecordOf<'question'>,
  'version' | 'created_at' | 'updated_at' | 'template' | 'condition'
> & {
  /** Read by `conditionHolds`, which accepts anything and shows the question when it cannot read it. */
  condition?: unknown;
};

export const labelOf = (q: Pick<TemplateQuestion, 'label_en' | 'label_ar'>, locale: Locale) =>
  (locale === 'ar' ? q.label_ar : q.label_en) || q.label_en || q.label_ar;

/**
 * `question.options` is a list of strings in the contract. They are shown as they are in both languages: the
 * contract has no label per language for an option (backend-questions Q85).
 */
export function optionsOf(question: Pick<TemplateQuestion, 'options'>) {
  return (question.options ?? []).map((o) => ({ value: o, label: o }));
}
