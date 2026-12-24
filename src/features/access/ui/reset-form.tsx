'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { Loader } from '@/shared/brand/loader';
import { Button } from '@/shared/ui/button';
import { TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { useZodForm } from '@/shared/ui/form';
import { useReset } from '../api';
import { useFragmentToken } from '../fragment';
import { AuthCard, Unusable } from './auth-panels';
import { newPassword } from './password-fields';

export function ResetForm() {
  const t = useTranslations('auth.reset');
  const recovery = useFragmentToken('recovery');
  const reset = useReset();
  const [done, setDone] = useState(false);
  const form = useZodForm(newPassword, { password: '', confirm: '' });

  if (recovery === undefined) return <Loader label={t('title')} />;
  if (
    recovery === null ||
    (reset.error instanceof ApiProblem && reset.error.status !== 400 && reset.error.status < 500)
  )
    return <Unusable />;
  if (done)
    return (
      <AuthCard title={t('doneTitle')} intro={t('doneHelp')}>
        <Button asChild variant="primary">
          <Link href="/sign-in">{t('signIn')}</Link>
        </Button>
      </AuthCard>
    );
  return (
    <AuthCard title={t('title')}>
      <form
        noValidate
        className="grid gap-5"
        onSubmit={form.handleSubmit(({ password }) =>
          reset.mutate({ recovery, password }, { onSuccess: () => setDone(true) }),
        )}
      >
        <Field label={t('password')} required error={form.formState.errors.password}>
          <TextInput type="password" autoComplete="new-password" dir="ltr" {...form.register('password')} />
        </Field>
        <Field label={t('confirm')} required error={form.formState.errors.confirm}>
          <TextInput type="password" autoComplete="new-password" dir="ltr" {...form.register('confirm')} />
        </Field>
        <div>
          <Button type="submit" variant="primary" busy={reset.isPending}>
            {t('submit')}
          </Button>
        </div>
      </form>
    </AuthCard>
  );
}
