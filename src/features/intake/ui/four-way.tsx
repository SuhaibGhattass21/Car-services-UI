'use client';

import { type KeyboardEvent, useId } from 'react';
import { cn } from '@/shared/lib/cn';
import { type Answer, answerKeys } from '../rules';

const order: Answer[] = ['yes', 'no', 'unknown', 'na'];
const letter: Record<Answer, string> = { yes: 'Y', no: 'N', unknown: 'U', na: 'A' };

/**
 * One risk question, four answers, one key each: Y N U A. The group is one tab stop, so a whole call can be
 * answered with Tab and four letters. Arrow keys move too, and every answer is also a plain button.
 */
export function FourWay({
  label,
  value,
  onChange,
  labels,
  error,
}: {
  label: string;
  value: Answer | undefined;
  onChange: (a: Answer) => void;
  labels: Record<Answer, string>;
  error?: boolean;
}) {
  const id = useId();
  const onKey = (e: KeyboardEvent) => {
    const hit = answerKeys[e.key.toLowerCase()];
    if (hit && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      return onChange(hit);
    }
    const at = value ? order.indexOf(value) : -1;
    const step =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? -1
          : 0;
    if (step) {
      e.preventDefault();
      onChange(order[(at + step + order.length) % order.length]!);
    }
  };
  return (
    <div className="grid gap-1.5">
      <span id={id} className="text-sm font-semibold">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={id}
        aria-invalid={error || undefined}
        tabIndex={0}
        onKeyDown={onKey}
        className={cn(
          'flex w-fit flex-wrap gap-1 rounded-md border bg-sunken p-1',
          error ? 'border-danger-fg' : 'border-line-strong',
        )}
      >
        {order.map((a) => (
          <button
            key={a}
            type="button"
            role="radio"
            aria-checked={value === a}
            tabIndex={-1}
            onClick={() => onChange(a)}
            className="h-9 rounded-sm px-3 text-sm font-semibold transition-colors duration-(--quick) hover:bg-accent-soft aria-checked:bg-action aria-checked:text-on-action"
          >
            {labels[a]} <span aria-hidden className="ltr-data text-xs opacity-70">{`(${letter[a]})`}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
