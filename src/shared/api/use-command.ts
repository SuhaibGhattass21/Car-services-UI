import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import type { ApiProblem } from './problem';

export interface CommandHeaders {
  'Idempotency-Key': string;
}

interface Options<R> {
  /** Query keys to refetch after success, and after a stale (412) or conflict (409) answer. */
  refresh: QueryKey[];
  onDone?: (result: R) => void;
}

/**
 * Every write goes through here. One Idempotency-Key per logical attempt: pressing the button again with the
 * same input reuses the key, different input or a finished command gets a new one. Nothing retries by itself.
 */
export function useCommand<V, R>(run: (input: V, headers: CommandHeaders) => Promise<R>, opts: Options<R>) {
  const client = useQueryClient();
  const attempt = useRef<{ input: string; key: string } | null>(null);
  const refresh = () => Promise.all(opts.refresh.map((queryKey) => client.invalidateQueries({ queryKey })));

  return useMutation<R, ApiProblem, V>({
    retry: false,
    mutationFn: (input) => {
      const body = JSON.stringify(input) ?? ''; // commands such as "claim" have no input
      if (attempt.current?.input !== body) attempt.current = { input: body, key: crypto.randomUUID() };
      return run(input, { 'Idempotency-Key': attempt.current.key });
    },
    onSuccess: async (result) => {
      attempt.current = null;
      await refresh();
      opts.onDone?.(result);
    },
    onError: async (problem) => {
      if (problem.status === 412 || problem.status === 409) {
        attempt.current = null;
        await refresh();
      }
    },
  });
}

/** If-Match wants the quoted version the user was looking at. */
export const ifMatch = (version: number) => ({ 'If-Match': `"${version}"` });

/** A command on an existing record never goes without the version the person was looking at. */
export const ifMatchOf = (version: number | undefined) => {
  if (version === undefined) throw new Error('The record version is not loaded');
  return ifMatch(version);
};
