'use client';

import { Task } from '@/lib/types';
import { TaskItem } from './task-item';
import { TaskEmptyState } from './task-empty-state';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

interface TaskListProps {
  tasks: Task[];
  folderId: string;
  folderName: string;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onFirstRowInteract?: () => void;
}

export function TaskList({
  tasks,
  folderId,
  folderName,
  onToggle,
  onDelete,
  onFirstRowInteract,
}: TaskListProps) {
  const filtered = tasks
    .filter(
      (t) =>
        t.status !== 'deleted' &&
        t.status !== 'completed' &&
        t.folderId === folderId
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <SortableContext
      items={filtered.map((t) => t.id)}
      strategy={verticalListSortingStrategy}
    >
      <div className="space-y-0 ml-6">
        {filtered.length === 0 && <TaskEmptyState folderName={folderName} />}
        {filtered.map((task, i) => (
          <TaskItem
            key={task.id}
            task={task}
            onToggle={onToggle}
            onDelete={onDelete}
            tourTargetId={i === 0 ? 'tasks.first-row' : undefined}
            onInteract={i === 0 ? onFirstRowInteract : undefined}
          />
        ))}
      </div>
    </SortableContext>
  );
}
