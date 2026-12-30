'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import { Named } from '@/shared/names/named';
import { PartnerPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { TextArea } from '@/shared/ui/controls';
import { Age, Ref } from '@/shared/ui/data';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { useToast } from '@/shared/ui/toast';
import { useUnsavedGuard } from '@/shared/ui/unsaved';
import { feedbackQuery, useWriteFeedback, workOrderQuery } from '../api';
import { mayReadFeedback, mayWriteFeedback } from '../rules';

/** The writer's side: a form, then a receipt. The text is never shown back and no list exists for them. */
function Write({ work }: { work: string }) {
  const t = useTranslations('feedback');
  const toast = useToast();
  const order = useQuery(workOrderQuery(work));
  const workVersion = useVersionOf(work, target.work);
  const write = useWriteFeedback(work, workVersion);
  const [workshop, setWorkshop] = useState<string | null>(null);
  const [findings, setFindings] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [evidence, setEvidence] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  useUnsavedGuard(!receipt && !!(findings || recommendations));
  const shop = order.data?.workshop ?? workshop;
  if (receipt)
    return (
      <Section title={t('receipt')}>
        <p role="status" className="font-semibold">
          {t('sent')}
        </p>
        <p className="text-sm text-muted">
          {t('receiptRef')}: <Ref>{receipt}</Ref>
        </p>
        <div>
          <Button
            onClick={() => {
              setReceipt(null);
              setFindings('');
              setRecommendations('');
              setEvidence([]);
              setTried(false);
            }}
          >
            {t('another')}
          </Button>
        </div>
      </Section>
    );
  return (
    <Section title={t('write')}>
      <p className="text-sm text-muted">{t('writeHelp')}</p>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!shop || !findings.trim()) return;
          write.mutate(
            {
              workshop: shop,
              findings: findings.trim(),
              ...(recommendations.trim() ? { recommendations: recommendations.trim() } : {}),
              ...(evidence.length ? { evidence } : {}),
            },
            {
              onSuccess: (r) => {
                toast(t('sent'));
                setReceipt(r.id);
              },
            },
          );
        }}
      >
        {!order.data?.workshop && (
          <Field label={t('workshop')} required error={tried && !shop ? { message: 'required' } : undefined}>
            <PartnerPicker value={workshop} onChange={setWorkshop} />
          </Field>
        )}
        <Field
          label={t('findings')}
          required
          error={tried && !findings.trim() ? { message: 'required' } : undefined}
        >
          <TextArea value={findings} onChange={(e) => setFindings(e.target.value)} />
        </Field>
        <Field label={t('recommendations')}>
          <TextArea value={recommendations} onChange={(e) => setRecommendations(e.target.value)} />
        </Field>
        <div className="grid gap-1">
          <span className="text-sm font-semibold">{t('evidence')}</span>
          <EvidencePicker
            label={t('evidence')}
            purpose="workshop_feedback"
            target={work}
            value={evidence}
            onChange={setEvidence}
            onBusyChange={setBusy}
          />
        </div>
        <div>
          <Button type="submit" variant="primary" busy={write.isPending} disabled={busy}>
            {t('send')}
          </Button>
        </div>
      </form>
    </Section>
  );
}

/** The reader's side: a page of its own under a "Restricted" band. */
function Read({ work }: { work: string }) {
  const t = useTranslations('feedback');
  const list = useQuery(feedbackQuery(work));
  return (
    <section aria-label={t('restricted')} className="grid gap-3">
      <div role="note" className="rounded-md bg-danger-bg p-3 text-danger-fg">
        <strong className="me-2 uppercase">{t('restricted')}</strong>
        {t('restrictedHelp')}
      </div>
      <h2 className="text-xl font-semibold">{t('list')}</h2>
      <QueryView query={list} empty={t('none')}>
        {(page) => (
          <ul className="grid gap-3">
            {page.items.map((f) => (
              <li key={f.id} className="grid gap-2 rounded-card border border-line bg-surface p-4">
                <p className="text-sm text-muted">
                  {t('by')} <Named id={f.author} /> · {t('recorded')} <Age at={f.recorded} />
                </p>
                <div>
                  <h3 className="text-sm font-semibold">{t('findings')}</h3>
                  <p>{f.findings}</p>
                </div>
                {f.recommendations && (
                  <div>
                    <h3 className="text-sm font-semibold">{t('recommendations')}</h3>
                    <p>{f.recommendations}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </section>
  );
}

export function FeedbackPage({ work }: { work: string }) {
  const t = useTranslations('feedback');
  const roles = useSession().roles;
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      {mayWriteFeedback(roles) && <Write work={work} />}
      {mayReadFeedback(roles) && <Read work={work} />}
    </div>
  );
}
