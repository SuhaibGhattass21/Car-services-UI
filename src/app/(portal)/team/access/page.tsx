'use client';

import { useTranslations } from 'next-intl';
import { TeamAccess } from '@/features/access/ui/team-access';
import { RequireRoles } from '@/shared/session';
import { always, groups, nav } from '../../../nav';

export default function Page() {
  const t = useTranslations('nav');
  const guide = useTranslations('guide.intro');
  return (
    <RequireRoles roles={['Manager', 'SA']}>
      <TeamAccess
        groups={groups.map((g) => ({
          id: g,
          name: t(`groups.${g}`),
          pages: nav
            .filter((i) => i.group === g && !always.includes(i.id))
            .map((i) => ({
              id: i.id,
              name: t(`items.${i.id}`),
              intro: guide.has(i.id as never) ? guide(i.id as never) : undefined,
            })),
        }))}
      />
    </RequireRoles>
  );
}
