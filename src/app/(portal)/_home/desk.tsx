'use client';

import { useTranslations } from 'next-intl';
import { deskOf } from '@/domain/access';
import { guidePages, HomePage } from '@/features/home/ui/home';
import { useSession } from '@/shared/session';
import { canSee, nav, type NavId } from '../../nav';

/** The pages people of each desk open most. Only those this person may open are shown. */
const firsts: Record<ReturnType<typeof deskOf>, NavId[]> = {
  owner: ['teamAccess', 'approvals', 'jobs', 'map', 'payments', 'reports'],
  executive: ['reports', 'exports'],
  customer_service: ['emergency', 'requests', 'appointments', 'customers', 'support'],
  operations: ['dispatch', 'map', 'jobs', 'custody', 'teams', 'fleet'],
  technical: ['workOrders', 'workshop', 'parts', 'quotes'],
  procurement: ['parts', 'orders', 'partners'],
  quality: ['quality', 'workOrders', 'jobs'],
  finance: ['payments', 'invoices', 'cash', 'expenses', 'adjustments'],
  hr: ['people', 'roster', 'attendance', 'training', 'leave'],
  staff: ['work', 'me'],
};

export function HomeDesk({ guided }: { guided: boolean }) {
  const t = useTranslations('nav.items');
  const session = useSession();
  const desk = deskOf(session);
  const wanted = [...firsts[desk], ...(guidePages[desk] as NavId[])];
  const shortcuts = [...new Set(wanted)]
    .map((id) => nav.find((n) => n.id === id)!)
    .filter((n) => canSee(n, session))
    .map((n) => ({ id: n.id, href: n.href, label: t(n.id), icon: n.icon }));
  return <HomePage shortcuts={shortcuts} guided={guided} />;
}
