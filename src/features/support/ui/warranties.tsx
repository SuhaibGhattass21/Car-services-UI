'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import type { Locale } from '@/shared/i18n/config';
import { formatDate } from '@/shared/lib/time';
import { Named, useNames } from '@/shared/names/named';
import { PartnerPicker } from '@/shared/pickers/pickers';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Claim,
  casesQuery,
  claimQuery,
  claimsQuery,
  useDecideClaim,
  useOpenClaim,
  useRecordWarranty,
  useReviewClaim,
  warrantiesQuery,
  warrantyQuery,
} from '../api';
import { claimStep, mayDecideClaim, mayOpenClaim, mayRecordWarranty, termsOf } from '../rules';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The provider's terms, untouched, with the words around them that say so. */
function Terms({ id }: { id: string }) {
  const t = useTranslations('support.warranties');
  const locale = useLocale() as Locale;
  const w = useQuery(warrantyQuery(id));
  return (
    <QueryView query={w} empty={t('noWarranty')}>
      {(x) => (
        <div className="grid gap-2">
          <p className="text-sm text-muted">{t('verbatim')}</p>
          <blockquote className="border-secondary rounded-md border-s-4 bg-sunken p-3 whitespace-pre-wrap">
            {termsOf(x) ?? t('noWarranty')}
          </blockquote>
          <Facts
            items={[
              { label: t('startEvent'), value: x.start_event },
              ...(x.starts ? [{ label: t('starts'), value: formatDate(x.starts, locale) }] : []),
              ...(x.ends ? [{ label: t('ends'), value: formatDate(x.ends, locale) }] : []),
              ...(x.exclusions ? [{ label: t('exclusions'), value: x.exclusions }] : []),
            ]}
          />
        </div>
      )}
    </QueryView>
  );
}

function Record({ onClose }: { onClose: () => void }) {
  const t = useTranslations('support.warranties');
  const toast = useToast();
  const record = useRecordWarranty();
  const [provider, setProvider] = useState<string | null>(null);
  const [v, setV] = useState({ line: '', terms: '', startEvent: '', exclusions: '' });
  const [starts, setStarts] = useState<string | null>(null);
  const [ends, setEnds] = useState<string | null>(null);
  const [proof, setProof] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('recordTitle')}
      facts={[]}
      confirm={t('record')}
      command={record}
      input={() => ({
        line: v.line.trim(),
        provider: provider!,
        terms: v.terms,
        start_event: v.startEvent.trim(),
        ...(starts ? { starts } : {}),
        ...(ends ? { ends } : {}),
        ...(v.exclusions.trim() ? { exclusions: v.exclusions } : {}),
        ...(proof[0] ? { evidence: proof[0] } : {}),
      })}
      ready={uuid.test(v.line.trim()) && !!provider && !!v.terms.trim() && !!v.startEvent.trim() && !busy}
      onDone={() => toast(t('recorded'))}
    >
      <Field label={t('line')} required>
        <RecordPicker kind="line" value={v.line} onChange={(line) => setV({ ...v, line })} />
      </Field>
      <Field label={t('provider')} required>
        <PartnerPicker value={provider} onChange={setProvider} />
      </Field>
      <Field label={t('terms')} required>
        <TextArea value={v.terms} onChange={(e) => setV({ ...v, terms: e.target.value })} />
      </Field>
      <Field label={t('startEvent')} required>
        <TextInput value={v.startEvent} onChange={(e) => setV({ ...v, startEvent: e.target.value })} />
      </Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('starts')}>
          <DateTimeInput value={starts} onChange={setStarts} />
        </Field>
        <Field label={t('ends')}>
          <DateTimeInput value={ends} onChange={setEnds} />
        </Field>
      </div>
      <Field label={t('exclusions')}>
        <TextArea value={v.exclusions} onChange={(e) => setV({ ...v, exclusions: e.target.value })} />
      </Field>
      <div className="grid gap-1">
        <span className="text-sm font-semibold">{t('proof')}</span>
        <EvidencePicker
          label={t('proof')}
          purpose="warranty_proof"
          value={proof}
          onChange={setProof}
          onBusyChange={setBusy}
        />
      </div>
    </Decision>
  );
}

export function WarrantiesPage() {
  const t = useTranslations('support.warranties');
  const roles = useSession().roles;
  const list = useQuery(warrantiesQuery());
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayRecordWarranty(roles) && (
          <Button variant="primary" onClick={() => setAdding(true)}>
            {t('record')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <QueryView query={list} empty={t('empty')}>
        {(page) => (
          <ul className="grid gap-3">
            {page.items.map((w) => (
              <li key={w.id} className="grid gap-2 rounded-md border border-line bg-surface p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Named id={w.id} />
                  <Button size="sm" onClick={() => setOpen(open === w.id ? null : w.id)}>
                    {t('verbatim')}
                  </Button>
                </div>
                {open === w.id && <Terms id={w.id} />}
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      <Link className="w-fit underline" href={'/support/claims' as Route}>
        {t('claimsLink')}
      </Link>
      {adding && <Record onClose={() => setAdding(false)} />}
    </div>
  );
}

function Open({ onClose }: { onClose: () => void }) {
  const t = useTranslations('support.claims');
  const toast = useToast();
  const open = useOpenClaim();
  const cases = useQuery(casesQuery());
  const warranties = useQuery(warrantiesQuery());
  const [support, setSupport] = useState('');
  const [coverage, setCoverage] = useState('');
  const nameOf = useNames((warranties.data?.items ?? []).map((w) => w.line));
  const [issue, setIssue] = useState('');
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('openTitle')}
      facts={[]}
      confirm={t('open')}
      command={open}
      input={() => ({ support, issue: issue.trim(), ...(coverage ? { coverage } : {}) })}
      ready={!!support && !!issue.trim()}
      onDone={() => toast(t('opened'))}
    >
      <Field label={t('support')} required>
        <Select
          bare
          value={support}
          onChange={setSupport}
          placeholder={t('pick')}
          options={(cases.data?.items ?? []).map((c) => ({ value: c.id, label: c.ref }))}
        />
      </Field>
      <Field label={t('coverage')}>
        <Select
          bare
          value={coverage}
          onChange={setCoverage}
          placeholder={t('noCoverage')}
          options={(warranties.data?.items ?? []).map((w) => ({ value: w.id, label: nameOf(w.line) }))}
        />
      </Field>
      <Field label={t('issue')} required>
        <TextArea value={issue} onChange={(e) => setIssue(e.target.value)} />
      </Field>
    </Decision>
  );
}

export function ClaimsPage() {
  const t = useTranslations('support.claims');
  const roles = useSession().roles;
  const state = useQueueState([]);
  const query = useQuery(claimsQuery(state.key));
  const [adding, setAdding] = useState(false);
  const columns: Column<Claim>[] = [
    { id: 'issue', header: t('issue'), cell: (c) => c.issue },
    {
      id: 'decision',
      header: t('decision'),
      cell: (c) => (
        <ToneBadge
          tone={c.decision === 'accepted' ? 'success' : c.decision === 'rejected' ? 'danger' : 'waiting'}
        >
          {t(`decisions.${c.decision}`)}
        </ToneBadge>
      ),
    },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayOpenClaim(roles) && (
          <Button variant="primary" onClick={() => setAdding(true)}>
            {t('open')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(c) => `/support/claims/${c.id}`}
        label={t('table')}
        empty={t('empty')}
      />
      {adding && <Open onClose={() => setAdding(false)} />}
    </div>
  );
}

export function ClaimPage({ id }: { id: string }) {
  const t = useTranslations('support.claims');
  const claim = useQuery(claimQuery(id));
  return (
    <QueryView query={claim} empty={t('empty')}>
      {(c) => <ClaimView c={c} />}
    </QueryView>
  );
}

function ClaimView({ c }: { c: Claim }) {
  const t = useTranslations('support.claims');
  const toast = useToast();
  const roles = useSession().roles;
  const review = useReviewClaim(c);
  const decide = useDecideClaim(c);
  const [acting, setActing] = useState<'review' | 'decide' | null>(null);
  const [eligibility, setEligibility] = useState(c.eligibility ?? '');
  const [d, setD] = useState({ decision: 'accept' as 'accept' | 'reject', resolution: '', job: '' });
  const nameOf = useNames([c.support]);
  const step = claimStep(c);
  const may = mayDecideClaim(roles);
  return (
    <div className="grid gap-6">
      <RecordHeader
        reference={nameOf(c.support)}
        status={
          <ToneBadge
            tone={c.decision === 'accepted' ? 'success' : c.decision === 'rejected' ? 'danger' : 'waiting'}
          >
            {t(`decisions.${c.decision}`)}
          </ToneBadge>
        }
        at={c.updated_at}
        primary={
          may && step !== 'done' ? (
            <Button variant="primary" onClick={() => setActing(step)}>
              {t(step === 'review' ? 'review' : 'decide')}
            </Button>
          ) : undefined
        }
      />
      <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
        {t('callbackNote')}
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={t('terms')}>
          {c.coverage ? <Terms id={c.coverage} /> : <p className="font-semibold">{t('noCoverage')}</p>}
        </Section>
        <Section title={t('side')}>
          <p>{c.issue}</p>
          <Facts
            items={[
              ...(c.eligibility ? [{ label: t('eligibility'), value: c.eligibility }] : []),
              ...(c.resolution ? [{ label: t('resolution'), value: c.resolution }] : []),
              ...(c.reviewer ? [{ label: t('reviewer'), value: <Named id={c.reviewer} /> }] : []),
            ]}
          />
        </Section>
      </div>
      {acting === 'review' && (
        <Decision
          open
          onOpenChange={(o) => !o && setActing(null)}
          title={t('reviewTitle')}
          facts={[
            { label: t('ref'), value: <Named id={c.id} /> },
            { label: 'v', value: c.version },
          ]}
          confirm={t('review')}
          command={review}
          input={() => ({ eligibility: eligibility.trim() })}
          ready={!!eligibility.trim()}
          onDone={() => toast(t('reviewed'))}
        >
          <p className="text-sm text-muted">{t('reviewHelp')}</p>
          <Field label={t('eligibility')} required>
            <TextArea value={eligibility} onChange={(e) => setEligibility(e.target.value)} />
          </Field>
        </Decision>
      )}
      {acting === 'decide' && (
        <Decision
          open
          onOpenChange={(o) => !o && setActing(null)}
          title={t('decideTitle')}
          facts={[
            { label: t('ref'), value: <Named id={c.id} /> },
            { label: 'v', value: c.version },
          ]}
          confirm={t(d.decision)}
          danger={d.decision === 'reject'}
          command={decide}
          input={() => ({
            decision: d.decision,
            eligibility: eligibility.trim(),
            resolution: d.resolution.trim(),
            ...(uuid.test(d.job.trim()) ? { corrective_job: d.job.trim() } : {}),
          })}
          ready={!!eligibility.trim() && !!d.resolution.trim()}
          onDone={() => toast(t('decided'))}
        >
          <Field label={t('decision')} required>
            <Select
              bare
              value={d.decision}
              onChange={(x) => setD({ ...d, decision: x as 'accept' | 'reject' })}
              options={(['accept', 'reject'] as const).map((x) => ({ value: x, label: t(x) }))}
            />
          </Field>
          <Field label={t('eligibility')} required>
            <TextArea value={eligibility} onChange={(e) => setEligibility(e.target.value)} />
          </Field>
          <Field label={t('resolution')} required>
            <TextArea value={d.resolution} onChange={(e) => setD({ ...d, resolution: e.target.value })} />
          </Field>
          <Field label={t('correctiveJob')}>
            <RecordPicker kind="job" value={d.job} onChange={(job) => setD({ ...d, job })} />
          </Field>
        </Decision>
      )}
    </div>
  );
}
