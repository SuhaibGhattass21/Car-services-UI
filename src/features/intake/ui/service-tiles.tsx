'use client';

import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { nameQuery } from '@/shared/names/api';
import { cn } from '@/shared/lib/cn';
import { Photo } from '@/shared/ui/picture';

interface Service {
  id: string;
  label_en: string;
  label_ar: string;
}

function Tile({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  const { data } = useQuery(nameQuery(id));
  return (
    <label
      className={cn(
        'flex min-h-16 cursor-pointer items-center gap-3 rounded-md border bg-surface p-2 pe-3 transition-colors duration-(--quick) hover:border-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand',
        checked ? 'border-brand bg-accent-soft' : 'border-line',
      )}
    >
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <Photo src={data?.photo} className="size-12 rounded-sm" />
      <span className="min-w-0 flex-1 font-semibold">{label}</span>
      <span
        aria-hidden
        className={cn(
          'grid size-6 shrink-0 place-items-center rounded-full border',
          checked ? 'pop border-action bg-action text-on-action' : 'border-line-strong',
        )}
      >
        {checked && <Check className="size-4" />}
      </span>
    </label>
  );
}

/** The services as pictures to press. Under each is a plain checkbox, so keyboards and screen readers see a list. */
export function ServiceTiles({
  services,
  picked,
  onChange,
}: {
  services: Service[];
  picked: string[];
  onChange: (picked: string[]) => void;
}) {
  const t = useTranslations('intake.emergency');
  const locale = useLocale();
  if (!services.length) return <p className="text-sm text-muted">{t('servicesEmpty')}</p>;
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {services.map((s) => (
        <Tile
          key={s.id}
          id={s.id}
          label={locale === 'ar' ? s.label_ar : s.label_en}
          checked={picked.includes(s.id)}
          onChange={(on) => onChange(on ? [...picked, s.id] : picked.filter((x) => x !== s.id))}
        />
      ))}
    </div>
  );
}
