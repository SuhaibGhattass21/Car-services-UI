'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useNames } from '@/shared/names/named';
import { useSession } from '@/shared/session';
import { Combobox } from '@/shared/ui/controls';
import { type RecordKind, recordLists, recordsQuery } from './api';

/**
 * Points a form at another record: search by its number or its car and press it. The field also takes a pasted id, so a
 * role that may not browse the list still has a way, and nobody is stopped while the list loads.
 */
export function RecordPicker({
  kind,
  value,
  onChange,
  filter,
  disabled,
}: {
  kind: RecordKind;
  value: string;
  onChange: (id: string) => void;
  /** Narrows the list on the server, for example to the diagnoses of one work order. */
  filter?: Record<string, string>;
  disabled?: boolean;
}) {
  const t = useTranslations('pickers');
  const roles = useSession().roles;
  const list = recordLists[kind];
  const may = roles.includes('SA') || list.readers.some((r) => roles.includes(r));
  const { data } = useQuery({ ...recordsQuery(kind, filter), enabled: may });
  const items = data?.items ?? [];
  const nameOf = useNames(items.map((r) => r.id));
  return (
    <Combobox
      free
      value={value}
      onChange={(v) => onChange(v ?? '')}
      disabled={disabled}
      placeholder={may ? t('search') : t('paste')}
      options={items.map((r) => {
        const name = nameOf(r.id);
        return { value: r.id, label: r.ref && !name.includes(r.ref) ? `${r.ref} · ${name}` : name };
      })}
    />
  );
}
