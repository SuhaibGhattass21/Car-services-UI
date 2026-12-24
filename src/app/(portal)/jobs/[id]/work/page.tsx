import { JobWorkTab } from './job-work-tab';

export default async function Page({ params }: PageProps<'/jobs/[id]/work'>) {
  const { id } = await params;
  return <JobWorkTab id={id} />;
}
