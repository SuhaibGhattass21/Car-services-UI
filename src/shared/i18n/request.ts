import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { messages } from '@/messages';
import { defaultLocale, isLocale, localeCookie } from './config';

export default getRequestConfig(async () => {
  const saved = (await cookies()).get(localeCookie)?.value;
  const locale = isLocale(saved) ? saved : defaultLocale;
  return { locale, messages: messages[locale], timeZone: 'Africa/Cairo' };
});
