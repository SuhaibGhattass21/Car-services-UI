'use client';

import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { useProblemText } from '@/shared/i18n/problem';
import { useWord } from '@/shared/i18n/word';
import { Button } from './button';
import { Dialog } from './dialog';
import { Field } from './field';
import { Checkbox, TextArea } from './controls';

export interface Fact {
  label: string;
  value: ReactNode;
}
export interface Change {
  label: string;
  before: ReactNode;
  now: ReactNode;
}

type Command<V> = Pick<UseMutationResult<unknown, ApiProblem, V>, 'mutate' | 'isPending' | 'error' | 'reset'>;

interface Props<V> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Amount, scope, vehicle, version: whichever apply (R-04). Read from the record, never calculated. */
  facts: Fact[];
  /** The verb the toast will repeat. */
  confirm: string;
  danger?: boolean;
  /** Present when the person must give a reason. Their text survives every failed answer. */
  reason?: { label: string; required?: boolean };
  /** The command from `useCommand`, and how its input is made from the reason. */
  command: Command<V>;
  input: (reason: string) => V;
  /** After a 412: what differs between the draft's version and the refetched record. */
  changes?: Change[];
  /** Called after the command succeeds. The dialog closes itself. */
  onDone?: () => void;
  /** Extra fields (a person to pick, a step to choose) shown under the facts. */
  children?: ReactNode;
  /** False while the extra fields are incomplete. */
  ready?: boolean;
  /** How one blocker of a 422 is worded, when the code alone would not say it (for example the other booking in a clash). */
  blocker?: (b: { code: string; department?: string }) => ReactNode;
}

/** "field" or "code:department" (assumed; see docs/handoff/backend-questions.md Q3). */
const blockers = (problem: ApiProblem) =>
  problem.fields.map((entry) => {
    const at = entry.indexOf(':');
    return at < 0
      ? { code: entry, department: undefined }
      : { code: entry.slice(0, at), department: entry.slice(at + 1) };
  });

/**
 * The one dialog for a consequential action. It states what will happen, takes the reason, sends once, and
 * answers a 412 (keep the draft, show what changed, ask for a fresh review), a 422 (every blocker with its
 * department) and a 409 (explain; the command already refreshed) in one way everywhere.
 */
export function Decision<V>({
  open,
  onOpenChange,
  title,
  facts,
  confirm,
  danger,
  reason,
  command,
  input,
  changes,
  onDone,
  children,
  ready = true,
  blocker,
}: Props<V>) {
  const t = useTranslations('decision');
  const word = useWord();
  const problemText = useProblemText();
  const p = useTranslations('problems') as unknown as { (k: string): string; has(k: string): boolean };
  const conditionText = (code: string) => (p.has(`code.${code}`) ? p(`code.${code}`) : word(code));
  const [text, setText] = useState('');
  // A new answer asks for a new review: the tick belongs to the error it was given for.
  const [reviewedFor, setReviewedFor] = useState<unknown>(null);
  const error = command.error;
  const stale = error?.isStale ?? false;

  const reviewed = !!error && reviewedFor === error;

  const missing = !!reason?.required && !text.trim();
  const locked = stale && !reviewed;
  const send = () => {
    command.mutate(input(text.trim()), {
      onSuccess: () => {
        onOpenChange(false);
        onDone?.();
      },
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) command.reset();
        onOpenChange(next);
      }}
      title={title}
      footer={
        <>
          <Button variant="quiet" onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            busy={command.isPending}
            disabled={missing || locked || !ready}
            onClick={send}
          >
            {confirm}
          </Button>
        </>
      }
    >
      {facts.length > 0 && (
        <dl className="grid gap-2 rounded-md bg-sunken p-4">
          {facts.map((f) => (
            <div key={f.label} className="flex flex-wrap items-center justify-between gap-x-4">
              {/* 'v' is the version of the record that this answer is about. */}
              <dt className="text-muted">{f.label === 'v' ? t('version') : f.label}</dt>
              <dd className="min-w-0 font-semibold">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {children}

      {reason && (
        <Field label={reason.label} required={reason.required}>
          <TextArea value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      )}

      {stale && (
        <section
          role="alert"
          className="grid gap-3 rounded-md border border-line bg-waiting-bg p-4 text-waiting-fg"
        >
          <p className="font-semibold">{t('stale')}</p>
          <p>{t('staleHelp')}</p>
          {changes && changes.length > 0 && (
            <table className="w-full text-start text-sm">
              <caption className="sr-only">{t('changes')}</caption>
              <thead>
                <tr>
                  <th className="text-start font-semibold" />
                  <th className="text-start font-semibold">{t('before')}</th>
                  <th className="text-start font-semibold">{t('now')}</th>
                </tr>
              </thead>
              <tbody>
                {changes.map((c) => (
                  <tr key={c.label}>
                    <th scope="row" className="text-start font-normal">
                      {c.label}
                    </th>
                    <td>{c.before}</td>
                    <td className="font-semibold">{c.now}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Checkbox
            label={t('reviewed')}
            checked={reviewed}
            onChange={(on) => setReviewedFor(on ? error : null)}
          />
        </section>
      )}

      {error?.isBlocked && (
        <section
          role="alert"
          className="grid gap-2 rounded-md border border-line bg-danger-bg p-4 text-danger-fg"
        >
          <p className="font-semibold">{t('blocked')}</p>
          <p>{t('blockedHelp')}</p>
          <ul className="grid gap-1">
            {blockers(error).map((b) => (
              <li key={b.code + b.department}>
                {blocker ? (
                  blocker(b)
                ) : (
                  <>
                    {conditionText(b.code)}
                    {b.department && <> · {t('ownedBy', { department: word(b.department) })}</>}
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {error?.status === 409 && (
        <section
          role="alert"
          className="grid gap-1 rounded-md border border-line bg-waiting-bg p-4 text-waiting-fg"
        >
          <p className="font-semibold">{t('conflict')}</p>
          <p>{t('conflictHelp')}</p>
        </section>
      )}

      {error && !stale && !error.isBlocked && error.status !== 409 && (
        <p role="alert" className="text-danger-fg">
          {problemText(error)}
        </p>
      )}
    </Dialog>
  );
}
