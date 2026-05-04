import { getTasks, getTaskFolders } from '@/lib/api/queries';
import { TaskStoreInitializer } from './task-store-initializer';

export async function TaskBootstrap() {
  const [tasks, folders] = await Promise.all([getTasks(), getTaskFolders()]);
  return <TaskStoreInitializer tasks={tasks} folders={folders} />;
}
