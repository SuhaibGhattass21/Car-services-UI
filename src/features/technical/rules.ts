import { canMove } from '@/domain/states';
import type { WorkOrder } from './api';

export type Step = 'authorize' | 'start' | 'complete';

/** Authorise, start and complete are three separate steps, in this order. Nothing skips ahead. */
export const nextStep = (state: WorkOrder['state']): Step | null =>
  state === 'pending'
    ? 'authorize'
    : state === 'authorized'
      ? 'start'
      : state === 'in_progress'
        ? 'complete'
        : null;

export const canCancel = (state: WorkOrder['state']) => canMove('work_order', state, 'cancelled');

/** Who is offered each step. The server still checks scope, approvals, holds and tests, and names what is missing. */
export const stepRoles: Record<Step, string[]> = {
  authorize: ['Ops', 'Technical'],
  start: ['Workshop', 'Technical', 'Ops'],
  complete: ['Workshop', 'Technical', 'Ops'],
};
export const mayDo = (step: Step | null, roles: string[]) =>
  !!step && stepRoles[step].some((r) => roles.includes(r));

/** The specification a workshop sees has these fields and no others. Anything else the server sends is dropped. */
export const specFields = ['id', 'work', 'part', 'description', 'qty', 'unit', 'brand', 'condition'] as const;
export function pickSpec<T extends object>(line: T) {
  const out: Record<string, unknown> = {};
  for (const k of specFields) if (k in line) out[k] = (line as Record<string, unknown>)[k];
  return out as {
    id: string;
    description: string;
    qty: number;
    unit: string;
    brand?: string;
    condition?: string;
    part?: string;
  };
}

import type { Diagnosis } from './api';

export type DiagnosisAction = 'submit' | 'decide' | 'revise' | null;

/** The one step a person can take on a version: the author submits a draft, a supervisor decides a submitted one, the author revises a returned one. */
export function diagnosisAction(state: Diagnosis['state'], roles: string[]): DiagnosisAction {
  const author = roles.includes('Technical') || roles.includes('Workshop');
  if (state === 'draft') return roles.includes('Technical') ? 'submit' : null;
  if (state === 'submitted') return roles.includes('Technical') || roles.includes('Ops') ? 'decide' : null;
  if (state === 'returned') return author ? 'revise' : null;
  return null;
}

/** Versions oldest first, so a returned one stays readable above the revision that replaced it (R-21). */
export const versionsOf = <T extends { created_at: string }>(list: T[]) =>
  [...list].sort((a, b) => a.created_at.localeCompare(b.created_at));

/** `components` is free JSON: a list of strings is read, anything else is shown as none. */
export const componentsOf = (d: { components: unknown }): string[] =>
  Array.isArray(d.components) ? d.components.filter((c): c is string => typeof c === 'string') : [];

export const feedbackReaders = ['OpsManager', 'Ops', 'SA'];
export const feedbackWriters = ['Workshop', 'Technical'];
export const mayReadFeedback = (roles: string[]) => feedbackReaders.some((r) => roles.includes(r));
export const mayWriteFeedback = (roles: string[]) => feedbackWriters.some((r) => roles.includes(r));
