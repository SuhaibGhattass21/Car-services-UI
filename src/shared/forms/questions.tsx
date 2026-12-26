import type { RecordOf } from '@/shared/api/types';
import type { Locale } from '@/shared/i18n/config';

/** A question as `GET /templates/{id}/fields` gives it: the record without its bookkeeping. */
export type TemplateQuestion = Omit<
  RecordOf<'question'>,
  'version' | 'created_at' | 'updated_at' | 'template'
>;

export const labelOf = (q: Pick<TemplateQuestion, 'label_en' | 'label_ar'>, locale: Locale) =>
  (locale === 'ar' ? q.label_ar : q.label_en) || q.label_en || q.label_ar;

/**
 * `question.options` is untyped JSON in the contract (backend-questions Q8). Read a list of strings, or of
 * `{ code, label_en, label_ar }`, and ignore anything else.
 */
export function optionsOf(question: Pick<TemplateQuestion, 'options'>, locale: Locale) {
  if (!Array.isArray(question.options)) return [];
  return question.options.flatMap((o: unknown) => {
    if (typeof o === 'string') return [{ value: o, label: o }];
    const x = o as { code?: unknown; label_en?: string; label_ar?: string } | null;
    if (!x || typeof x.code !== 'string') return [];
    return [
      {
        value: x.code,
        label: labelOf({ label_en: x.label_en ?? x.code, label_ar: x.label_ar ?? '' }, locale),
      },
    ];
  });
}
