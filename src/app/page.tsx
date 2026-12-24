import { redirect } from 'next/navigation';

// Phase 2 replaces this with the signed-in home.
export default function Home() {
  redirect('/identity');
}
