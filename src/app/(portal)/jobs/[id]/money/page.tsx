import { JobMoney } from '@/features/billing/ui/invoices';

export default async function Page({ params }: PageProps<'/jobs/[id]/money'>) {
  const { id } = await params;
  return <JobMoney job={id} />;
}
