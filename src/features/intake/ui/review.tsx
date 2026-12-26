'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Named } from '@/shared/names/named';
import type { MenuAction } from '@/shared/ui/record';
import { lookupQuery } from '@/shared/pickers/api';
import { DistrictPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Checkbox, Select, TextArea } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { useToast } from '@/shared/ui/toast';
import {
  type Request,
  type Triage,
  useCancelRequest,
  useClassify,
  useConfirm,
  useDecide,
  useTriage,
} from '../api';
import { canCancelRequest, reviewAction } from '../rules';

type Dialog = 'classify' | 'phone_check' | 'accept' | 'decline' | 'cancel';

/** The primary action, the menu and the dialogs for reviewing one request. Only the next step is a button. */
export function useReview(
  request: Request,
  triage: Triage | undefined,
): { primary: ReactNode; actions: MenuAction[]; dialogs: ReactNode; note: ReactNode } {
  const t = useTranslations('requests.review');
  const roles = useSession().roles;
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const step = reviewAction(request.state, roles, triage?.verification, !!request.district);
  const ops = roles.includes('Ops');
  const close = () => setDialog(null);

  const primary = step ? (
    <Button variant="primary" onClick={() => setDialog(step === 'decide' ? 'accept' : step)}>
      {t(step === 'classify' ? 'classify' : step === 'phone_check' ? 'phoneCheck' : 'accept')}
    </Button>
  ) : undefined;
  const actions: MenuAction[] = [
    ...(step === 'decide'
      ? [{ id: 'decline', label: t('decline'), onSelect: () => setDialog('decline'), danger: true }]
      : []),
    ...(ops && canCancelRequest(request.state)
      ? [{ id: 'cancel', label: t('cancel'), onSelect: () => setDialog('cancel'), danger: true }]
      : []),
  ];
  const note =
    ops && ['submitted', 'review'].includes(request.state) && triage?.verification === 'required' ? (
      <p role="note" className="rounded-md bg-waiting-bg p-3 text-sm text-waiting-fg">
        {t('blockedByCheck')}
      </p>
    ) : null;
  const dialogs = (
    <>
      {dialog === 'classify' && <Classify request={request} onClose={close} />}
      {dialog === 'phone_check' && <PhoneCheck request={request} onClose={close} />}
      {(dialog === 'accept' || dialog === 'decline') && (
        <DecideDialog request={request} accept={dialog === 'accept'} onClose={close} />
      )}
      {dialog === 'cancel' && <CancelDialog request={request} onClose={close} />}
    </>
  );
  return { primary, actions, dialogs, note };
}

function facts(t: ReturnType<typeof useTranslations<'requests.review'>>, r: Request) {
  return [
    { label: t('vehicle'), value: <Named id={r.vehicle} /> },
    { label: t('district_'), value: r.district ? <Named id={r.district} /> : t('unknown') },
    { label: 'v', value: r.version },
  ];
}

function Classify({ request, onClose }: { request: Request; onClose: () => void }) {
  const t = useTranslations('requests.review');
  const locale = useLocale();
  const toast = useToast();
  const classify = useClassify(request);
  const services = useQuery(lookupQuery('service')).data?.items ?? [];
  const [district, setDistrict] = useState<string | null>(request.district ?? null);
  const [hazard, setHazard] = useState(request.hazard);
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState('');
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('classifyTitle')}
      facts={facts(t, request)}
      confirm={t('classify')}
      command={classify}
      input={() => ({ district: district!, hazard, service_ids: picked, note: note.trim() })}
      ready={!!district && picked.length > 0}
      onDone={() => toast(t('classified'))}
    >
      <p className="text-sm text-muted">{t('classifyHelp')}</p>
      <Field label={t('district')} required>
        <DistrictPicker value={district} onChange={setDistrict} />
      </Field>
      <Checkbox label={t('hazardCheck')} checked={hazard} onChange={setHazard} />
      <fieldset className="grid gap-1">
        <legend className="text-sm font-semibold">{t('services')}</legend>
        {services.map((s) => (
          <Checkbox
            key={s.id}
            label={locale === 'ar' ? s.label_ar : s.label_en}
            checked={picked.includes(s.id)}
            onChange={(on) => setPicked(on ? [...picked, s.id] : picked.filter((x) => x !== s.id))}
          />
        ))}
      </fieldset>
      <Field label={t('note')}>
        <TextArea value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </Decision>
  );
}

function PhoneCheck({ request, onClose }: { request: Request; onClose: () => void }) {
  const t = useTranslations('requests.review');
  const toast = useToast();
  const triage = useTriage(request);
  const [verification, setVerification] = useState('');
  const [hazard, setHazard] = useState(request.hazard);
  const [notes, setNotes] = useState('');
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('phoneTitle')}
      facts={facts(t, request)}
      confirm={t('phoneCheck')}
      command={triage}
      input={() => ({ verification: verification as 'required', hazard, notes: notes.trim() })}
      ready={!!verification}
      onDone={() => toast(t('phoneSaved'))}
    >
      <p className="text-sm text-muted">{t('phoneHelp')}</p>
      <Field label={t('verification')} required>
        <Select
          value={verification}
          onChange={setVerification}
          options={(['required', 'complete', 'unneeded'] as const).map((v) => ({
            value: v,
            label: t(`verifications.${v}`),
          }))}
        />
      </Field>
      <Checkbox label={t('hazardCheck')} checked={hazard} onChange={setHazard} />
      <Field label={t('notes')}>
        <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
    </Decision>
  );
}

function DecideDialog({
  request,
  accept,
  onClose,
}: {
  request: Request;
  accept: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('requests.review');
  const toast = useToast();
  const decide = useDecide(request);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(accept ? 'acceptTitle' : 'declineTitle')}
      facts={facts(t, request)}
      confirm={t(accept ? 'accept' : 'decline')}
      danger={!accept}
      reason={accept ? undefined : { label: t('reason'), required: true }}
      command={decide}
      input={(reason) =>
        accept ? { decision: 'accept' as const } : { decision: 'decline' as const, reason }
      }
      onDone={() => toast(t(accept ? 'accepted' : 'declined'))}
    />
  );
}

function CancelDialog({ request, onClose }: { request: Request; onClose: () => void }) {
  const t = useTranslations('requests.review');
  const toast = useToast();
  const cancel = useCancelRequest(request);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('cancelTitle')}
      facts={facts(t, request)}
      confirm={t('cancel')}
      danger
      reason={{ label: t('reason'), required: true }}
      command={cancel}
      input={(reason) => ({ reason })}
      onDone={() => toast(t('cancelled'))}
    >
      <p className="text-sm text-muted">{t('cancelHelp')}</p>
    </Decision>
  );
}

/** "Confirm" appears only when the conversion check lists no blocker. The server checks every gate again. */
export function ConfirmButton({ request }: { request: Request }) {
  const t = useTranslations('requests.review');
  const toast = useToast();
  const confirm = useConfirm(request);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        {t('confirm')}
      </Button>
      {open && (
        <Decision
          open
          onOpenChange={setOpen}
          title={t('confirmTitle')}
          facts={facts(t, request)}
          confirm={t('confirm')}
          command={confirm}
          input={() => undefined}
          onDone={() => toast(t('confirmed'))}
        >
          <p className="text-sm text-muted">{t('confirmHelp')}</p>
        </Decision>
      )}
    </>
  );
}
