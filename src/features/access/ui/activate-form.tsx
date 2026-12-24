'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { useProblemText } from '@/shared/i18n/problem';
import { Loader } from '@/shared/brand/loader';
import { Button } from '@/shared/ui/button';
import { TextInput } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Field } from '@/shared/ui/field';
import { useZodForm } from '@/shared/ui/form';
import { z } from 'zod';
import { useActivate, useActivationFactor } from '../api';
import { useFragmentToken } from '../fragment';
import { AuthCard, Unusable } from './auth-panels';
import { newPassword } from './password-fields';

/** `enrollment` is a setup key or an otpauth:// address. An address opens an authenticator app on a phone. */
const otpauth = (key: string) => (key.startsWith('otpauth://') ? key : null);
const secretOf = (key: string) => {
  try {
    return new URL(key).searchParams.get('secret') ?? key;
  } catch {
    return key;
  }
};

export function ActivateForm() {
  const t = useTranslations('auth.activate');
  const problemText = useProblemText();
  const invitation = useFragmentToken('invitation');
  const activate = useActivate();
  const factor = useActivationFactor();
  const [enrollment, setEnrollment] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const passwords = useZodForm(newPassword, { password: '', confirm: '' });
  const codeForm = useZodForm(z.object({ code: z.string().trim().min(1, 'required') }), { code: '' });

  if (invitation === undefined) return <Loader label={t('title')} />;
  if (
    invitation === null ||
    (activate.error instanceof ApiProblem && activate.error.status !== 400 && activate.error.status < 500)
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

  if (enrollment)
    return (
      <AuthCard title={t('keyTitle')} intro={t('keyHelp')}>
        <div className="grid gap-2 rounded-md border border-line bg-surface p-4">
          <span className="text-sm text-muted">{t('keyLabel')}</span>
          <Ref className="font-mono text-lg font-semibold break-all">{secretOf(enrollment)}</Ref>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() =>
                void navigator.clipboard?.writeText(secretOf(enrollment)).then(() => setCopied(true))
              }
            >
              {copied ? t('copied') : t('copy')}
            </Button>
            {otpauth(enrollment) && (
              <Button size="sm" asChild>
                <a href={otpauth(enrollment)!}>{t('openApp')}</a>
              </Button>
            )}
          </div>
        </div>
        <form
          noValidate
          className="grid gap-5"
          onSubmit={codeForm.handleSubmit(({ code }) =>
            factor.mutate({ enrollment, code }, { onSuccess: () => setDone(true) }),
          )}
        >
          <Field label={t('code')} required error={codeForm.formState.errors.code}>
            <TextInput
              inputMode="numeric"
              autoComplete="one-time-code"
              dir="ltr"
              {...codeForm.register('code')}
            />
          </Field>
          {factor.error && (
            <p role="alert" className="text-sm text-danger-fg">
              {problemText(factor.error)}
            </p>
          )}
          <div>
            <Button type="submit" variant="primary" busy={factor.isPending}>
              {t('verify')}
            </Button>
          </div>
        </form>
      </AuthCard>
    );

  return (
    <AuthCard title={t('title')} intro={t('intro')}>
      <form
        noValidate
        className="grid gap-5"
        onSubmit={passwords.handleSubmit(({ password }) =>
          activate.mutate(
            { invitation, password },
            { onSuccess: (r) => (r.enrollment ? setEnrollment(r.enrollment) : setDone(true)) },
          ),
        )}
      >
        <Field label={t('password')} required error={passwords.formState.errors.password}>
          <TextInput
            type="password"
            autoComplete="new-password"
            dir="ltr"
            {...passwords.register('password')}
          />
        </Field>
        <Field label={t('confirm')} required error={passwords.formState.errors.confirm}>
          <TextInput
            type="password"
            autoComplete="new-password"
            dir="ltr"
            {...passwords.register('confirm')}
          />
        </Field>
        <div>
          <Button type="submit" variant="primary" busy={activate.isPending}>
            {t('submit')}
          </Button>
        </div>
      </form>
    </AuthCard>
  );
}
