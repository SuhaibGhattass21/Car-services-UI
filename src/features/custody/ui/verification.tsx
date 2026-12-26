'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { accessQuery } from '@/shared/evidence/api';
import { useWord } from '@/shared/i18n/word';
import { Named } from '@/shared/names/named';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { Button } from '@/shared/ui/button';
import { Age } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import {} from '@/shared/ui/controls';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { Votes } from '@/shared/ui/votes';
import { useToast } from '@/shared/ui/toast';
import {
  type Handover,
  packetPhotosQuery,
  pendingHandoversQuery,
  releaseCheckQuery,
  useVerify,
  verifiedHandoversQuery,
} from '../api';
import { compare, previousOf, verifyNeeds } from '../rules';

const known = ['job_unsettled', 'signature_missing', 'pin_stale'] as const;
const blockerWord = (
  v: (k: `blockers.${(typeof known)[number]}`) => string,
  code: string,
  other: (code: string) => string,
) =>
  (known as readonly string[]).includes(code) ? v(`blockers.${code as (typeof known)[number]}`) : other(code);

export function VerifyInbox() {
  const t = useTranslations('custody');
  const v = useTranslations('custody.verify');
  const state = useQueueState([]);
  const query = useQuery(pendingHandoversQuery(state.key));
  const columns: Column<Handover>[] = [
    { id: 'kind', header: t('handover.kind'), cell: (h) => t(`handover.kinds.${h.kind}`) },
    { id: 'location', header: t('handover.location'), cell: (h) => h.location },
    { id: 'when', header: t('handover.captured'), cell: (h) => <Age at={h.captured} />, priority: 'low' },
    {
      id: 'state',
      header: t('handover.state'),
      cell: (h) => <StatusBadge entity="handover" state={h.state} />,
    },
  ];
  return (
    <div className="grid gap-6">
      <PageTitle>{v('inbox')}</PageTitle>
      <p className="text-muted">{v('inboxHelp')}</p>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(h) => `/handovers/${h.id}`}
        label={v('inbox')}
        empty={v('noInbox')}
      />
    </div>
  );
}

/** Two photos of the same side with a divider you can drag, or move with the arrow keys. */
function Slider({ before, after }: { before: string; after: string }) {
  const t = useTranslations('custody.verify');
  const [at, setAt] = useState(50);
  const a = useQuery(accessQuery(before, 'view'));
  const b = useQuery(accessQuery(after, 'view'));
  return (
    <div className="grid gap-2">
      <div
        className="relative aspect-video overflow-hidden rounded-md border border-line bg-sunken"
        dir="ltr"
      >
        {b.data?.url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b.data.url} alt={t('after')} className="absolute inset-0 size-full object-cover" />
        )}
        {a.data?.url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={a.data.url}
            alt={t('before')}
            className="absolute inset-0 size-full object-cover"
            style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}
          />
        )}
        <span aria-hidden className="bg-secondary absolute inset-y-0 w-0.5" style={{ left: `${at}%` }} />
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={at}
        onChange={(e) => setAt(Number(e.target.value))}
        onKeyDown={(e) => {
          const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
          if (step === undefined) return;
          e.preventDefault();
          setAt(Math.min(100, Math.max(0, at + step)));
        }}
        aria-label={t('slider')}
        className="h-6 w-full accent-brand"
      />
    </div>
  );
}

function Comparison({ h }: { h: Handover }) {
  const t = useTranslations('custody');
  const v = useTranslations('custody.verify');
  const verified = useQuery(verifiedHandoversQuery(h.custody));
  const before = verified.data ? previousOf(h, verified.data.items) : undefined;
  const photos = useQuery(packetPhotosQuery(h.id));
  const prior = useQuery({ ...packetPhotosQuery(before?.id ?? ''), enabled: !!before });
  const rows = compare(before, h);
  const nowPhoto = photos.data?.[0]?.asset;
  const beforePhoto = prior.data?.[0]?.asset;
  return (
    <Section title={v('compare')}>
      {!before && verified.isSuccess && <p className="text-muted">{v('noPrevious')}</p>}
      <table className="stack w-full text-start" aria-label={v('compare')}>
        <thead>
          <tr className="text-sm text-muted">
            <th className="p-2 text-start font-semibold">{t('handover.sections')}</th>
            <th className="p-2 text-start font-semibold">{v('before')}</th>
            <th className="p-2 text-start font-semibold">{v('after')}</th>
            <th className="p-2 text-start font-semibold" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.field} className="border-t border-line align-top">
              <th scope="row" className="p-2 text-start font-semibold">
                {t(`handover.${r.field === 'fuel_pct' ? 'fuel' : r.field}`)}
              </th>
              <td data-label={v('before')} className="p-2">
                {r.before ?? <span className="text-muted">{v('none')}</span>}
              </td>
              <td data-label={v('after')} className="p-2">
                {r.now ?? <span className="text-muted">{v('none')}</span>}
              </td>
              <td className="p-2">
                <ToneBadge tone={r.changed ? 'waiting' : 'neutral'}>
                  {r.changed ? v('changed') : v('same')}
                </ToneBadge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3 className="text-sm font-semibold">{v('photos')}</h3>
      {nowPhoto && beforePhoto ? (
        <Slider before={beforePhoto} after={nowPhoto} />
      ) : (
        <p className="text-muted">{v('noPhotos')}</p>
      )}
    </Section>
  );
}

/** For a return: every linked job and what blocks it, as a preview. The server decides again under lock (R-17). */
function ReleaseCheck({ custody }: { custody: string }) {
  const word = useWord();
  const v = useTranslations('custody.verify');
  const check = useQuery(releaseCheckQuery(custody));
  return (
    <Section title={v('releaseCheck')}>
      <p className="text-sm text-muted">{v('releaseHelp')}</p>
      <QueryView query={check} empty={v('noPrevious')}>
        {(c) => (
          <div className="grid gap-2">
            <p role="status" className="font-semibold">
              {c.allowed ? v('allowed') : v('blocked')}
            </p>
            <ul className="grid gap-1 text-sm">
              {c.blockers.map((b, i) => {
                const [code, department] = String(b).split(':', 2) as [string, string | undefined];
                return (
                  <li key={`${b}-${i}`}>
                    {v('blockerOwner', {
                      code: blockerWord(v, code, word),
                      department: department ? word(department) : '',
                    })}
                  </li>
                );
              })}
            </ul>
            {c.jobs.length > 0 && (
              <p className="text-sm">
                {v('jobs')}:{' '}
                {c.jobs.map((j) => (
                  <Link key={j} className="ms-2 underline" href={`/jobs/${j}` as Route}>
                    <Named id={j} />
                  </Link>
                ))}
              </p>
            )}
          </div>
        )}
      </QueryView>
    </Section>
  );
}

export function VerifyPanel({ h, seats }: { h: Handover; seats: { customer: string; field: string } }) {
  const word = useWord();
  const v = useTranslations('custody.verify');
  const toast = useToast();
  const verify = useVerify(h);
  const [acting, setActing] = useState<'approve' | 'return' | null>(null);
  const [exception, setException] = useState('');
  const needs = verifyNeeds(seats, exception);
  const missingSeat = seats.customer !== 'signed' || seats.field !== 'signed';
  return (
    <>
      <Comparison h={h} />
      {h.kind === 'return' && <ReleaseCheck custody={h.custody} />}
      <Section title={v('decide')}>
        <p className="text-sm text-muted">{v('stays')}</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => setActing('approve')}>
            {v('approve')}
          </Button>
          <Button variant="danger" onClick={() => setActing('return')}>
            {v('return')}
          </Button>
        </div>
      </Section>
      {acting && (
        <Decision
          open
          onOpenChange={(o) => !o && setActing(null)}
          title={v('decideTitle')}
          facts={[
            { label: v('after'), value: h.location },
            { label: 'v', value: h.version },
          ]}
          confirm={v(acting)}
          danger={acting === 'return'}
          reason={acting === 'return' ? { label: v('reason'), required: true } : undefined}
          command={verify}
          input={(reason) =>
            acting === 'return'
              ? { decision: 'return' as const, reason }
              : { decision: 'approve' as const, ...(exception.trim() ? { exception: exception.trim() } : {}) }
          }
          ready={acting === 'return' || !needs}
          blocker={({ code, department }) =>
            `${blockerWord(v, code, word)}${department ? ` · ${department}` : ''}`
          }
          onDone={() => toast(v(acting === 'approve' ? 'approved' : 'returned'))}
        >
          {acting === 'approve' && missingSeat && (
            <div className="grid gap-3">
              <p role="note" className="text-sm text-danger-fg">
                {v('signatureMissing')}
              </p>
              <Votes manager={{ vote: 'empty' }} superAdmin={{ vote: 'empty' }} />
              <Field label={v('exception')} hint={v('exceptionHelp')} required>
                <RecordPicker kind="exception" value={exception} onChange={setException} />
              </Field>
            </div>
          )}
        </Decision>
      )}
    </>
  );
}
