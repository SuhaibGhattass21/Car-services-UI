'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import { useRouter, useSearchParams } from 'next/navigation';
import { type KeyboardEvent, type ReactNode, useEffect, useState } from 'react';
import { z } from 'zod';
import { forgetPerson } from '@/shared/api/unauthorized';
import { safeNext } from '@/shared/lib/redirect';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { useZodForm } from '@/shared/ui/form';
import { useSignIn } from '../api';

const schema = z.object({
  login: z.string().trim().min(1, 'required'),
  password: z.string().min(1, 'required'),
  second_factor: z.string().trim().optional(),
});

/** Assumed code when the account needs a second factor (backend-questions Q13). */
const MFA_REQUIRED = 'mfa_required';

export interface Credentials {
  login: string;
  password: string;
  second_factor?: string;
}

/** Long enough to see the form fill, short enough not to wait for. */
const SHOW = 450;

/** Login and password; then, only when the server asks, the second factor. A wrong login and a wrong password read the same. */
export function SignInForm({
  quick,
}: {
  /** The ready accounts of a demo, drawn beside the form. `use` fills the form and signs in; `busy` is the login on its way. */
  quick?: (use: (c: Credentials) => void, busy?: string) => ReactNode;
}) {
  const t = useTranslations('auth.signIn');
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const client = useQueryClient();
  useEffect(() => forgetPerson(client), [client]);
  const signIn = useSignIn();
  const [step, setStep] = useState<'credentials' | 'code'>('credentials');
  const [caps, setCaps] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [seen, setSeen] = useState(false);
  const [picked, setPicked] = useState<string>();
  const form = useZodForm(schema, { login: '', password: '', second_factor: '' });
  const errors = form.formState.errors;

  const problem = signIn.error;
  const wanted = problem?.code === MFA_REQUIRED;
  const shown = step === 'code' || wanted ? 'code' : 'credentials';
  const failed = problem && !wanted;

  const send = form.handleSubmit(
    (v) => {
      setInvalid(false);
      if (shown === 'code' && !v.second_factor) {
        form.setError('second_factor', { message: 'required' }, { shouldFocus: true });
        setInvalid(true);
        return;
      }
      signIn.mutate(
        {
          login: v.login,
          password: v.password,
          ...(v.second_factor ? { second_factor: v.second_factor } : {}),
        },
        {
          onSuccess: () => router.replace(next as Route),
          onError: (e) => e.code === MFA_REQUIRED && setStep('code'),
        },
      );
    },
    () => setInvalid(true),
  );
  /** A ready account goes to its own first screen, not to a page the last person was on. */
  const use = (c: Credentials) => {
    if (picked) return;
    setPicked(c.login);
    setStep('credentials');
    setInvalid(false);
    form.reset({ login: c.login, password: c.password, second_factor: '' });
    setTimeout(
      () => signIn.mutate(c, { onSuccess: () => router.replace('/'), onError: () => setPicked(undefined) }),
      SHOW,
    );
  };
  const keys = (e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState('CapsLock'));

  const sheet = (
    <form onSubmit={send} noValidate className="grid w-full max-w-sm content-start gap-5">
      <header className="grid gap-1">
        <h1 className="text-2xl font-bold">{shown === 'code' ? t('mfaTitle') : t('title')}</h1>
        <p className="text-muted">{shown === 'code' ? t('codeHint') : t('intro')}</p>
      </header>

      {(invalid || failed) && (
        <p role="alert" className="rounded-md bg-danger-bg p-3 text-sm text-danger-fg">
          {failed
            ? problem.status >= 500 || problem.status === 0
              ? t('blocked')
              : t('wrong')
            : t('checkFields')}
        </p>
      )}

      {shown === 'credentials' ? (
        <>
          <Field label={t('login')} required error={errors.login}>
            <TextInput
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              dir="ltr"
              {...form.register('login')}
            />
          </Field>
          <Field label={t('password')} required error={errors.password}>
            <span className="relative block">
              <TextInput
                type={seen ? 'text' : 'password'}
                autoComplete="current-password"
                dir="ltr"
                className="pe-12"
                onKeyUp={keys}
                onKeyDown={keys}
                {...form.register('password')}
              />
              <button
                type="button"
                aria-label={seen ? t('hide') : t('show')}
                onClick={() => setSeen(!seen)}
                className="absolute inset-y-0 end-1 my-auto grid size-9 place-items-center rounded-sm text-muted hover:bg-sunken hover:text-ink"
              >
                {seen ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
              </button>
            </span>
          </Field>
          {caps && (
            <p role="status" className="-mt-3 text-sm text-waiting-fg">
              {t('capsLock')}
            </p>
          )}
        </>
      ) : (
        <Field label={t('code')} required error={errors.second_factor}>
          <TextInput
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            dir="ltr"
            {...form.register('second_factor')}
          />
        </Field>
      )}

      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          variant="primary"
          busy={signIn.isPending || !!picked}
          className={shown === 'code' ? undefined : 'w-full'}
        >
          {shown === 'code' ? t('verify') : t('submit')}
        </Button>
        {shown === 'code' && (
          <Button
            variant="quiet"
            onClick={() => {
              setStep('credentials');
              signIn.reset();
              form.setValue('second_factor', '');
            }}
          >
            {t('back')}
          </Button>
        )}
      </div>
    </form>
  );
  if (!quick) return sheet;
  return (
    <div className="@container w-full max-w-4xl">
      <div className="grid justify-items-center gap-8 @[42rem]:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] @[42rem]:justify-items-stretch @[42rem]:gap-10">
        <div className="grid w-full max-w-sm content-center">{sheet}</div>
        {quick(use, picked)}
      </div>
    </div>
  );
}
