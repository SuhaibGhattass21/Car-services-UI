import { JobCustody } from '@/features/custody/ui/custody';

export default async function Page({ params }: PageProps<'/jobs/[id]/custody'>) {
  const { id } = await params;
  return <JobCustody job={id} />;
}
