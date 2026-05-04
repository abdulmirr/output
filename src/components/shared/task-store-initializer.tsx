'use client';

import { useEffect } from 'react';
import { useTaskStore } from '@/stores/task-store';
import type { Task, TaskFolder } from '@/lib/types';

interface TaskStoreInitializerProps {
  tasks: Task[];
  folders: TaskFolder[];
}

export function TaskStoreInitializer({ tasks, folders }: TaskStoreInitializerProps) {
  useEffect(() => {
    // Only seed if the store hasn't already been populated by the tasks page.
    // The tasks page hydrates with its own freshly-fetched data; we don't want
    // to clobber any optimistic updates already applied there.
    const state = useTaskStore.getState();
    if (state.tasks.length === 0 && state.folders.length === 0) {
      state.setInitialData(tasks, folders);
    }
  }, [tasks, folders]);

  return null;
}
