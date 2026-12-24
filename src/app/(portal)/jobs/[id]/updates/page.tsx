import { JobUpdates } from './job-updates';

export default async function Page({ params }: PageProps<'/jobs/[id]/updates'>) {
  const { id } = await params;
  return <JobUpdates id={id} />;
}
