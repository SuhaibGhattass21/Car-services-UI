import { redirect } from 'next/navigation';

// The signed-in home is My work.
export default function Home() {
  redirect('/work');
}
