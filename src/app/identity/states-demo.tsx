'use client';

import { useTranslations } from 'next-intl';
import { ApiProblem } from '@/shared/api/problem';
import { Button } from '@/shared/ui/button';
import { Denied, Empty, Failed, NotConfigured } from '@/shared/ui/page-state';
import { useToast } from '@/shared/ui/toast';

/** Every page state once, as the screens will show them, plus the toast. */
export function StatesDemo() {
  const t = useTranslations('identity.pageStates');
  const toast = useToast();
  const problem = new ApiProblem(503, {
    code: 'busy',
    message: '',
    correlation: '3f2b8c1e-7a44-4d0e-9b1f-0c5d2a6e91aa',
  });
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Empty action={<Button variant="primary">{t('create')}</Button>}>{t('empty')}</Empty>
      <Failed problem={problem} onRetry={() => {}} />
      <Denied />
      <NotConfigured decision="OP-04" />
      <div>
        <Button variant="secondary" onClick={() => toast(t('toast'))}>
          {t('accept')}
        </Button>
      </div>
    </div>
  );
}
