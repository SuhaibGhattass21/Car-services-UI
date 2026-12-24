import { ReportPage } from '@/features/reports/ui/reports';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/reports/[key]'>) {
  const { key } = await params;
  return (
    <RequireRoles roles={['Executive', 'Manager', 'Finance']}>
      <ReportPage keyName={key} />
    </RequireRoles>
  );
}
