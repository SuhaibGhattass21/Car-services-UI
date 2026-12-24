import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { useCommand } from '@/shared/api/use-command';

export type Approval = RecordOf<'approval'>;

/** The contract filters votes by department and voter only; one record's votes are picked out in the browser (Q20). */
export const approvalsQuery = () =>
  queryOptions({
    queryKey: ['approvals', 'all'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/approvals', { params: { query: { limit: 500 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

export interface Vote {
  target_type: string;
  target: string;
  revision: number;
  action: string;
  decision: 'approve' | 'reject';
  reason?: string;
}

export const useVote = () =>
  useCommand((body: Vote, headers) => unwrap(api.POST('/approvals', { params: { header: headers }, body })), {
    refresh: [['approvals'], ['exception-records']],
  });
