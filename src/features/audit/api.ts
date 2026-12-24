import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';

export type AuditEvent = RecordOf<'audit_event'>;
export const auditQuery = (actor?: string, key?: string) =>
  queryOptions({
    queryKey: ['audit', 'list', actor ?? 'all', key ?? ''] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/audit-events', { params: { query: { actor, limit: 100 } }, signal })),
    refetchInterval: poll.queue,
    retry: false,
  });
export const auditEventQuery = (id: string) =>
  queryOptions({
    queryKey: ['audit', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/audit-events/{id}', { params: { path: { id } }, signal })),
    retry: false,
  });
