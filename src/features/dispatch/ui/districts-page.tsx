'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { type Boundary, type BoundaryProblem, readBoundary, vertexCount } from '@/domain/geo';
import { Map as DistrictMap, type MapShape } from '@/shared/map/map';
import { Allow } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { districtsQuery, useCreateDistrict } from '../api';

function Upload({ onPreview }: { onPreview: (b: Boundary | null) => void }) {
  const t = useTranslations('districts');
  const toast = useToast();
  const create = useCreateDistrict();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [boundary, setBoundary] = useState<Boundary | null>(null);
  const [problem, setProblem] = useState<BoundaryProblem | null>(null);
  const [tried, setTried] = useState(false);
  const bad = (x: string) => (tried && !x.trim() ? { message: 'required' } : undefined);
  const read = async (file: File | undefined) => {
    setProblem(null);
    setBoundary(null);
    onPreview(null);
    if (!file) return;
    const result = readBoundary(await file.text());
    if (!result.ok) return setProblem(result.problem);
    setBoundary(result.boundary);
    onPreview(result.boundary);
  };
  return (
    <Section title={t('upload')}>
      <p className="text-sm text-muted">{t('uploadHelp')}</p>
      <form
        noValidate
        className="grid gap-3 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!code.trim() || !name.trim() || !boundary) return;
          create.mutate(
            {
              code: code.trim(),
              name: name.trim(),
              boundary: boundary as { type: 'Polygon'; coordinates: number[][][] },
              active: true,
            },
            {
              onSuccess: () => {
                toast(t('saved'));
                setCode('');
                setName('');
                setBoundary(null);
                onPreview(null);
                setTried(false);
              },
            },
          );
        }}
      >
        <Field label={t('code')} required error={bad(code)} hint={t('replaceHelp')}>
          <TextInput dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} />
        </Field>
        <Field label={t('name')} required error={bad(name)}>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <div className="md:col-span-2">
          <Field
            label={t('file')}
            required
            error={problem || (tried && !boundary) ? { message: 'invalid' } : undefined}
          >
            <TextInput
              type="file"
              accept=".geojson,.json,application/geo+json,application/json"
              className="py-2"
              onChange={(e) => void read(e.target.files?.[0])}
            />
          </Field>
          {problem && (
            <p role="alert" className="mt-2 text-sm text-danger-fg">
              {t(`problem.${problem}`)}
            </p>
          )}
        </div>
        <div className="md:col-span-2">
          <Allow roles={['SA']}>
            <Button type="submit" variant="primary" busy={create.isPending} disabled={!boundary}>
              {t('save')}
            </Button>
          </Allow>
        </div>
      </form>
    </Section>
  );
}

export function DistrictsPage() {
  const t = useTranslations('districts');
  const query = useQuery(districtsQuery());
  const [preview, setPreview] = useState<Boundary | null>(null);
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <QueryView query={query} empty={t('empty')}>
        {(page) => {
          const shapes: MapShape[] = [
            ...page.items.map((d) => ({ id: d.id, boundary: d.boundary as Boundary })),
            ...(preview ? [{ id: 'preview', boundary: preview, kind: 'preview' as const }] : []),
          ];
          return (
            <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
              <DistrictMap shapes={shapes} label={t('map')} />
              <ul aria-label={t('list')} className="grid content-start gap-2">
                {page.items.map((d) => (
                  <li key={d.id} className="grid gap-1 rounded-md border border-line bg-surface p-3">
                    <span className="flex items-center justify-between gap-2 font-semibold">
                      {d.name}
                      <ToneBadge tone={d.active ? 'success' : 'neutral'}>
                        {d.active ? t('active') : t('inactive')}
                      </ToneBadge>
                    </span>
                    <span className="text-sm text-muted" dir="ltr">
                      {d.code}
                    </span>
                    <span className="text-sm text-muted">
                      {t('points', { count: vertexCount(d.boundary as Boundary) })}
                    </span>
                  </li>
                ))}
                {preview && (
                  <li className="rounded-md border-2 border-dashed border-action p-3 text-sm">
                    {t('preview')}: {t('points', { count: vertexCount(preview) })}
                  </li>
                )}
              </ul>
            </div>
          );
        }}
      </QueryView>
      <Upload onPreview={setPreview} />
    </div>
  );
}
