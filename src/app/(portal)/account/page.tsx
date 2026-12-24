import { getTranslations } from 'next-intl/server';
import { Sessions } from '@/features/access/ui/sessions';

export default async function AccountPage() {
  const t = await getTranslations('account');
  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">{t('sessions')}</h2>
        <p className="text-muted">{t('help')}</p>
        <Sessions />
      </section>
    </div>
  );
}
