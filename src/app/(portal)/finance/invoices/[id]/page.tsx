import { InvoicePage } from '@/features/billing/ui/invoices';

export default async function Page({ params }: PageProps<'/finance/invoices/[id]'>) {
  const { id } = await params;
  return <InvoicePage id={id} />;
}
