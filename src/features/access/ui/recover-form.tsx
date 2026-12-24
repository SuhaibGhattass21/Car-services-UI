'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { z } from 'zod';
import { ApiProblem } from '@/shared/api/problem';
import { useProblemText } from '@/shared/i18n/problem';
import { Button } from '@/shared/ui/button';
import { TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { useZodForm } from '@/shared/ui/form';
import { useRecover } from '../api';
import { AuthCard } from './auth-panels';

/** The same answer for a login that exists and one that does not. Only "slow down" and "try later" are told apart. */
export function RecoverForm() {
  const t = useTranslations('auth.recover');
  const text = useProblemText();
  const recover = useRecover();
  const [sent, setSent] = useState(false);
  const form = useZodForm(z.object({ login: z.string().trim().min(1, 'required') }), { login: '' });
  const problem = recover.error;
  const told = problem instanceof ApiProblem && (problem.status === 429 || problem.status >= 500);

  if (sent)
    return (
      <AuthCard title={t('sentTitle')} intro={t('sentHelp')}>
        <Button asChild>
          <Link href="/sign-in">{t('back')}</Link>
        </Button>
      </AuthCard>
    );
  return (
    <AuthCard title={t('title')} intro={t('intro')}>
      <form
        noValidate
        className="grid gap-5"
        onSubmit={form.handleSubmit(({ login }) =>
          recover.mutate(
            { login },
            // Unknown account, known account, anything else the server refuses: the person is told the same.
            {
              onSuccess: () => setSent(true),
              onError: (e) => !(e.status === 429 || e.status >= 500) && setSent(true),
            },
          ),
        )}
      >
        <Field label={t('login')} required error={form.formState.errors.login}>
          <TextInput autoComplete="username" autoCapitalize="none" dir="ltr" {...form.register('login')} />
        </Field>
        {told && (
          <p role="alert" className="text-sm text-danger-fg">
            {text(problem)}
          </p>
        )}
        <div>
          <Button type="submit" variant="primary" busy={recover.isPending}>
            {t('submit')}
          </Button>
        </div>
      </form>
    </AuthCard>
  );
}
