import type { components } from './schema';

type Schemas = components['schemas'];

export type RecordOf<N extends string> = `Record_${N}` extends keyof Schemas ? Schemas[`Record_${N}`] : never;
export type Component<N extends keyof Schemas> = Schemas[N];
export type Receipt = Schemas['Receipt'];
export interface Page<T> {
  items: T[];
  next_cursor?: string | null;
}
