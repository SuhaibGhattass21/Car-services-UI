import { PersonPage } from '@/features/people/ui/people';
import { RequireRoles } from '@/shared/session';

export default async function Page({ params }: PageProps<'/people/[id]'>) {
  const { id } = await params;
  return (
    <RequireRoles roles={['HR', 'SA']}>
      <PersonPage id={id} />
    </RequireRoles>
  );
}
