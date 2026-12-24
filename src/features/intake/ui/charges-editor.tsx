'use client';

import { Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { MoneyInput, TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import type { Charge } from '../api';

export interface Row {
  description: string;
  amount: number | null;
}
export const toCharges = (rows: Row[]): Charge[] =>
  rows
    .filter((r) => r.description.trim() || r.amount !== null)
    .map((r) => ({ description: r.description.trim(), amount: r.amount ?? 0 }));
export const rowsOk = (rows: Row[]) =>
  rows.every(
    (r) => (!r.description.trim() && r.amount === null) || (r.description.trim() && r.amount !== null),
  );

/** The items of a charge. An empty list is a valid, zero charge. Nothing is added up here: the server totals it. */
export function ChargesEditor({ rows, onChange }: { rows: Row[]; onChange: (rows: Row[]) => void }) {
  const t = useTranslations('fees');
  return (
    <div className="grid gap-3">
      {rows.length === 0 && <p className="text-sm text-muted">{t('noItems')}</p>}
      {rows.map((r, i) => (
        <div key={i} className="sm:grid-cols-[1fr_12rem_auto] grid items-end gap-3">
          <Field label={`${t('description')} ${i + 1}`}>
            <TextInput
              value={r.description}
              onChange={(e) =>
                onChange(rows.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))
              }
            />
          </Field>
          <Field label={`${t('amount')} ${i + 1}`}>
            <MoneyInput
              value={r.amount}
              onChange={(amount) => onChange(rows.map((x, j) => (j === i ? { ...x, amount } : x)))}
            />
          </Field>
          <Button
            size="sm"
            variant="quiet"
            aria-label={t('removeItem', { n: i + 1 })}
            onClick={() => onChange(rows.filter((_, j) => j !== i))}
          >
            <Trash2 aria-hidden className="size-4" />
          </Button>
        </div>
      ))}
      <div>
        <Button size="sm" onClick={() => onChange([...rows, { description: '', amount: null }])}>
          {t('addItem')}
        </Button>
      </div>
    </div>
  );
}
