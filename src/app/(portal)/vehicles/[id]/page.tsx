import { VehiclePage } from '@/features/customers/ui/vehicles';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/vehicles/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['CS', 'Technical', 'SA']}>
      <VehiclePage id={id} />
    </RequireRoles>
  );
}
