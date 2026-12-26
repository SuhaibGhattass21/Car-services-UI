'use client';

import { PhoneOutgoing } from 'lucide-react';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { contextOf, mayLogContact, opensEntry } from '../rules';

const ContactEntry = dynamic(() => import('./contact-entry').then((m) => m.ContactEntry), { ssr: false });

/** The quick entry, opened from any page by the C key or its button. It knows the customer, request or job on screen. */
export function QuickContact() {
  const t = useTranslations('customers.contacts');
  const roles = useSession().roles;
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!mayLogContact(roles)) return;
    const onKey = (e: KeyboardEvent) => {
      if (opensEntry(e, e.target as HTMLElement | null, !!document.querySelector('[role="dialog"]'))) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [roles]);
  if (!mayLogContact(roles)) return null;
  return (
    <>
      <Button
        variant="quiet"
        className="px-3 max-lg:px-2.5"
        onClick={() => setOpen(true)}
        aria-keyshortcuts="C"
      >
        <PhoneOutgoing aria-hidden className="size-5" />
        <span className="max-lg:sr-only">{t('log')}</span>
      </Button>
      {open && <ContactEntry context={contextOf(path)} onClose={() => setOpen(false)} />}
    </>
  );
}
