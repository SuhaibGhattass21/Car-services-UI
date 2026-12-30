'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { TextArea, TextInput } from '@/shared/ui/controls';
import { Age } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type JobHold, holdsQuery, useClearHold, usePlaceHold } from '../api';
import { canClear, holdRoles, openHolds } from '../rules';

function Clear({ hold, onClose }: { hold: JobHold; onClose: () => void }) {
  const t = useTranslations('jobs');
  const toast = useToast();
  const clear = useClearHold(hold);
  const [evidence, setEvidence] = useState('');
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('clearTitle')}
      facts={[
        { label: t('reason'), value: hold.reason },
        { label: t('nextAction'), value: hold.next_action },
      ]}
      confirm={t('clear')}
      command={clear}
      input={() => ({ evidence: evidence.trim() })}
      ready={!!evidence.trim()}
      onDone={() => toast(t('cleared'))}
    >
      <p className="text-sm text-muted">{t('clearHelp')}</p>
      <Field label={t('evidence')} required>
        <TextArea value={evidence} onChange={(e) => setEvidence(e.target.value)} />
      </Field>
    </Decision>
  );
}

function Place({ job, onClose }: { job: string; onClose: () => void }) {
  const t = useTranslations('jobs');
  const toast = useToast();
  const jobVersion = useVersionOf(job, target.job);
  const place = usePlaceHold(job, jobVersion);
  const [reason, setReason] = useState('');
  const [next, setNext] = useState('');
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('holdTitle')}
      facts={[]}
      confirm={t('addHold')}
      command={place}
      input={() => ({ reason: reason.trim(), next_action: next.trim() })}
      ready={!!reason.trim() && !!next.trim()}
      onDone={() => toast(t('holdPlaced'))}
    >
      <p className="text-sm text-muted">{t('holdHelp')}</p>
      <Field label={t('reason')} required>
        <TextInput value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <Field label={t('nextAction')} required>
        <TextInput value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
    </Decision>
  );
}

/** Open holds with their reason, next step and owner. Only the owner is offered the clear button. */
export function Holds({ job }: { job: string }) {
  const t = useTranslations('jobs');
  const roles = useSession().roles;
  const holds = useQuery(holdsQuery(job));
  const [dialog, setDialog] = useState<{ kind: 'clear'; hold: JobHold } | { kind: 'place' } | null>(null);
  const all = holds.data?.items ?? [];
  const open = openHolds(all);
  return (
    <Section
      title={t('holds')}
      action={
        holdRoles.some((r) => roles.includes(r)) ? (
          <Button size="sm" onClick={() => setDialog({ kind: 'place' })}>
            {t('addHold')}
          </Button>
        ) : undefined
      }
    >
      {open.length === 0 ? (
        <p className="text-muted">{t('noHolds')}</p>
      ) : (
        <ul className="grid gap-2">
          {open.map((h) => (
            <li
              key={h.id}
              className="grid gap-1 rounded-md border border-line bg-waiting-bg p-3 text-waiting-fg"
            >
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold">
                  <ToneBadge tone="waiting">{t('openHold', { department: h.department })}</ToneBadge>
                  {h.reason}
                </span>
                {canClear(h, roles) && (
                  <Button size="sm" onClick={() => setDialog({ kind: 'clear', hold: h })}>
                    {t('clear')}
                  </Button>
                )}
              </span>
              <span className="text-sm">{t('next', { action: h.next_action })}</span>
              <span className="text-sm">
                {t('since', { time: '' })}
                <Age at={h.opened} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {dialog?.kind === 'clear' && <Clear hold={dialog.hold} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'place' && <Place job={job} onClose={() => setDialog(null)} />}
    </Section>
  );
}
