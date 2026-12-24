import { JobOverview } from '@/features/jobs/ui/job-overview';

export default async function Page({ params }: PageProps<'/jobs/[id]'>) {
  const { id } = await params;
  return <JobOverview id={id} />;
}
