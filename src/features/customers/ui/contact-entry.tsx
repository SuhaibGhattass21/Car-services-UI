'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { DateTimeInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { useToast } from '@/shared/ui/toast';
import { type Interaction, useLogContact } from '../api';
import type { Context } from '../rules';

/** The form of the quick entry. `quick-contact.tsx` loads it on the first press, so no page waits for it. */
export function ContactEntry({ context, onClose }: { context: Context; onClose: () => void }) {
  const t = useTranslations('customers.contacts');
  const toast = useToast();
  const log = useLogContact();
  const [v, setV] = useState({
    channel: 'phone' as Interaction['channel'],
    direction: 'inbound' as Interaction['direction'],
    summary: '',
    outcome: '',
    visibility: 'related' as Interaction['visibility'],
  });
  const [occurred, setOccurred] = useState<string | null>(new Date().toISOString());
  const [follow, setFollow] = useState<string | null>(null);
  const about = context.customer ? 'customer' : context.request ? 'request' : context.job ? 'job' : 'none';
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('logTitle')}
      facts={[{ label: t('about'), value: t(`aboutKinds.${about}`) }]}
      confirm={t('log')}
      command={log}
      input={() => ({
        ...context,
        channel: v.channel,
        direction: v.direction,
        occurred: occurred!,
        summary: v.summary.trim(),
        outcome: v.outcome.trim(),
        visibility: v.visibility,
        ...(follow ? { follow_up: follow } : {}),
      })}
      ready={!!v.summary.trim() && !!v.outcome.trim() && !!occurred}
      onDone={() => toast(t('logged'))}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('channel')} required>
          <Select
            bare
            value={v.channel}
            onChange={(c) => setV({ ...v, channel: c as Interaction['channel'] })}
            options={(['phone', 'app', 'whatsapp'] as const).map((c) => ({
              value: c,
              label: t(`channels.${c}`),
            }))}
          />
        </Field>
        <Field label={t('direction')} required>
          <Select
            bare
            value={v.direction}
            onChange={(d) => setV({ ...v, direction: d as Interaction['direction'] })}
            options={(['inbound', 'outbound'] as const).map((d) => ({
              value: d,
              label: t(`directions.${d}`),
            }))}
          />
        </Field>
      </div>
      <Field label={t('occurred')} required>
        <DateTimeInput value={occurred} onChange={setOccurred} />
      </Field>
      <Field label={t('summary')} required>
        <TextArea value={v.summary} onChange={(e) => setV({ ...v, summary: e.target.value })} />
      </Field>
      <Field label={t('outcome')} required>
        <TextInput value={v.outcome} onChange={(e) => setV({ ...v, outcome: e.target.value })} />
      </Field>
      <Field label={t('followUp')}>
        <DateTimeInput value={follow} onChange={setFollow} />
      </Field>
      <Field label={t('visibility')} required>
        <Select
          bare
          value={v.visibility}
          onChange={(x) => setV({ ...v, visibility: x as Interaction['visibility'] })}
          options={(['related', 'team'] as const).map((x) => ({ value: x, label: t(`visibilities.${x}`) }))}
        />
      </Field>
      {v.visibility === 'team' && (
        <p role="note" className="text-sm font-semibold">
          {t('teamOnly')}
        </p>
      )}
    </Decision>
  );
}
