'use client';

import { useQuery } from '@tanstack/react-query';
import { Ellipsis } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { z } from 'zod';
import { useWord } from '@/shared/i18n/word';
import { Adding } from '@/shared/ui/adding';
import { Button } from '@/shared/ui/button';
import { Checkbox, Select, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { applyProblem, useZodForm } from '@/shared/ui/form';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { useToast } from '@/shared/ui/toast';
import { type Lookup, lookupsQuery, useArchive, useCreateLookup, useMerge, useRelabel } from '../api';
import { familiesOf, tree } from '../rules';

const labelOf = (o: Lookup, locale: string) => (locale === 'ar' ? o.label_ar : o.label_en) || o.label_en;

const schema = z.object({
  family: z.string().trim().min(1, 'required'),
  code: z.string().trim().min(1, 'required'),
  parent: z.string(),
  label_en: z.string().trim().min(1, 'required'),
  label_ar: z.string().trim().min(1, 'required'),
  active: z.boolean(),
});

function AddOption({ family, options }: { family: string; options: Lookup[] }) {
  const t = useTranslations('catalog.lists');
  const toast = useToast();
  const create = useCreateLookup();
  const form = useZodForm(schema, { family, code: '', parent: '', label_en: '', label_ar: '', active: true });
  const e = form.formState.errors;
  return (
    <Adding label={t('add')}>
      {(close) => (
        <div className="grid gap-4">
          <form
            noValidate
            className="grid gap-4 md:grid-cols-2"
            onSubmit={form.handleSubmit((v) =>
              create.mutate(
                { ...v, parent: v.parent || undefined },
                {
                  onSuccess: () => {
                    close();
                    toast(t('saved'));
                    form.reset({
                      family: v.family,
                      code: '',
                      parent: '',
                      label_en: '',
                      label_ar: '',
                      active: true,
                    });
                  },
                  onError: (p) => applyProblem(form, p),
                },
              ),
            )}
          >
            <Field label={t('family')} required error={e.family}>
              <TextInput dir="ltr" {...form.register('family')} />
            </Field>
            <Field label={t('code')} required error={e.code}>
              <TextInput dir="ltr" {...form.register('code')} />
            </Field>
            <Field label={t('en')} required error={e.label_en}>
              <TextInput dir="ltr" {...form.register('label_en')} />
            </Field>
            <Field label={t('ar')} required error={e.label_ar}>
              <TextInput dir="rtl" {...form.register('label_ar')} />
            </Field>
            <Field label={t('parent')}>
              <Controller
                control={form.control}
                name="parent"
                render={({ field }) => (
                  <Select
                    {...field}
                    placeholder={t('noParent')}
                    options={options.map((o) => ({ value: o.id, label: o.label_en }))}
                  />
                )}
              />
            </Field>
            <Field label={t('active')}>
              <Controller
                control={form.control}
                name="active"
                render={({ field }) => (
                  <Checkbox label={t('active')} checked={field.value} onChange={field.onChange} />
                )}
              />
            </Field>
            <div>
              <Button type="submit" variant="primary" busy={create.isPending}>
                {t('save')}
              </Button>
            </div>
          </form>
        </div>
      )}
    </Adding>
  );
}

function Relabel({ option, onClose }: { option: Lookup; onClose: () => void }) {
  const t = useTranslations('catalog.lists');
  const toast = useToast();
  const relabel = useRelabel(option);
  const [en, setEn] = useState(option.label_en);
  const [ar, setAr] = useState(option.label_ar);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('edit')}
      facts={[
        { label: t('code'), value: option.code },
        { label: 'v', value: option.version },
      ]}
      confirm={t('saveLabels')}
      command={relabel}
      input={() => ({ label_en: en.trim(), label_ar: ar.trim() })}
      ready={!!en.trim() && !!ar.trim()}
      onDone={() => toast(t('labelsSaved'))}
    >
      <Field label={t('en')} required error={en.trim() ? undefined : { message: 'required' }}>
        <TextInput dir="ltr" value={en} onChange={(e) => setEn(e.target.value)} />
      </Field>
      <Field label={t('ar')} required error={ar.trim() ? undefined : { message: 'required' }}>
        <TextInput dir="rtl" value={ar} onChange={(e) => setAr(e.target.value)} />
      </Field>
    </Decision>
  );
}

/** Both options are named before anything runs, and the dialog says what happens to what used the merged one. */
function Merge({ option, siblings, onClose }: { option: Lookup; siblings: Lookup[]; onClose: () => void }) {
  const t = useTranslations('catalog.lists');
  const locale = useLocale();
  const toast = useToast();
  const merge = useMerge(option);
  const choices = siblings.filter((s) => s.id !== option.id);
  const [survivor, setSurvivor] = useState('');
  const kept = choices.find((c) => c.id === survivor);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('mergeTitle', { from: labelOf(option, locale) })}
      facts={[
        { label: t('mergeFacts'), value: `${labelOf(option, locale)} (${option.code})` },
        { label: t('keeps'), value: kept ? `${labelOf(kept, locale)} (${kept.code})` : '—' },
      ]}
      confirm={t('merge')}
      danger
      reason={{ label: t('reason'), required: true }}
      command={merge}
      input={(reason) => ({ survivor, reason })}
      ready={!!survivor}
      onDone={() => toast(t('merged'))}
    >
      <Field label={t('survivor')} hint={choices.length ? t('mergeHelp') : t('mergeNone')} required>
        <Select
          value={survivor}
          onChange={setSurvivor}
          disabled={!choices.length}
          options={choices.map((c) => ({ value: c.id, label: `${labelOf(c, locale)} (${c.code})` }))}
        />
      </Field>
    </Decision>
  );
}

function Archive({ option, onClose }: { option: Lookup; onClose: () => void }) {
  const t = useTranslations('catalog.lists');
  const locale = useLocale();
  const toast = useToast();
  const archive = useArchive(option);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('archiveTitle', { label: labelOf(option, locale) })}
      facts={[
        { label: t('code'), value: option.code },
        { label: 'v', value: option.version },
      ]}
      confirm={t('archive')}
      danger
      reason={{ label: t('reason'), required: true }}
      command={archive}
      input={(reason) => ({ reason })}
      onDone={() => toast(t('archived'))}
    >
      <p className="text-sm text-muted">{t('archiveHelp')}</p>
    </Decision>
  );
}

export function ListsPage() {
  const word = useWord();
  const t = useTranslations('catalog.lists');
  const locale = useLocale();
  const query = useQuery(lookupsQuery());
  const [picked, setPicked] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ kind: 'relabel' | 'merge' | 'archive'; option: Lookup } | null>(
    null,
  );
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <QueryView query={query} empty={t('empty')}>
        {(page) => {
          const families = familiesOf(page.items);
          const family = picked ?? families[0]?.family ?? '';
          const options = page.items.filter((o) => o.family === family);
          return (
            <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
              <nav aria-label={t('families')} className="grid content-start gap-1">
                <h2 className="px-3 pb-1 text-sm font-semibold text-muted">{t('families')}</h2>
                {families.map((f) => (
                  <button
                    key={f.family}
                    type="button"
                    aria-current={f.family === family ? 'true' : undefined}
                    onClick={() => setPicked(f.family)}
                    className="flex h-10 items-center justify-between rounded-md px-3 text-start font-semibold hover:bg-accent-soft aria-[current=true]:bg-accent-soft"
                  >
                    <span>{word(f.family)}</span>
                    <span className="text-sm text-muted">{f.count}</span>
                  </button>
                ))}
              </nav>
              <div className="grid content-start gap-6">
                <section aria-label={t('options')} className="grid gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold">{family ? word(family) : t('pick')}</h2>
                    <AddOption key={family} family={family} options={options} />
                  </div>
                  {options.length === 0 && <p className="text-muted">{t('emptyFamily')}</p>}
                  <ul className="grid gap-1">
                    {tree(options).map(({ option, depth }) => (
                      <li
                        key={option.id}
                        style={{ marginInlineStart: depth * 24 }}
                        className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-2"
                      >
                        <span className="grid">
                          <span className="font-semibold">{labelOf(option, locale)}</span>
                          <span className="text-sm text-muted" dir="ltr">
                            {option.code}
                            {!option.active && ` · ${t('inactive')}`}
                          </span>
                        </span>
                        <DropdownMenu.Root>
                          <DropdownMenu.Trigger asChild>
                            <Button size="sm" aria-label={t('actions', { label: labelOf(option, locale) })}>
                              <Ellipsis aria-hidden className="size-4" />
                            </Button>
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content
                              align="end"
                              className="z-50 min-w-44 rounded-md border border-line bg-raised p-1 shadow-float"
                            >
                              {(['relabel', 'merge', 'archive'] as const).map((kind) => (
                                <DropdownMenu.Item
                                  key={kind}
                                  onSelect={() => setDialog({ kind, option })}
                                  className="flex h-10 cursor-pointer items-center rounded-sm px-3 text-sm font-semibold outline-none data-highlighted:bg-accent-soft"
                                >
                                  {t(kind === 'relabel' ? 'edit' : kind)}
                                </DropdownMenu.Item>
                              ))}
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu.Root>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
              {dialog?.kind === 'relabel' && (
                <Relabel option={dialog.option} onClose={() => setDialog(null)} />
              )}
              {dialog?.kind === 'merge' && (
                <Merge option={dialog.option} siblings={options} onClose={() => setDialog(null)} />
              )}
              {dialog?.kind === 'archive' && (
                <Archive option={dialog.option} onClose={() => setDialog(null)} />
              )}
            </div>
          );
        }}
      </QueryView>
    </div>
  );
}
