'use client';

import { useEffect } from 'react';
import { reportError } from '@/shared/api/report';
import { Broken } from '@/shared/ui/page-state';

/** Inside the frame, so the menu still works when one page breaks. */
export default function PortalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => reportError(error), [error]);
  return <Broken digest={error.digest} onRetry={reset} />;
}
