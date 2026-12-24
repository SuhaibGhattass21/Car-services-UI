'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/shared/ui/button';

export function AuthCard({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="grid w-full max-w-sm gap-5">
      <header className="grid gap-1">
        <h1 className="text-2xl font-bold">{title}</h1>
        {intro && <p className="text-muted">{intro}</p>}
      </header>
      {children}
    </div>
  );
}

/** A used or expired link: say so, and offer the two ways forward. */
export function Unusable() {
  const t = useTranslations('auth.unusable');
  return (
    <AuthCard title={t('title')} intro={t('help')}>
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="primary">
          <Link href="/recover">{t('recover')}</Link>
        </Button>
        <Button asChild>
          <Link href="/sign-in">{t('signIn')}</Link>
        </Button>
      </div>
    </AuthCard>
  );
}
