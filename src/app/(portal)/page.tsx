import { getTranslations } from 'next-intl/server';

// Replaced by My work in task 2.5.
export default async function Home() {
  const t = await getTranslations('portal');
  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="text-3xl font-bold">{t('home')}</h1>
    </main>
  );
}
