'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Locale } from '@/shared/i18n/config';
import { api, unwrap } from '@/shared/api/client';
import { formatDateTime } from '@/shared/lib/time';
import { useSession } from '@/shared/session';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { Answers } from './answers';

/** The questions of one form revision. */
export const sheetQuery = (template: string) =>
  queryOptions({
    queryKey: ['sheets', template] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/templates/{id}/fields', { params: { path: { id: template } }, signal })),
    retry: false,
  });

/** A saved form with the questions of the revision it was filled with, never the current ones (R-21). */
export const filledFormQuery = (submission: string) =>
  queryOptions({
    queryKey: ['submissions', submission] as const,
    queryFn: async ({ signal }) => {
      const form = await unwrap(
        api.GET('/submissions/{id}', { params: { path: { id: submission } }, signal }),
      );
      const [fields, answers] = await Promise.all([
        unwrap(api.GET('/templates/{id}/fields', { params: { path: { id: form.template } }, signal })),
        unwrap(api.GET('/answers', { params: { query: { submission, limit: 200 } }, signal })),
      ]);
      return { form, fields: fields.items, answers: answers.items };
    },
    retry: false,
  });

/** Who the contract lets read a saved form. */
export const mayReadForms = (roles: readonly string[]) =>
  roles.some((r) => ['CS', 'Technical', 'Ops', 'QC', 'SA'].includes(r));

/** The answers someone gave in a diagnosis or a quality check. Nothing at all for a person who may not read them. */
export function FilledForm({ submission, title }: { submission: string; title?: string }) {
  const t = useTranslations('dynamic');
  const locale = useLocale() as Locale;
  const may = mayReadForms(useSession().roles);
  const query = useQuery({ ...filledFormQuery(submission), enabled: may });
  if (!may) return null;
  return (
    <Section title={title ?? t('title')}>
      <QueryView query={query} empty={t('none')}>
        {(f) => (
          <>
            <p className="text-sm text-muted">
              {t('filled', { date: formatDateTime(f.form.captured, locale) })}
            </p>
            <Answers questions={f.fields} answers={f.answers} />
          </>
        )}
      </QueryView>
    </Section>
  );
}
