'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Controller } from 'react-hook-form';
import { z } from 'zod';
import { useWord } from '@/shared/i18n/word';
import { Adding } from '@/shared/ui/adding';
import { Button } from '@/shared/ui/button';
import { DecimalInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { applyProblem, useZodForm } from '@/shared/ui/form';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { StatusBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type Template, templatesQuery, useCreateTemplate } from '../api';
import { parseRules } from '../rules';
import { RuleSteps } from './rule-steps';

const kinds = ['intake', 'condition', 'diagnosis', 'qc', 'workflow'] as const;
const schema = z.object({
  kind: z.enum(kinds, { message: 'required' }),
  code: z.string().trim().min(1, 'required'),
  revision: z.string().regex(/^[1-9]\d*$/, 'required'),
  rules: z.string(),
});

function NewTemplate() {
  const t = useTranslations('catalog.forms');
  const toast = useToast();
  const router = useRouter();
  const create = useCreateTemplate();
  const form = useZodForm(schema, { kind: 'intake' as const, code: '', revision: '1', rules: '{}' });
  const parsed = parseRules(form.watch('rules') || '{}');
  return (
    <Adding label={t('create')} wide>
      {(close) => (
        <div className="grid gap-4">
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              noValidate
              className="grid content-start gap-4"
              onSubmit={form.handleSubmit((v) => {
                const rules = parseRules(v.rules || '{}');
                if (!rules.ok) return form.setError('rules', { message: 'invalid' }, { shouldFocus: true });
                create.mutate(
                  {
                    kind: v.kind,
                    code: v.code,
                    revision: Number(v.revision),
                    rules: rules.value as Record<string, unknown>,
                  },
                  {
                    onSuccess: (r) => {
                      close();
                      toast(t('created'));
                      router.push(`/settings/forms/${r.id}` as never);
                    },
                    onError: (p) => applyProblem(form, p),
                  },
                );
              })}
            >
              <Field label={t('kind')} required error={form.formState.errors.kind}>
                <Controller
                  control={form.control}
                  name="kind"
                  render={({ field }) => (
                    <Select
                      {...field}
                      bare
                      options={kinds.map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
                    />
                  )}
                />
              </Field>
              <Field label={t('code')} required error={form.formState.errors.code}>
                <TextInput dir="ltr" {...form.register('code')} />
              </Field>
              <Field label={t('revision')} required error={form.formState.errors.revision}>
                <Controller
                  control={form.control}
                  name="revision"
                  render={({ field }) => <DecimalInput {...field} />}
                />
              </Field>
              <Field
                label={t('rules')}
                hint={t('rulesHelp')}
                error={parsed.ok ? undefined : { message: 'invalid' }}
              >
                <TextArea dir="ltr" rows={6} {...form.register('rules')} />
              </Field>
              {!parsed.ok && (
                <p role="alert" className="text-sm text-danger-fg">
                  {t(`rulesErr.${parsed.error}`)}
                </p>
              )}
              <div>
                <Button type="submit" variant="primary" busy={create.isPending} disabled={!parsed.ok}>
                  {t('create')}
                </Button>
              </div>
            </form>
            <div className="grid content-start gap-2">
              <h3 className="font-semibold">{t('stepsTitle')}</h3>
              <RuleSteps steps={parsed.ok ? parsed.steps : []} />
            </div>
          </div>
        </div>
      )}
    </Adding>
  );
}

export function FormsList() {
  const word = useWord();
  const t = useTranslations('catalog.forms');
  const s = useTranslations('states.any');
  const defs = [
    {
      key: 'state',
      label: t('filterState'),
      options: (['draft', 'published', 'retired'] as const).map((v) => ({ value: v, label: s(v) })),
    },
  ];
  const state = useQueueState(defs);
  const query = useQuery(templatesQuery(state.filters.state as Template['state'] | undefined, state.key));
  const columns: Column<Template>[] = [
    { id: 'code', header: t('code'), cell: (r) => word(r.code) },
    { id: 'kind', header: t('kind'), cell: (r) => t(`kinds.${r.kind}`) },
    {
      id: 'revision',
      header: t('revision'),
      cell: (r) => <span className="ltr-data">{`r${r.revision}`}</span>,
      priority: 'low',
    },
    { id: 'state', header: t('state'), cell: (r) => <StatusBadge entity="template" state={r.state} /> },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <NewTemplate />
      </div>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(r) => `/settings/forms/${r.id}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}
