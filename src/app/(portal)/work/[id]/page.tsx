import { TaskPage } from '@/features/tasks/ui/task-page';

export default async function TaskRoute({ params }: PageProps<'/work/[id]'>) {
  const { id } = await params;
  return <TaskPage id={id} />;
}
