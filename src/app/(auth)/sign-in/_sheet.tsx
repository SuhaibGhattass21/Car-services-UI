'use client';

import { useLocale } from 'next-intl';
import { useEffect, useState } from 'react';
import { QuickAccounts, type ReadyAccount } from '@/features/access/ui/quick-accounts';
import { SignInForm } from '@/features/access/ui/sign-in-form';

/** The sign-in form. In a demo build the ready accounts stand beside it; in a real build that code is not there. */
export function SignInSheet() {
  const locale = useLocale();
  const [accounts, setAccounts] = useState<ReadyAccount[]>([]);
  useEffect(() => {
    // Same condition as MockGate, so the bundler drops the import with the mocks.
    if (process.env.NEXT_PUBLIC_API_MOCK === '1' && typeof window !== 'undefined')
      void import('@/mocks/demo/access').then((m) => setAccounts(m.demoOn() ? m.quickAccounts() : []));
  }, [locale]);
  return (
    <SignInForm
      quick={
        accounts.length
          ? (use, busy) => <QuickAccounts accounts={accounts} onUse={use} busy={busy} />
          : undefined
      }
    />
  );
}
