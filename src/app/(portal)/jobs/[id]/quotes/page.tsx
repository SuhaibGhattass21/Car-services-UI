import { JobQuotes } from '@/features/quotes/ui/quotes';

export default async function Page({ params }: PageProps<'/jobs/[id]/quotes'>) {
  const { id } = await params;
  return <JobQuotes job={id} />;
}
