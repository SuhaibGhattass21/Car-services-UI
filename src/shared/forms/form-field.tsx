'use client';

import { useQuery } from '@tanstack/react-query';
import { CircleCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Sent } from '@/domain/questions';
import { api, unwrap } from '@/shared/api/client';
import type { RecordOf } from '@/shared/api/types';
import { useCommand } from '@/shared/api/use-command';
import { useProblemText } from '@/shared/i18n/problem';
import { useWord } from '@/shared/i18n/word';
import { recordLists, recordsQuery } from '@/shared/pickers/api';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Select, TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { DynamicForm } from './dynamic-form';
import { filledFormQuery, sheetQuery } from './filled-form';

type Kind = RecordOf<'template'>['kind'];

/** The published forms of one kind that this person may fill. Empty when the server does not let them browse. */
export function useSheets(kind: Kind) {
  const roles = useSession().roles;
  const may = roles.includes('SA') || recordLists.form.readers.some((r) => roles.includes(r));
  const { data } = useQuery({ ...recordsQuery('form', { state: 'published' }), enabled: may });
  return ((data?.items ?? []) as RecordOf<'template'>[]).filter((x) => x.kind === kind);
}

const useSaveForm = () =>
  useCommand(
    (body: { template: string; work: string; answers: Sent[]; captured: string }, headers) =>
      unwrap(api.POST('/forms', { params: { header: headers }, body: body as never })),
    { refresh: [filledFormQuery('').queryKey.slice(0, 1)] },
  );

function Fill({ sheet, work, onSaved }: { sheet: string; work: string; onSaved: (id: string) => void }) {
  const t = useTranslations('dynamic');
  const words = useProblemText();
  const fields = useQuery(sheetQuery(sheet));
  const save = useSaveForm();
  // One moment for one attempt: pressing again after a lost answer must send the same body.
  const [captured] = useState(() => new Date().toISOString());
  if (!fields.data) return null;
  return (
    <div className="fade grid gap-3 rounded-md border border-line p-4">
      <DynamicForm
        questions={fields.data.items}
        submit={t('saveAnswers')}
        quiet
        busy={save.isPending}
        onSubmit={(answers) =>
          save.mutate({ template: sheet, work, answers, captured }, { onSuccess: (r) => onSaved(r.id) })
        }
      />
      {save.error && (
        <p role="alert" className="text-sm text-danger-fg">
          {words(save.error)}
        </p>
      )}
    </div>
  );
}

/**
 * A command that needs a filled form: the person answers the questions right here and the saved form is attached. Someone
 * who may not browse the forms still has the field for its number.
 */
export function FormField({
  kind,
  work,
  label,
  value,
  onChange,
}: {
  kind: Kind;
  work: string;
  label: string;
  value: string;
  onChange: (submission: string) => void;
}) {
  const t = useTranslations('dynamic');
  const word = useWord();
  const sheets = useSheets(kind);
  const [picked, setPicked] = useState('');
  const sheet = sheets.length === 1 ? sheets[0]!.id : picked;
  if (!sheets.length)
    return (
      <Field label={label} required>
        <TextInput dir="ltr" value={value} onChange={(e) => onChange(e.target.value)} />
      </Field>
    );
  if (value)
    return (
      <p
        role="status"
        className="flex flex-wrap items-center gap-2 rounded-md bg-success-bg px-4 py-2 font-semibold text-success-fg"
      >
        <CircleCheck aria-hidden className="size-5" />
        <span className="flex-1">
          {label}: {t('saved')}
        </span>
        <Button size="sm" variant="quiet" onClick={() => onChange('')}>
          {t('again')}
        </Button>
      </p>
    );
  return (
    <div className="grid gap-3">
      {sheets.length > 1 && (
        <Field label={label} required>
          <Select
            value={picked}
            onChange={setPicked}
            options={sheets.map((s) => ({ value: s.id, label: word(s.code) }))}
          />
        </Field>
      )}
      {sheets.length === 1 && <h3 className="font-semibold">{label}</h3>}
      {sheet && <Fill key={sheet} sheet={sheet} work={work} onSaved={onChange} />}
    </div>
  );
}
