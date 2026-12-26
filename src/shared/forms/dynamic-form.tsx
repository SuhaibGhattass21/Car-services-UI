'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  type Answer,
  type Draft,
  missingRequired,
  type Sent,
  toSent,
  visibleQuestions,
} from '@/domain/questions';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { DateInput, DecimalInput, Segmented, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { ToneBadge } from '@/shared/ui/status';
import { labelOf, optionsOf, type TemplateQuestion } from './questions';

interface Place {
  lat: string;
  lon: string;
  address: string;
}

/**
 * Renders a template's questions in order. A question appears only when its condition holds; each can be
 * answered, marked "Unknown" or "Not applicable". Critical criteria wear the danger tone. Submitting sends the
 * shown questions only, with values in the shape of their kind. Not sent while a photo is still being checked.
 */
export function DynamicForm({
  questions,
  onSubmit,
  submit,
  busy = false,
  purpose = 'form',
  quiet = false,
}: {
  questions: TemplateQuestion[];
  onSubmit: (answers: Sent[]) => void;
  /** The verb on the button. */
  submit: string;
  busy?: boolean;
  /** The evidence `purpose` photos are uploaded under. */
  purpose?: string;
  /** Inside a dialog that has its own primary button. */
  quiet?: boolean;
}) {
  const t = useTranslations('dynamic');
  const locale = useLocale() as 'ar' | 'en';
  const [draft, setDraft] = useState<Draft>({});
  const [places, setPlaces] = useState<Record<string, Place>>({});
  const [checking, setChecking] = useState<string[]>([]);
  const [tried, setTried] = useState(false);

  const shown = visibleQuestions(questions, draft);
  const missing = new Set(missingRequired(questions, draft).map((q) => q.id));
  const set = (id: string, answer: Answer | undefined) => setDraft((d) => ({ ...d, [id]: answer }));
  const put = (id: string, value: Answer['value']) => set(id, { status: 'answered', value });
  const flag = (id: string, status: 'unknown' | 'na') =>
    set(id, draft[id]?.status === status ? undefined : { status });

  const send = () => {
    setTried(true);
    if (missing.size || checking.length) return;
    // Numbers are typed as text; they leave as numbers.
    const kinds = new Map(questions.map((q) => [q.id, q.kind]));
    onSubmit(
      toSent(questions, draft).map((s) => {
        const v = s.value;
        return kinds.get(s.question) === 'number' && v && 'value' in v
          ? { ...s, value: { value: Number(v.value) } }
          : s;
      }),
    );
  };

  const text = (id: string) => {
    const v = draft[id]?.value;
    return v && 'value' in v ? String(v.value) : '';
  };
  const place = (id: string): Place => places[id] ?? { lat: '', lon: '', address: '' };
  const setPlace = (id: string, next: Place) => {
    setPlaces((p) => ({ ...p, [id]: next }));
    const lat = Number(next.lat);
    const lon = Number(next.lon);
    if (next.lat && next.lon && !Number.isNaN(lat) && !Number.isNaN(lon))
      put(id, { lat, lon, ...(next.address ? { address: next.address } : {}) });
    else set(id, undefined);
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className="grid gap-6"
    >
      {shown.map((q) => {
        const status = draft[q.id]?.status;
        const off = status === 'unknown' || status === 'na';
        const options = optionsOf(q, locale);
        return (
          <fieldset
            key={q.id}
            className={cn(
              'grid gap-3 rounded-md border p-4',
              q.critical ? 'border-danger-fg bg-danger-bg/30' : 'border-line',
            )}
          >
            <Field
              label={labelOf(q, locale)}
              required={q.required}
              error={tried && missing.has(q.id) ? { message: 'required' } : undefined}
            >
              {q.kind === 'text' && (
                <TextArea
                  disabled={off}
                  value={text(q.id)}
                  onChange={(e) => put(q.id, { value: e.target.value })}
                />
              )}
              {q.kind === 'number' && (
                <DecimalInput disabled={off} value={text(q.id)} onChange={(v) => put(q.id, { value: v })} />
              )}
              {q.kind === 'date' && (
                <DateInput disabled={off} value={text(q.id)} onChange={(v) => put(q.id, { value: v })} />
              )}
              {q.kind === 'boolean' && (
                <Segmented
                  label={labelOf(q, locale)}
                  disabled={off}
                  value={
                    (draft[q.id]?.value as { value?: boolean } | undefined)?.value === undefined
                      ? ''
                      : String((draft[q.id]?.value as { value: boolean }).value)
                  }
                  onChange={(v) => put(q.id, { value: v === 'true' })}
                  options={[
                    { value: 'true', label: t('yes') },
                    { value: 'false', label: t('no') },
                  ]}
                />
              )}
              {q.kind === 'choice' &&
                (options.length <= 4 ? (
                  <Segmented
                    label={labelOf(q, locale)}
                    disabled={off}
                    value={(draft[q.id]?.value as { code?: string } | undefined)?.code ?? ''}
                    onChange={(code) => put(q.id, { code })}
                    options={options}
                  />
                ) : (
                  <Select
                    disabled={off}
                    value={(draft[q.id]?.value as { code?: string } | undefined)?.code ?? ''}
                    onChange={(code) => put(q.id, { code })}
                    options={options}
                  />
                ))}
              {q.kind === 'location' && (
                <div className="grid gap-2 md:grid-cols-3">
                  <DecimalInput
                    disabled={off}
                    placeholder={t('lat')}
                    value={place(q.id).lat}
                    onChange={(lat) => setPlace(q.id, { ...place(q.id), lat })}
                  />
                  <DecimalInput
                    disabled={off}
                    placeholder={t('lon')}
                    value={place(q.id).lon}
                    onChange={(lon) => setPlace(q.id, { ...place(q.id), lon })}
                  />
                  <TextInput
                    disabled={off}
                    placeholder={t('address')}
                    value={place(q.id).address}
                    onChange={(e) => setPlace(q.id, { ...place(q.id), address: e.target.value })}
                  />
                </div>
              )}
              {q.kind === 'photo' && (
                <EvidencePicker
                  label={labelOf(q, locale)}
                  purpose={purpose}
                  value={(draft[q.id]?.value as { asset_ids?: string[] } | undefined)?.asset_ids ?? []}
                  onChange={(asset_ids) => put(q.id, { asset_ids })}
                  onBusyChange={(b) =>
                    setChecking((c) =>
                      b ? (c.includes(q.id) ? c : [...c, q.id]) : c.filter((x) => x !== q.id),
                    )
                  }
                />
              )}
            </Field>
            <div className="flex flex-wrap items-center gap-2">
              {q.critical && <ToneBadge tone="danger">{t('critical')}</ToneBadge>}
              <Button
                size="sm"
                variant="quiet"
                aria-pressed={status === 'unknown'}
                onClick={() => flag(q.id, 'unknown')}
              >
                {t('unknown')}
              </Button>
              <Button
                size="sm"
                variant="quiet"
                aria-pressed={status === 'na'}
                onClick={() => flag(q.id, 'na')}
              >
                {t('na')}
              </Button>
            </div>
          </fieldset>
        );
      })}
      <div>
        <Button
          type="submit"
          variant={quiet ? 'secondary' : 'primary'}
          busy={busy}
          disabled={checking.length > 0}
        >
          {submit}
        </Button>
      </div>
    </form>
  );
}
