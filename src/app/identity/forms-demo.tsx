'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Sent } from '@/domain/questions';
import { Answers } from '@/shared/forms/answers';
import { DynamicForm } from '@/shared/forms/dynamic-form';
import type { TemplateQuestion } from '@/shared/forms/questions';

const base = {
  version: 1,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  template: 'demo',
  required: false,
  critical: false,
};

/** A small template: a conditional question, a choice, a number and a critical check. Sent nowhere. */
export function FormsDemo() {
  const t = useTranslations('identity.formsDemo');
  const [sent, setSent] = useState<Sent[] | null>(null);
  const questions: TemplateQuestion[] = [
    {
      ...base,
      id: 'smoke',
      code: 'smoke',
      position: 1,
      kind: 'boolean',
      required: true,
      label_en: t('smoke.en'),
      label_ar: t('smoke.ar'),
    },
    {
      ...base,
      id: 'where',
      code: 'where',
      position: 2,
      kind: 'choice',
      label_en: t('where.en'),
      label_ar: t('where.ar'),
      options: [
        { code: 'hood', label_en: t('hood.en'), label_ar: t('hood.ar') },
        { code: 'exhaust', label_en: t('exhaust.en'), label_ar: t('exhaust.ar') },
      ],
      condition: { question: 'smoke', op: 'eq', value: true },
    },
    {
      ...base,
      id: 'km',
      code: 'km',
      position: 3,
      kind: 'number',
      label_en: t('km.en'),
      label_ar: t('km.ar'),
    },
    {
      ...base,
      id: 'brakes',
      code: 'brakes',
      position: 4,
      kind: 'boolean',
      critical: true,
      label_en: t('brakes.en'),
      label_ar: t('brakes.ar'),
    },
  ];
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <DynamicForm questions={questions} submit={t('submit')} onSubmit={setSent} />
      <div className="grid content-start gap-3">
        <h3 className="font-semibold">{t('readBack')}</h3>
        {sent ? (
          <Answers
            questions={questions}
            answers={sent.map((s) => ({ question: s.question, status: s.status, value: s.value }))}
          />
        ) : (
          <p className="text-muted">{t('none')}</p>
        )}
      </div>
    </div>
  );
}
