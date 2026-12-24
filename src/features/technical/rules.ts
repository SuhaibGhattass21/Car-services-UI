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
