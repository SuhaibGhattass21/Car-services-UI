'use client';

import { useEffect } from 'react';
import { reportError } from '@/shared/api/report';
import { Broken } from '@/shared/ui/page-state';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => reportError(error), [error]);
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-2xl content-center p-4">
      <Broken digest={error.digest} onRetry={reset} />
    </main>
  );
}
