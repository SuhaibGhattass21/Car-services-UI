import { PrintInvoice } from '@/features/billing/ui/print';

export default async function Page({ params }: PageProps<'/finance/invoices/[id]/print'>) {
  const { id } = await params;
  return <PrintInvoice id={id} />;
}
