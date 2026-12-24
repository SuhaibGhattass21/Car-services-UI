import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import type { RecordOf } from '@/shared/api/types';
import { useCommand } from '@/shared/api/use-command';

export type Attachment = RecordOf<'attachment'>;

export const attachmentKeys = {
  all: ['attachments'] as const,
  list: (asset?: string) => ['attachments', 'list', asset] as const,
};

export const attachmentsQuery = (asset?: string) =>
  queryOptions({
    queryKey: attachmentKeys.list(asset),
    queryFn: ({ signal }) => unwrap(api.GET('/attachments', { params: { query: { asset } }, signal })),
  });

/**
 * A short-lived link to the bytes. Never kept: `gcTime: 0` drops it the moment nothing is showing it, and it is
 * never put in storage or a URL we keep (R-23). A new link is asked for each time the file is opened.
 */
export const accessQuery = (id: string, scope: 'thumb' | 'view' | 'open' = 'view') =>
  queryOptions({
    queryKey: ['files', id, 'access', scope] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/files/{id}/access', { params: { path: { id } }, signal })),
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchInterval: false,
  });

export const useAttach = () =>
  useCommand(
    (
      body: {
        asset: string;
        target_type: string;
        target: string;
        purpose: string;
        visibility: 'private' | 'related' | 'customer' | 'operations';
      },
      headers,
    ) => unwrap(api.POST('/attachments', { params: { header: headers }, body })),
    { refresh: [attachmentKeys.all] },
  );
