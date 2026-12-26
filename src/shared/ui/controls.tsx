'use client';

import { Check, ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Checkbox as RadixCheckbox, RadioGroup, Switch as RadixSwitch } from 'radix-ui';
import {
  type ChangeEvent,
  type ComponentProps,
  type KeyboardEvent,
  type Ref,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '@/shared/lib/cn';
import { toE164, toLatinDigits } from '@/shared/lib/phone';
import { cairoToUtc, utcToCairo } from '@/shared/lib/time';
import { parseMoney } from '@/shared/lib/money';
import { useFieldWiring } from './field';

/** 44px, a strong border that turns teal on focus, red with an icon line (in Field) when invalid. */
const box =
  'h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-subtle ' +
  'focus-visible:border-brand focus-visible:outline-2 aria-invalid:border-danger-fg disabled:cursor-not-allowed disabled:opacity-55';

/** Props every control takes: the ones react-hook-form's `register()` or `Controller` hands over. */
interface Wired {
  name?: string;
  onBlur?: () => void;
  disabled?: boolean;
  ref?: Ref<HTMLInputElement>;
  className?: string;
  placeholder?: string;
  'aria-label'?: string;
}

export function TextInput({ className, ...rest }: ComponentProps<'input'>) {
  const wiring = useFieldWiring();
  return <input type="text" {...wiring} className={cn(box, className)} {...rest} />;
}

export function TextArea({ className, ...rest }: ComponentProps<'textarea'>) {
  const wiring = useFieldWiring();
  return <textarea rows={4} {...wiring} className={cn(box, 'h-auto min-h-24 py-2', className)} {...rest} />;
}

/** Quantities and rates: a decimal string, as the API sends them. Digits typed on an Arabic keyboard become Latin. */
export function DecimalInput({
  value,
  onChange,
  name,
  onBlur,
  disabled,
  ref,
  className,
  placeholder,
}: Wired & { value: string; onChange: (value: string) => void }) {
  const wiring = useFieldWiring();
  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      dir="ltr"
      {...wiring}
      name={name}
      onBlur={onBlur}
      disabled={disabled}
      placeholder={placeholder}
      ref={ref}
      className={cn(box, 'text-start', className)}
      value={value}
      onChange={(e) => {
        const next = toLatinDigits(e.target.value).replace('٫', '.');
        if (/^\d*\.?\d*$/.test(next)) onChange(next);
      }}
    />
  );
}

/** Typed in pounds ("1,250.5"), held as integer minor units (125050). A third decimal is not accepted. */
export function MoneyInput({
  value,
  onChange,
  name,
  onBlur,
  disabled,
  ref,
  className,
  placeholder,
}: Wired & { value: number | null; onChange: (minor: number | null) => void }) {
  const wiring = useFieldWiring();
  const [text, setText] = useState(() => minorToText(value));
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (parseMoney(text) !== value) setText(minorToText(value));
  }
  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      dir="ltr"
      {...wiring}
      name={name}
      onBlur={onBlur}
      disabled={disabled}
      placeholder={placeholder}
      ref={ref}
      className={cn(box, 'text-start', className)}
      value={text}
      onChange={(e) => {
        const next = toLatinDigits(e.target.value).replace('٫', '.');
        if (!/^[\d,]*\.?\d{0,2}$/.test(next)) return;
        setText(next);
        onChange(next === '' ? null : parseMoney(next));
      }}
    />
  );
}
const minorToText = (minor: number | null) => {
  if (minor === null) return '';
  const digits = String(minor).padStart(3, '0');
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
};

/** Egyptian numbers as people write them (01…, +20…), sent as E.164. `null` while it is not a number we can send. */
export function PhoneInput({
  value,
  onChange,
  name,
  onBlur,
  disabled,
  ref,
  className,
  placeholder,
}: Wired & { value: string | null; onChange: (e164: string | null) => void }) {
  const wiring = useFieldWiring();
  const [text, setText] = useState(value ?? '');
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (toE164(text) !== value) setText(value ?? '');
  }
  return (
    <input
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      dir="ltr"
      {...wiring}
      name={name}
      onBlur={onBlur}
      disabled={disabled}
      placeholder={placeholder}
      ref={ref}
      className={cn(box, 'text-start', className)}
      value={text}
      onChange={(e) => {
        const next = toLatinDigits(e.target.value);
        setText(next);
        onChange(toE164(next));
      }}
    />
  );
}

/** A calendar day, "2026-04-24". No time zone: a day is a day. */
export function DateInput({
  value,
  onChange,
  name,
  onBlur,
  disabled,
  ref,
  className,
  placeholder,
}: Wired & { value: string; onChange: (day: string) => void }) {
  const wiring = useFieldWiring();
  return (
    <input
      type="date"
      {...wiring}
      name={name}
      onBlur={onBlur}
      disabled={disabled}
      placeholder={placeholder}
      ref={ref}
      className={cn(box, className)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** Typed and shown in Cairo time, held as a UTC instant ("2026-04-23T22:30:00.000Z"). */
export function DateTimeInput({
  value,
  onChange,
  name,
  onBlur,
  disabled,
  ref,
  className,
  placeholder,
}: Wired & { value: string | null; onChange: (utc: string | null) => void }) {
  const wiring = useFieldWiring();
  return (
    <input
      type="datetime-local"
      {...wiring}
      name={name}
      onBlur={onBlur}
      disabled={disabled}
      placeholder={placeholder}
      ref={ref}
      className={cn(box, className)}
      value={value ? utcToCairo(value) : ''}
      onChange={(e) => onChange(cairoToUtc(e.target.value))}
    />
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
  name,
  onBlur,
  disabled,
  hideLabel,
  ref,
}: Wired & {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  /** In a table row: the row already shows the words, a screen reader still hears them. */
  hideLabel?: boolean;
}) {
  const wiring = useFieldWiring();
  const own = useId();
  const { id = own, ...described } = wiring;
  return (
    <span className="flex min-h-11 items-center gap-3">
      <RadixCheckbox.Root
        id={id}
        {...described}
        name={name}
        disabled={disabled}
        checked={checked}
        onCheckedChange={(c) => onChange(c === true)}
        onBlur={onBlur}
        ref={ref as Ref<HTMLButtonElement>}
        className="grid size-6 shrink-0 place-items-center rounded-sm border border-line-strong bg-surface disabled:opacity-55 aria-invalid:border-danger-fg data-[state=checked]:border-action data-[state=checked]:bg-action data-[state=checked]:text-on-action"
      >
        <RadixCheckbox.Indicator>
          <Check aria-hidden className="size-4" />
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-base'}>
        {label}
      </label>
    </span>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  name,
  onBlur,
  disabled,
  ref,
}: Wired & { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  const wiring = useFieldWiring();
  const own = useId();
  const { id = own, ...described } = wiring;
  return (
    <span className="flex min-h-11 items-center gap-3">
      <RadixSwitch.Root
        id={id}
        {...described}
        name={name}
        disabled={disabled}
        checked={checked}
        onCheckedChange={onChange}
        onBlur={onBlur}
        ref={ref as Ref<HTMLButtonElement>}
        className="relative h-7 w-12 shrink-0 rounded-full border border-line-strong bg-sunken transition-colors duration-(--quick) disabled:opacity-55 data-[state=checked]:border-action data-[state=checked]:bg-action"
      >
        <RadixSwitch.Thumb className="block size-5 translate-x-1 rounded-full bg-ink transition-transform duration-(--quick) data-[state=checked]:translate-x-6 data-[state=checked]:bg-on-action rtl:-translate-x-1 rtl:data-[state=checked]:-translate-x-6" />
      </RadixSwitch.Root>
      <label htmlFor={id} className="text-base">
        {label}
      </label>
    </span>
  );
}

export interface Option {
  value: string;
  label: string;
  /** Second line that tells two similar entries apart (a plate, a phone, a parent). */
  hint?: string;
}

/** The platform's own select: best on a phone and in a table. Use `Combobox` past a dozen options. */
export function Select({
  value,
  onChange,
  options,
  placeholder,
  name,
  onBlur,
  disabled,
  ref,
  className,
  bare,
  'aria-label': ariaLabel,
}: Wired & { value: string; onChange: (value: string) => void; options: Option[]; bare?: boolean }) {
  const t = useTranslations('form');
  const wiring = useFieldWiring();
  return (
    <span className="relative block">
      <select
        {...wiring}
        aria-label={ariaLabel}
        name={name}
        disabled={disabled}
        onBlur={onBlur}
        ref={ref as unknown as Ref<HTMLSelectElement>}
        className={cn(box, 'appearance-none pe-10', className)}
        value={value}
        onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)}
      >
        {!bare && <option value="">{placeholder ?? t('choose')}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute inset-e-3 top-1/2 size-5 -translate-y-1/2 text-muted"
      />
    </span>
  );
}

/** Two to five visible choices, one picked. Arrow keys move and pick. */
export function Segmented({
  value,
  onChange,
  options,
  label,
  name,
  onBlur,
  disabled,
}: Wired & { value: string; onChange: (value: string) => void; options: Option[]; label?: string }) {
  const wiring = useFieldWiring();
  return (
    <RadioGroup.Root
      {...wiring}
      aria-label={label}
      name={name}
      disabled={disabled}
      value={value}
      onValueChange={onChange}
      onBlur={onBlur}
      className="inline-flex w-fit max-w-full flex-wrap gap-1 rounded-md border border-line-strong bg-sunken p-1"
    >
      {options.map((o) => (
        <RadioGroup.Item
          key={o.value}
          value={o.value}
          className="h-9 rounded-sm px-4 text-sm font-semibold text-ink transition-colors duration-(--quick) hover:bg-accent-soft data-[state=checked]:bg-action data-[state=checked]:text-on-action"
        >
          {o.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

const SHOWN = 50;

/** Typeahead over up to 500 options. Typing filters, arrows move, Enter picks, Escape closes. Shows at most 50 at once. */
export function Combobox({
  value,
  onChange,
  options,
  name,
  onBlur,
  disabled,
  ref,
  className,
  placeholder,
  free,
}: Wired & {
  value: string | null;
  onChange: (value: string | null) => void;
  options: Option[];
  /** The list only helps: what is typed is the value until it is one of the options. */
  free?: boolean;
}) {
  const t = useTranslations('form');
  const wiring = useFieldWiring();
  const list = useId();
  const picked = options.find((o) => o.value === value);
  const [text, setText] = useState(picked?.label ?? (free ? (value ?? '') : ''));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLSpanElement>(null);

  const [seen, setSeen] = useState(picked?.label);
  if (picked?.label !== seen) {
    setSeen(picked?.label);
    if (picked || !free) setText(picked?.label ?? '');
  }

  const matches = useMemo(() => {
    const q = text.trim().toLowerCase();
    const all =
      !q || text === picked?.label
        ? options
        : options.filter((o) => `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(q));
    return all;
  }, [options, text, picked?.label]);
  const visible = matches.slice(0, SHOWN);

  const pick = (o: Option) => {
    onChange(o.value);
    setText(o.label);
    setOpen(false);
  };
  const close = () => {
    setOpen(false);
    if (picked || !free) setText(picked?.label ?? '');
  };
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return setOpen(true);
      setActive((a) => Math.min(Math.max(a + (e.key === 'ArrowDown' ? 1 : -1), 0), visible.length - 1));
    } else if (e.key === 'Enter' && open && visible[active]) {
      e.preventDefault();
      pick(visible[active]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      close();
    }
  };

  return (
    <span
      ref={wrap}
      className="relative block"
      onBlur={(e) => {
        if (!wrap.current?.contains(e.relatedTarget)) {
          close();
          onBlur?.();
        }
      }}
    >
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={list}
        aria-autocomplete="list"
        aria-activedescendant={open && visible[active] ? `${list}-${active}` : undefined}
        autoComplete="off"
        {...wiring}
        name={name}
        disabled={disabled}
        placeholder={placeholder}
        ref={ref}
        className={cn(box, 'pe-10', className)}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setActive(0);
          setOpen(true);
          if (free) onChange(e.target.value);
          else if (value !== null) onChange(null);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={key}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute inset-e-3 top-1/2 size-5 -translate-y-1/2 text-muted"
      />
      {open && !(free && !visible.length) && (
        <ul
          id={list}
          role="listbox"
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-72 overflow-auto rounded-md border border-line bg-raised p-1 shadow-float"
        >
          {visible.map((o, i) => (
            <li
              key={o.value}
              id={`${list}-${i}`}
              role="option"
              aria-selected={o.value === value}
              data-active={i === active || undefined}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(o)}
              className="grid cursor-pointer rounded-sm px-3 py-2 data-active:bg-accent-soft"
            >
              <span className="text-base">{o.label}</span>
              {o.hint && <span className="text-sm text-muted">{o.hint}</span>}
            </li>
          ))}
          {!visible.length && <li className="px-3 py-2 text-sm text-muted">{t('combobox.empty')}</li>}
          {matches.length > SHOWN && (
            <li className="px-3 py-2 text-sm text-muted">{t('combobox.more', { count: SHOWN })}</li>
          )}
        </ul>
      )}
    </span>
  );
}
