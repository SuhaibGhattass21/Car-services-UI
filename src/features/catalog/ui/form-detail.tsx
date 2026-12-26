'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Controller } from 'react-hook-form';
import { z } from 'zod';
import { conditionIssue } from '@/domain/questions';
import { DynamicForm } from '@/shared/forms/dynamic-form';
import { useWord } from '@/shared/i18n/word';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Checkbox, Select, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { applyProblem, useZodForm } from '@/shared/ui/form';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Question,
  type Template,
  questionsQuery,
  templateQuery,
  useAddQuestion,
  useNewRevision,
  usePublish,
  useRetire,
} from '../api';
import { parseRules } from '../rules';
import { RuleSteps } from './rule-steps';

const kinds = ['text', 'number', 'choice', 'boolean', 'photo', 'date', 'location'] as const;
const ops = ['eq', 'ne', 'in'] as const;

const schema = z.object({
  code: z.string().trim().min(1, 'required'),
  label_en: z.string().trim().min(1, 'required'),
  label_ar: z.string().trim().min(1, 'required'),
  kind: z.enum(kinds),
  required: z.boolean(),
  critical: z.boolean(),
  options: z.string(),
  cond_question: z.string(),
  cond_op: z.enum(ops),
  cond_value: z.string(),
});

/** "true", "3" and "hood" read as a boolean, a number and a code. */
const scalar = (text: string): unknown => {
  const v = text.trim();
  if (v === 'true') return true;
  if (v === 'false') return false;
  return v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v;
};

function AddQuestion({ template, questions }: { template: Template; questions: Question[] }) {
  const t = useTranslations('catalog.forms');
  const toast = useToast();
  const add = useAddQuestion();
  const ordered = [...questions].sort((a, b) => a.position - b.position);
  const position = (ordered.at(-1)?.position ?? 0) + 1;
  const form = useZodForm(schema, {
    code: '',
    label_en: '',
    label_ar: '',
    kind: 'text' as const,
    required: false,
    critical: false,
    options: '',
    cond_question: '',
    cond_op: 'eq' as const,
    cond_value: '',
  });
  const e = form.formState.errors;
  const kind = form.watch('kind');
  return (
    <Section title={t('addQuestion')}>
      <p className="text-sm text-muted">{t('qOnly')}</p>
      <form
        noValidate
        className="grid gap-4 md:grid-cols-2"
        onSubmit={form.handleSubmit((v) => {
          const condition = v.cond_question
            ? {
                question: v.cond_question,
                op: v.cond_op,
                value:
                  v.cond_op === 'in' ? v.cond_value.split(',').map((x) => scalar(x)) : scalar(v.cond_value),
              }
            : undefined;
          // The same rule the server applies: a condition can only point to an earlier question.
          const issue = conditionIssue({ id: 'new', position, condition }, ordered);
          if (issue) return form.setError('cond_question', { message: 'invalid' }, { shouldFocus: true });
          add.mutate(
            {
              template: template.id,
              code: v.code,
              position,
              label_en: v.label_en,
              label_ar: v.label_ar,
              kind: v.kind,
              required: v.required,
              critical: v.critical,
              ...(v.kind === 'choice'
                ? {
                    options: v.options
                      .split(',')
                      .map((o) => o.trim())
                      .filter(Boolean),
                  }
                : {}),
              ...(condition ? { condition } : {}),
            },
            {
              onSuccess: () => {
                toast(t('qSaved'));
                form.reset();
              },
              onError: (p) => applyProblem(form, p),
            },
          );
        })}
      >
        <Field label={t('qCode')} required error={e.code}>
          <TextInput dir="ltr" {...form.register('code')} />
        </Field>
        <Field label={t('qKind')} required>
          <Controller
            control={form.control}
            name="kind"
            render={({ field }) => (
              <Select {...field} bare options={kinds.map((k) => ({ value: k, label: t(`qKinds.${k}`) }))} />
            )}
          />
        </Field>
        <Field label={t('qEn')} required error={e.label_en}>
          <TextInput dir="ltr" {...form.register('label_en')} />
        </Field>
        <Field label={t('qAr')} required error={e.label_ar}>
          <TextInput dir="rtl" {...form.register('label_ar')} />
        </Field>
        {kind === 'choice' && (
          <div className="md:col-span-2">
            <Field label={t('qOptions')}>
              <TextInput dir="ltr" {...form.register('options')} />
            </Field>
          </div>
        )}
        <Field label={t('qRequired')}>
          <Controller
            control={form.control}
            name="required"
            render={({ field }) => (
              <Checkbox label={t('qRequired')} checked={field.value} onChange={field.onChange} />
            )}
          />
        </Field>
        <Field label={t('qCritical')}>
          <Controller
            control={form.control}
            name="critical"
            render={({ field }) => (
              <Checkbox label={t('qCritical')} checked={field.value} onChange={field.onChange} />
            )}
          />
        </Field>
        <div className="grid gap-3 md:col-span-2 md:grid-cols-3">
          <Field label={t('qCond')} error={e.cond_question ? { message: 'invalid' } : undefined}>
            <Controller
              control={form.control}
              name="cond_question"
              render={({ field }) => (
                <Select
                  {...field}
                  placeholder={t('qCondNone')}
                  options={ordered.map((q) => ({ value: q.id, label: `${q.position}. ${q.code}` }))}
                />
              )}
            />
          </Field>
          <Field label={t('qOp')}>
            <Controller
              control={form.control}
              name="cond_op"
              render={({ field }) => (
                <Select {...field} bare options={ops.map((o) => ({ value: o, label: t(`qOps.${o}`) }))} />
              )}
            />
          </Field>
          <Field label={t('qValue')}>
            <TextInput dir="ltr" {...form.register('cond_value')} />
          </Field>
        </div>
        <div>
          <Button type="submit" variant="primary" busy={add.isPending}>
            {t('addQuestion')}
          </Button>
        </div>
      </form>
    </Section>
  );
}

function QuestionList({ questions }: { questions: Question[] }) {
  const t = useTranslations('catalog.forms');
  const locale = useLocale();
  const ordered = [...questions].sort((a, b) => a.position - b.position);
  const name = (id: string) => ordered.find((q) => q.id === id)?.code ?? id;
  if (!ordered.length) return <p className="text-muted">{t('noQuestions')}</p>;
  return (
    <ol aria-label={t('questions')} className="grid gap-2">
      {ordered.map((q) => {
        const c = q.condition as { question?: string; op?: string; value?: unknown } | undefined;
        return (
          <li key={q.id} className="grid gap-1 rounded-md border border-line bg-surface p-3">
            <span className="flex flex-wrap items-center gap-2 font-semibold">
              {`${q.position}.`} {locale === 'ar' ? q.label_ar : q.label_en}
              <span className="text-sm font-normal text-muted" dir="ltr">
                {q.code} · {t(`qKinds.${q.kind}`)}
              </span>
              {q.required && <ToneBadge tone="neutral">{t('required')}</ToneBadge>}
              {q.critical && <ToneBadge tone="danger">{t('critical')}</ToneBadge>}
            </span>
            {c?.question && (
              <span className="text-sm text-muted">
                {t('whenShown', {
                  question: name(c.question),
                  op: t(`qOps.${(c.op ?? 'eq') as 'eq'}`),
                  value: String(c.value),
                })}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Preview({ questions }: { questions: Question[] }) {
  const t = useTranslations('catalog.forms');
  const [sent, setSent] = useState<unknown>(null);
  return (
    <Section title={t('preview')}>
      <p className="text-sm text-muted">{t('previewHelp')}</p>
      {questions.length ? (
        <>
          <DynamicForm questions={questions} submit={t('previewSend')} onSubmit={setSent} purpose="preview" />
          {sent !== null && (
            <div className="grid gap-1">
              <h3 className="font-semibold">{t('previewSent')}</h3>
              <pre dir="ltr" className="overflow-auto rounded-md bg-sunken p-3 text-sm">
                {JSON.stringify(sent, null, 2)}
              </pre>
            </div>
          )}
        </>
      ) : (
        <p className="text-muted">{t('noPreview')}</p>
      )}
    </Section>
  );
}

export function FormDetail({ id }: { id: string }) {
  const word = useWord();
  const t = useTranslations('catalog.forms');
  const toast = useToast();
  const template = useQuery(templateQuery(id));
  const questions = useQuery(questionsQuery(id));
  const [dialog, setDialog] = useState<'publish' | 'retire' | 'revision' | null>(null);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (!fresh) return;
    const timer = setTimeout(() => setFresh(false), 2_500);
    return () => clearTimeout(timer);
  }, [fresh]);
  return (
    <QueryView query={template} empty={t('empty')}>
      {(tpl) => {
        const list = questions.data?.items ?? [];
        const draft = tpl.state === 'draft';
        const rules = parseRules(JSON.stringify(tpl.rules ?? {}));
        return (
          <div className="grid gap-6">
            <RecordHeader
              reference={word(tpl.code)}
              status={
                <>
                  <StatusBadge entity="template" state={tpl.state} />
                  <span
                    className={cn(
                      'rounded-sm px-2 py-0.5 font-semibold transition-colors duration-700',
                      fresh ? 'bg-accent-soft' : 'bg-transparent',
                    )}
                  >
                    {t('revision')} <span className="ltr-data">{tpl.revision}</span>
                  </span>
                </>
              }
              at={tpl.updated_at}
              primary={
                draft ? (
                  <Button variant="primary" onClick={() => setDialog('publish')}>
                    {t('publish')}
                  </Button>
                ) : tpl.state === 'published' ? (
                  <Button variant="primary" onClick={() => setDialog('revision')}>
                    {t('newRevision')}
                  </Button>
                ) : undefined
              }
              actions={
                tpl.state !== 'retired'
                  ? [{ id: 'retire', label: t('retire'), onSelect: () => setDialog('retire'), danger: true }]
                  : []
              }
            />
            {!draft && <p className="text-sm text-muted">{t('frozen')}</p>}
            <Section title={t('kind')}>
              <Facts
                items={[
                  { label: t('kind'), value: t(`kinds.${tpl.kind}`) },
                  { label: t('code'), value: <span dir="ltr">{tpl.code}</span> },
                ]}
              />
            </Section>
            <Section title={t('questions')}>
              <QueryView query={questions} empty={t('noQuestions')}>
                {(page) => <QuestionList questions={page.items} />}
              </QueryView>
            </Section>
            {draft && <AddQuestion template={tpl} questions={list} />}
            {tpl.kind === 'workflow' && (
              <Section title={t('rules')}>
                <RuleSteps steps={rules.ok ? rules.steps : []} />
              </Section>
            )}
            <Preview questions={list} />

            {dialog === 'publish' && (
              <Publish
                tpl={tpl}
                onClose={() => setDialog(null)}
                onDone={() => {
                  toast(t('published'));
                  setFresh(true);
                }}
              />
            )}
            {dialog === 'retire' && <Retire tpl={tpl} onClose={() => setDialog(null)} />}
            {dialog === 'revision' && <Revision tpl={tpl} questions={list} onClose={() => setDialog(null)} />}
          </div>
        );
      }}
    </QueryView>
  );
}

function Publish({ tpl, onClose, onDone }: { tpl: Template; onClose: () => void; onDone: () => void }) {
  const t = useTranslations('catalog.forms');
  const publish = usePublish(tpl);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('publishTitle')}
      facts={[
        { label: t('code'), value: tpl.code },
        { label: t('revision'), value: tpl.revision },
      ]}
      confirm={t('publish')}
      command={publish}
      input={() => undefined}
      onDone={onDone}
    >
      <p className="text-sm text-muted">{t('publishHelp')}</p>
    </Decision>
  );
}

function Retire({ tpl, onClose }: { tpl: Template; onClose: () => void }) {
  const t = useTranslations('catalog.forms');
  const toast = useToast();
  const retire = useRetire(tpl);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('retireTitle')}
      facts={[
        { label: t('code'), value: tpl.code },
        { label: t('revision'), value: tpl.revision },
      ]}
      confirm={t('retire')}
      danger
      reason={{ label: t('reason'), required: true }}
      command={retire}
      input={(reason) => ({ reason })}
      onDone={() => toast(t('retired'))}
    />
  );
}

function Revision({
  tpl,
  questions,
  onClose,
}: {
  tpl: Template;
  questions: Question[];
  onClose: () => void;
}) {
  const t = useTranslations('catalog.forms');
  const toast = useToast();
  const make = useNewRevision(tpl, questions);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('newRevisionTitle', { n: tpl.revision + 1 })}
      facts={[
        { label: t('code'), value: tpl.code },
        { label: t('revision'), value: `${tpl.revision} → ${tpl.revision + 1}` },
      ]}
      confirm={t('newRevision')}
      command={make}
      input={() => undefined}
      onDone={() => toast(t('revisionMade'))}
    >
      <p className="text-sm text-muted">{t('newRevisionHelp')}</p>
    </Decision>
  );
}
