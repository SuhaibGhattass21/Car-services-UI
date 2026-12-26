'use client';

import { CircleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createContext, type ReactNode, useContext, useId } from 'react';
import { cn } from '@/shared/lib/cn';

const known = ['required', 'invalid', 'money', 'phone', 'date', 'dateTime', 'mismatch'] as const;

interface FieldWiring {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
  'aria-required'?: true;
}
const Wiring = createContext<FieldWiring>({});

/** What a control takes from its Field: id, aria-describedby, aria-invalid. Outside a Field it takes nothing. */
export const useFieldWiring = () => useContext(Wiring);

/** `message` is a key of `form.errors` (a zod message such as 'required'). Anything unknown reads "not valid". */
export interface FieldIssue {
  message?: string;
}

/** Label above, control, then one line: the error if there is one, otherwise the hint. Never floats, never hides. */
export function Field({
  label,
  hint,
  error,
  required,
  filter,
  children,
}: {
  label: string;
  hint?: string;
  error?: FieldIssue;
  required?: boolean;
  /** Narrows the list below it: never "optional", and only as wide as its words need. */
  filter?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations('form');
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const shown = error ? t(`errors.${known.find((k) => k === error.message) ?? 'invalid'}`) : null;
  const describedBy = shown ? errorId : hint ? hintId : undefined;
  return (
    <div className={cn('grid content-start gap-1.5', filter && 'md:w-72')}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
        {!required && !filter && <span className="ms-2 font-normal text-muted">{t('optional')}</span>}
      </label>
      <Wiring.Provider
        value={{
          id,
          'aria-describedby': describedBy,
          'aria-invalid': shown ? true : undefined,
          'aria-required': required ? true : undefined,
        }}
      >
        {children}
      </Wiring.Provider>
      {shown ? (
        <p id={errorId} className="flex items-start gap-1.5 text-sm text-danger-fg">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {shown}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
