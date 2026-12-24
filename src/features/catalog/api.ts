import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type Lookup = RecordOf<'lookup'>;

export const lookupKeys = { all: ['lookups'] as const };

/** SA reads every option of every family; the list has no family filter, so families are grouped in the browser (Q21). */
export const lookupsQuery = () =>
  queryOptions({
    queryKey: [...lookupKeys.all, 'all'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/lookups', { params: { query: { limit: 500 } }, signal })),
  });

export interface LookupInput {
  family: string;
  code: string;
  parent?: string;
  label_en: string;
  label_ar: string;
  active: boolean;
}

export const useCreateLookup = () =>
  useCommand(
    (body: LookupInput, headers) => unwrap(api.POST('/lookups', { params: { header: headers }, body })),
    {
      refresh: [lookupKeys.all, ['reference']],
    },
  );

/** Labels are edited through the allow-listed metadata operation. */
export const useRelabel = (option: Pick<Lookup, 'id' | 'version'>) =>
  useCommand(
    (changes: { label_en: string; label_ar: string }, headers) =>
      unwrap(
        api.PATCH('/records/{id}/metadata', {
          params: { path: { id: option.id }, header: { ...headers, ...ifMatch(option.version) } },
          body: { target_type: 'lookup', changes },
        }),
      ),
    { refresh: [lookupKeys.all, ['reference']] },
  );

export const useMerge = (option: Pick<Lookup, 'id' | 'family'>) =>
  useCommand(
    (body: { survivor: string; reason: string }, headers) =>
      unwrap(
        api.POST('/references/{id}/merge', {
          params: { path: { id: option.id }, header: headers },
          body: { family: option.family, ...body },
        }),
      ),
    { refresh: [lookupKeys.all, ['reference']] },
  );

export const useArchive = (option: Pick<Lookup, 'id'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/records/{id}/archive', {
          params: { path: { id: option.id }, header: headers },
          body: { target_type: 'lookup', ...body },
        }),
      ),
    { refresh: [lookupKeys.all, ['reference']] },
  );

export type Template = RecordOf<'template'>;
export type Question = RecordOf<'question'>;

export const templateKeys = { all: ['templates'] as const };

export const templatesQuery = (state?: Template['state'], key: string = state ?? '') =>
  queryOptions({
    queryKey: [...templateKeys.all, 'list', key] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/templates', { params: { query: { state, limit: 100 } }, signal })),
  });

export const templateQuery = (id: string) =>
  queryOptions({
    queryKey: [...templateKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/templates/{id}', { params: { path: { id } }, signal })),
  });

export const questionsQuery = (template: string) =>
  queryOptions({
    queryKey: ['questions', template] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/questions', { params: { query: { template, limit: 500 } }, signal })),
  });

export const useCreateTemplate = () =>
  useCommand(
    (
      body: { kind: Template['kind']; code: string; revision: number; rules: Record<string, unknown> },
      headers,
    ) => unwrap(api.POST('/templates', { params: { header: headers }, body })),
    { refresh: [templateKeys.all] },
  );

export interface QuestionInput {
  template: string;
  code: string;
  position: number;
  label_en: string;
  label_ar: string;
  kind: Question['kind'];
  required: boolean;
  critical: boolean;
  /** `options:a`: a list of codes. */
  options?: string[];
  condition?: Record<string, unknown>;
}

export const useAddQuestion = () =>
  useCommand(
    (body: QuestionInput, headers) => unwrap(api.POST('/questions', { params: { header: headers }, body })),
    {
      refresh: [['questions']],
    },
  );

export const usePublish = (template: Pick<Template, 'id' | 'version'>) =>
  useCommand(
    (_: void, headers) =>
      unwrap(
        api.POST('/templates/{id}/publish', {
          params: { path: { id: template.id }, header: { ...headers, ...ifMatch(template.version) } },
        }),
      ),
    { refresh: [templateKeys.all, ['questions']] },
  );

export const useRetire = (template: Pick<Template, 'id' | 'version'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/templates/{id}/retire', {
          params: { path: { id: template.id }, header: { ...headers, ...ifMatch(template.version) } },
          body,
        }),
      ),
    { refresh: [templateKeys.all] },
  );

/**
 * A published revision is never edited. A new revision is a new draft with the next number, the same rules and
 * copies of the questions; conditions are re-pointed at the copies. The old revision stays exactly as it was (R-21).
 */
export const useNewRevision = (from: Template, questions: Question[]) =>
  useCommand(
    async (_: void, headers) => {
      const step = (n: number) => ({ 'Idempotency-Key': `${headers['Idempotency-Key']}-${n}` });
      const made = await unwrap(
        api.POST('/templates', {
          params: { header: step(0) },
          body: {
            kind: from.kind,
            code: from.code,
            revision: from.revision + 1,
            rules: (from.rules ?? {}) as Record<string, unknown>,
          },
        }),
      );
      const ids = new Map<string, string>();
      const ordered = [...questions].sort((a, b) => a.position - b.position);
      for (const [i, q] of ordered.entries()) {
        const condition = q.condition as { question?: string } | undefined;
        const r = await unwrap(
          api.POST('/questions', {
            params: { header: step(i + 1) },
            body: {
              template: made.id,
              code: q.code,
              position: q.position,
              label_en: q.label_en,
              label_ar: q.label_ar,
              kind: q.kind,
              required: q.required,
              critical: q.critical,
              options: Array.isArray(q.options) ? (q.options as string[]) : undefined,
              condition: (condition?.question
                ? { ...condition, question: ids.get(condition.question) ?? condition.question }
                : q.condition) as Record<string, unknown> | undefined,
            },
          }),
        );
        ids.set(q.id, r.id);
      }
      return made;
    },
    { refresh: [templateKeys.all, ['questions']] },
  );

export type Policy = RecordOf<'policy'>;
export const policyKeys = { all: ['policies'] as const };

export const policiesQuery = () =>
  queryOptions({
    queryKey: [...policyKeys.all, 'list'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/policies', { params: { query: { limit: 500 } }, signal })),
  });

export const policyQuery = (id: string) =>
  queryOptions({
    queryKey: [...policyKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/policies/{id}', { params: { path: { id } }, signal })),
  });

export const useCreatePolicy = () =>
  useCommand(
    (
      body: {
        family: string;
        scope: string;
        revision: number;
        values: Record<string, unknown>;
        effective_at?: string;
      },
      headers,
    ) => unwrap(api.POST('/policies', { params: { header: headers }, body })),
    { refresh: [policyKeys.all] },
  );

export const useApprovePolicy = (p: Pick<Policy, 'id' | 'version'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/policies/{id}/approve', {
          params: { path: { id: p.id }, header: { ...headers, ...ifMatch(p.version) } },
          body,
        }),
      ),
    { refresh: [policyKeys.all] },
  );

export const useRetirePolicy = (p: Pick<Policy, 'id' | 'version'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/policies/{id}/retire', {
          params: { path: { id: p.id }, header: { ...headers, ...ifMatch(p.version) } },
          body,
        }),
      ),
    { refresh: [policyKeys.all] },
  );

export type Service = RecordOf<'service'>;
export type Eligibility = RecordOf<'eligibility'>;
export type BundleItem = RecordOf<'bundle_item'>;
export const serviceKeys = { all: ['services'] as const };

export const servicesQuery = () =>
  queryOptions({
    queryKey: [...serviceKeys.all, 'list'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/services', { params: { query: { limit: 200 } }, signal })),
  });
export const serviceQuery = (id: string) =>
  queryOptions({
    queryKey: [...serviceKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/services/{id}', { params: { path: { id } }, signal })),
  });
export const eligibilitiesQuery = (service: string) =>
  queryOptions({
    queryKey: ['eligibilities', service] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/eligibilities', { params: { query: { service, limit: 200 } }, signal })),
  });
export const bundleItemsQuery = (service: string) =>
  queryOptions({
    queryKey: ['bundle-items', service] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/bundle-items', { params: { query: { service, limit: 200 } }, signal })),
  });

export type ServiceInput = Omit<Service, 'id' | 'version' | 'created_at' | 'updated_at' | 'active'>;
export const useCreateService = () =>
  useCommand(
    (body: ServiceInput, headers) =>
      unwrap(api.POST('/services', { params: { header: headers }, body: body as never })),
    {
      refresh: [serviceKeys.all],
    },
  );
export const useActivateService = (s: Pick<Service, 'id' | 'version'>) =>
  useCommand(
    (_: void, headers) =>
      unwrap(
        api.POST('/services/{id}/activate', {
          params: { path: { id: s.id }, header: { ...headers, ...ifMatch(s.version) } },
        }),
      ),
    { refresh: [serviceKeys.all] },
  );
export const useRetireService = (s: Pick<Service, 'id' | 'version'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/services/{id}/retire', {
          params: { path: { id: s.id }, header: { ...headers, ...ifMatch(s.version) } },
          body,
        }),
      ),
    { refresh: [serviceKeys.all] },
  );
export const useAddEligibility = () =>
  useCommand(
    (
      body: { service: string; make: string; model?: string; from_year?: number; to_year?: number },
      headers,
    ) => unwrap(api.POST('/eligibilities', { params: { header: headers }, body })),
    { refresh: [['eligibilities']] },
  );
export const useAddBundleItem = () =>
  useCommand(
    (body: { bundle: string; service: string }, headers) =>
      unwrap(api.POST('/bundle-items', { params: { header: headers }, body })),
    { refresh: [['bundle-items']] },
  );
