'use client';

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Direction } from 'radix-ui';
import { type ReactNode, useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { handleUnauthorized } from '@/shared/api/unauthorized';
// Loaded here once: the three error pages share it, and each would otherwise bring its own copy to every page.
import '@/shared/ui/page-state';
import { ToastProvider } from '@/shared/ui/toast';
import { MockGate } from './mock-gate';

const makeClient = () => {
  const signedOut = (error: unknown) => {
    if (error instanceof ApiProblem && error.status === 401) handleUnauthorized(client);
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: signedOut }),
    mutationCache: new MutationCache({ onError: signedOut }),
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        // Reads retry only on 429 and 503. Commands never retry by themselves (see use-command.ts).
        retry: (count, error) => count < 2 && error instanceof ApiProblem && error.isRetryable,
      },
    },
  });
  return client;
};

export function Providers({ dir, children }: { dir: 'rtl' | 'ltr'; children: ReactNode }) {
  const [client] = useState(makeClient);
  return (
    <QueryClientProvider client={client}>
      <Direction.Provider dir={dir}>
        <ToastProvider>
          <MockGate>{children}</MockGate>
        </ToastProvider>
      </Direction.Provider>
    </QueryClientProvider>
  );
}
