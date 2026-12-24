'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Money, Plate } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Drawer } from '@/shared/ui/drawer';
import { useToast } from '@/shared/ui/toast';
import { Votes } from '@/shared/ui/votes';

/** A decision that always succeeds (nothing is sent), a drawer, and the two approval seats. */
export function DecisionDemo() {
  const t = useTranslations('identity.decisionDemo');
  const toast = useToast();
  const [decision, setDecision] = useState(false);
  const [drawer, setDrawer] = useState(false);
  // Stands in for useCommand: it succeeds at once and sends nothing.
  const command = {
    mutate: (_: string, o?: { onSuccess?: () => void }) => o?.onSuccess?.(),
    isPending: false,
    error: null,
    reset: () => {},
  } as unknown as Parameters<typeof Decision<string>>[0]['command'];
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-3">
        <Button variant="danger" onClick={() => setDecision(true)}>
          {t('open')}
        </Button>
        <Button onClick={() => setDrawer(true)}>{t('drawer')}</Button>
      </div>
      <Decision
        open={decision}
        onOpenChange={setDecision}
        title={t('title')}
        facts={[
          { label: t('amount'), value: <Money minor={125000} /> },
          { label: t('vehicle'), value: <Plate>{'س ط ع 4821'}</Plate> },
          { label: t('version'), value: '3' },
        ]}
        confirm={t('confirm')}
        danger
        reason={{ label: t('reason'), required: true }}
        command={command}
        input={(reason) => reason}
        onDone={() => toast(t('done'))}
      />
      <Drawer open={drawer} onOpenChange={setDrawer} title={t('drawer')} description={t('drawerBody')}>
        <Votes manager={{ vote: 'approved', by: t('who') }} superAdmin={{ vote: 'empty' }} />
      </Drawer>
      <Votes manager={{ vote: 'approved', by: t('who') }} superAdmin={{ vote: 'rejected' }} />
    </div>
  );
}
