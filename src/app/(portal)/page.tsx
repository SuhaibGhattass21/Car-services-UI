import { cookies } from 'next/headers';
import { HomeDesk } from './_home/desk';

/** The first screen after sign-in: the dashboard of the person's desk. */
export default async function Home() {
  const guided = (await cookies()).get('guide-off')?.value !== '1';
  return <HomeDesk guided={guided} />;
}
