'use client';

import { type ReactNode, useEffect, useState } from 'react';

const mocked = process.env.NEXT_PUBLIC_API_MOCK === '1';

/** Holds the first render until the mock worker is listening. Compiled away when mocks are off. */
export function MockGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!mocked);
  useEffect(() => {
    // The bundler folds both conditions: no server import (msw/browser has none) and no mocks in production.
    if (process.env.NEXT_PUBLIC_API_MOCK === '1' && typeof window !== 'undefined') {
      import('@/mocks/browser')
        .then(({ worker }) => worker.start({ quiet: true, onUnhandledFrame: 'bypass' }))
        .then(() => setReady(true));
    }
  }, []);
  return ready ? children : null;
}
