'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { api, unwrap } from '@/shared/api/client';
import { queryOptions } from '@tanstack/react-query';
import { Age, Ref } from '@/shared/ui/data';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Revisions } from './revisions';

const activeJobs = () =>
  queryOptions({
    queryKey: ['quotes', 'publish', 'jobs'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/jobs', { params: { query: { state: 'active', limit: 100 } }, signal })),
  });

/** Operations' desk: pick a job, see its revisions, publish the approved one. */
export function PublishPage() {
  const t = useTranslations('revisions');
  const jobs = useQuery(activeJobs());
  const [job, setJob] = useState<string | null>(null);
  return (
    <div className="grid gap-6">
      <PageTitle>{t('publishPage')}</PageTitle>
      <section aria-label={t('jobs')} className="grid gap-2">
        <h2 className="text-xl font-semibold">{t('jobs')}</h2>
        <QueryView query={jobs} empty={t('noJobs')}>
          {(page) => (
            <ul className="flex flex-wrap gap-2">
              {page.items.map((j) => (
                <li key={j.id}>
                  <button
                    type="button"
                    aria-pressed={job === j.id}
                    onClick={() => setJob(j.id)}
                    className="rounded-md border border-line bg-surface px-3 py-2 text-start aria-pressed:border-brand aria-pressed:bg-accent-soft"
                  >
                    <Ref>{j.ref}</Ref>{' '}
                    <span className="text-sm text-muted">
                      <Age at={j.created_at} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </section>
      {job ? <Revisions job={job} /> : <p className="text-muted">{t('pickJob')}</p>}
    </div>
  );
}
