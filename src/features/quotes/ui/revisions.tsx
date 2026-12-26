'use client';

import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import { Ellipsis } from 'lucide-react';
import { useState } from 'react';
import { versionQuery } from '@/shared/api/version';
import { cn } from '@/shared/lib/cn';
import { Named } from '@/shared/names/named';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { MoneyInput, Select } from '@/shared/ui/controls';
import { Age, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { StatusBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Revision,
  revisionsQuery,
  useDiscountQuote,
  useExpireQuote,
  useInvalidateQuote,
  usePublishQuote,
  useReviewQuote,
  useSubmitQuote,
} from '../api';
import { type RevisionAction, actionsFor, isReplaced, orderRevisions, revisionChanges } from '../rules';

function Act({ rev, action, onClose }: { rev: Revision; action: RevisionAction; onClose: () => void }) {
  const t = useTranslations('revisions');
  const toast = useToast();
  // The version the person confirms is the one read when the dialog opens.
  const version = useQuery(versionQuery(rev.id, 'quotation'));
  const q = { id: rev.id, version: version.data?.version ?? 0 };
  const submit = useSubmitQuote(q);
  const review = useReviewQuote(q);
  const publish = usePublishQuote(q);
  const invalidate = useInvalidateQuote(q);
  const expire = useExpireQuote(q);
  const [choice, setChoice] = useState<'approve' | 'return'>('approve');
  const facts = [
    { label: t('revision', { n: rev.revision }), value: <Ref>{rev.ref}</Ref> },
    { label: t('expires'), value: <Age at={rev.expires} /> },
    { label: t('version'), value: version.data?.version ?? '…' },
  ];
  const open = { open: true, onOpenChange: (o: boolean) => !o && onClose(), facts, ready: !!version.data };
  if (action === 'submit')
    return (
      <Decision
        {...open}
        title={t('submitTitle')}
        confirm={t('submit')}
        command={submit}
        input={() => undefined}
        onDone={() => toast(t('submitted'))}
      >
        <p className="text-sm text-muted">{t('submitHelp')}</p>
      </Decision>
    );
  if (action === 'review')
    return (
      <Decision
        {...open}
        title={t('reviewTitle')}
        confirm={t(choice)}
        danger={choice === 'return'}
        reason={{ label: t('reason'), required: choice === 'return' }}
        command={review}
        input={(reason) => ({ decision: choice, ...(reason ? { reason } : {}) })}
        onDone={() => toast(t('reviewed'))}
      >
        <Field label={t('decision')} required>
          <Select
            bare
            value={choice}
            onChange={(c) => setChoice(c as 'approve')}
            options={(['approve', 'return'] as const).map((c) => ({ value: c, label: t(c) }))}
          />
        </Field>
      </Decision>
    );
  if (action === 'publish')
    return (
      <Decision
        {...open}
        title={t('publishTitle')}
        confirm={t('publish')}
        command={publish}
        input={() => undefined}
        onDone={() => toast(t('published'))}
      >
        <p className="text-sm text-muted">{t('publishHelp')}</p>
        <p className="text-sm text-muted">{t('totalHidden')}</p>
      </Decision>
    );
  if (action === 'invalidate')
    return (
      <Decision
        {...open}
        title={t('invalidateTitle')}
        confirm={t('invalidate')}
        danger
        reason={{ label: t('reason'), required: true }}
        command={invalidate}
        input={(reason) => ({ reason })}
        onDone={() => toast(t('invalidated'))}
      >
        <p className="text-sm text-muted">{t('invalidateHelp')}</p>
      </Decision>
    );
  return (
    <Decision
      {...open}
      title={t('expireTitle')}
      confirm={t('expire')}
      command={expire}
      input={() => undefined}
      onDone={() => toast(t('expired'))}
    >
      <p className="text-sm text-muted">{t('expireHelp')}</p>
    </Decision>
  );
}

/** Revisions as ticks joined by a line; a replaced one is grey and says so. The customer's answer arrives by polling. */
export function Revisions({ job }: { job: string }) {
  const t = useTranslations('revisions');
  const roles = useSession().roles;
  const query = useQuery(revisionsQuery(job));
  const [dialog, setDialog] = useState<{ rev: Revision; action: RevisionAction } | null>(null);
  const [pair, setPair] = useState<{ from: string; to: string }>({ from: '', to: '' });
  return (
    <Section title={t('title')}>
      <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
        {t('customerNote')}
      </p>
      <QueryView query={query} empty={t('none')}>
        {(page) => {
          const list = orderRevisions(page.items);
          const from = list.find((r) => r.id === pair.from);
          const to = list.find((r) => r.id === pair.to);
          const changes = from && to ? revisionChanges(from, to) : null;
          return (
            <div className="grid gap-4">
              <ol className="relative grid gap-4">
                <span aria-hidden className="absolute inset-y-3 start-[11px] w-0.5 bg-line" />
                {list.map((r) => {
                  const replaced = isReplaced(r, list);
                  const actions = actionsFor(r.state, roles);
                  return (
                    <li
                      key={r.id}
                      className={cn('relative flex items-start gap-3', replaced && 'text-muted')}
                    >
                      <span
                        className={cn(
                          'z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 bg-surface',
                          replaced
                            ? 'border-line-strong text-line-strong'
                            : 'border-action bg-action text-on-action',
                        )}
                      >
                        <Check aria-hidden className="size-3.5" strokeWidth={3} />
                      </span>
                      <div className="grid flex-1 gap-1">
                        <span className="flex flex-wrap items-center gap-2 font-semibold">
                          {t('revision', { n: r.revision })} <Ref>{r.ref}</Ref>
                          <StatusBadge entity="quotation" state={r.state} />
                          {replaced && (
                            <span className="rounded-sm bg-sunken px-2 text-sm font-normal">
                              {t('replaced')}
                            </span>
                          )}
                        </span>
                        <span className="text-sm text-muted">
                          {t('expires')}: <Age at={r.expires} />
                        </span>
                        {r.state === 'published' && <span className="text-sm">{t('waitingAnswer')}</span>}
                        {(r.state === 'accepted' || r.state === 'declined' || r.state === 'expired') && (
                          <span className="text-sm font-semibold">
                            {`${t('answer')}: `}
                            <StatusBadge entity="quotation" state={r.state} />
                          </span>
                        )}
                      </div>
                      {actions.length > 0 && (
                        <DropdownMenu.Root>
                          <DropdownMenu.Trigger asChild>
                            <Button size="sm" aria-label={t('actions', { ref: r.ref })}>
                              <Ellipsis aria-hidden className="size-4" />
                            </Button>
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content
                              align="end"
                              className="z-50 min-w-48 rounded-md border border-line bg-raised p-1 shadow-float"
                            >
                              {actions.map((a) => (
                                <DropdownMenu.Item
                                  key={a}
                                  onSelect={() => setDialog({ rev: r, action: a })}
                                  className="flex h-10 cursor-pointer items-center rounded-sm px-3 text-sm font-semibold outline-none data-highlighted:bg-accent-soft"
                                >
                                  {t(a)}
                                </DropdownMenu.Item>
                              ))}
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu.Root>
                      )}
                    </li>
                  );
                })}
              </ol>
              {list.length > 1 && (
                <div className="grid gap-3 border-t border-line pt-4">
                  <h3 className="font-semibold">{t('compare')}</h3>
                  <div className="grid gap-3 md:grid-cols-2">
                    <Field label={t('from')}>
                      <Select
                        value={pair.from}
                        onChange={(v) => setPair({ ...pair, from: v })}
                        options={list.map((r) => ({ value: r.id, label: t('revision', { n: r.revision }) }))}
                      />
                    </Field>
                    <Field label={t('to')}>
                      <Select
                        value={pair.to}
                        onChange={(v) => setPair({ ...pair, to: v })}
                        options={list.map((r) => ({ value: r.id, label: t('revision', { n: r.revision }) }))}
                      />
                    </Field>
                  </div>
                  {changes && (
                    <div role="status" className="grid gap-1 text-sm">
                      <strong>{t('changes')}</strong>
                      {changes.length === 0 ? (
                        <span className="text-muted">{t('noChanges')}</span>
                      ) : (
                        <ul className="grid gap-1">
                          {changes.map((c) => (
                            <li key={c.path}>
                              <span dir="ltr" className="font-semibold">
                                {c.path}
                              </span>
                              : {`${String(c.before)} → ${String(c.now)}`}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        }}
      </QueryView>
      {dialog && <Act rev={dialog.rev} action={dialog.action} onClose={() => setDialog(null)} />}
    </Section>
  );
}

/** Super Admin's discount. It needs the quotation id and its current version, not a read of the quotation. */
export function Discount({ id }: { id: string }) {
  const t = useTranslations('revisions');
  const toast = useToast();
  const version = useQuery(versionQuery(id, 'quotation'));
  const discount = useDiscountQuote({ id, version: version.data?.version ?? 0 });
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState<number | null>(null);
  return (
    <Section title={t('discount')}>
      <p className="text-sm text-muted">{t('discountHelp')}</p>
      <div>
        <Button variant="primary" onClick={() => setOpen(true)}>
          {t('discount')}
        </Button>
      </div>
      {open && (
        <Decision
          open
          onOpenChange={setOpen}
          title={t('discountTitle')}
          facts={[
            { label: t('version'), value: version.data?.version ?? '…' },
            { label: t('revision', { n: '' }), value: <Named id={id} /> },
          ]}
          confirm={t('discount')}
          reason={{ label: t('reason'), required: true }}
          command={discount}
          input={(reason) => ({ amount: amount!, reason })}
          ready={amount !== null && !!version.data}
          onDone={() => toast(t('discounted'))}
        >
          <Field label={t('amount')} required>
            <MoneyInput value={amount} onChange={setAmount} />
          </Field>
        </Decision>
      )}
    </Section>
  );
}
