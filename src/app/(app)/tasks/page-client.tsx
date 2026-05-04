'use client';

import { useState, useEffect, useTransition, useCallback } from 'react';
import { TaskSidebar, DeleteFolderButton } from '@/components/tasks/task-sidebar';
import { TaskList } from '@/components/tasks/task-list';
import { CompletedView } from '@/components/tasks/completed-view';
import { InboxView } from '@/components/tasks/inbox-view';
import { TaskCreationDialog } from '@/components/tasks/task-creation-dialog';
import { TaskDetailPanel } from '@/components/tasks/task-detail-panel';
import { useTaskStore } from '@/stores/task-store';
import { useOverlayStore } from '@/stores/overlay-store';
import { useShortcutStore } from '@/stores/shortcut-store';
import { formatShortcutText } from '@/lib/shortcut-utils';
import { cn } from '@/lib/utils';
import type { Task, TaskFolder } from '@/lib/types';
import type { InboxFilter } from '@/lib/tasks/inbox-filter';
import {
  toggleTask as toggleTaskAction,
  deleteTask as deleteTaskAction,
  updateTaskOrders,
  updateTask,
} from '@/app/(app)/tasks/actions';
import {
  DndContext,
  pointerWithin,
  rectIntersection,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  CollisionDetection,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useTourTarget, useTourAdvance } from '@/components/tour/use-tour';

interface TasksPageClientProps {
  initialTasks: Task[];
  initialFolders: TaskFolder[];
}

// Custom collision detection: prioritize folder droppables over sortable items
const folderAwareCollision: CollisionDetection = (args) => {
  // First check if we're over any folder droppables (they have "folder:" prefix)
  const pointerCollisions = pointerWithin(args);
  const folderCollision = pointerCollisions.find((c) =>
    String(c.id).startsWith('folder:')
  );
  if (folderCollision) {
    return [folderCollision];
  }

  // Otherwise, fall back to rect intersection for sortable reordering
  return rectIntersection(args);
};

export function TasksPageClient({
  initialTasks,
  initialFolders,
}: TasksPageClientProps) {
  const {
    setInitialData,
    tasks,
    folders,
    updateTaskOptimistic,
    deleteTaskOptimistic,
    setTasksOrderOptimistic,
    selectTask,
  } = useTaskStore();
  const { activeOverlay, close: closeOverlay } = useOverlayStore();
  const addTaskShortcut = useShortcutStore((s) => s.addTaskShortcut);
  const [, startTransition] = useTransition();

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const addBtnRef = useTourTarget('tasks.add-button');
  const tourAdvance = useTourAdvance();

  const [activeView, setActiveView] = useState<string>(() => {
    const inbox = initialFolders.find((f) => f.name === 'Inbox' && f.isDefault);
    return inbox?.id || 'completed';
  });
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>('all');

  useEffect(() => {
    setInitialData(initialTasks, initialFolders);
  }, [initialTasks, initialFolders, setInitialData]);

  useEffect(() => {
    if (activeView === 'completed') return;
    const exists = folders.some((f) => f.id === activeView);
    if (!exists && folders.length > 0) {
      const inbox = folders.find((f) => f.name === 'Inbox' && f.isDefault);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- fall back to inbox if active folder was deleted
      if (inbox) setActiveView(inbox.id);
    }
  }, [folders, activeView]);

  // Listen for global Cmd+Shift+N
  useEffect(() => {
    if (activeOverlay === 'task-creation') {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync from external overlay store
      setShowCreateDialog(true);
      closeOverlay();
    }
  }, [activeOverlay, closeOverlay]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const handleToggle = useCallback((id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    updateTaskOptimistic(id, {
      status: task.status === 'completed' ? 'pending' : 'completed',
      completedAt: task.status === 'completed' ? null : new Date(),
    });

    startTransition(async () => {
      await toggleTaskAction(id, task.status);
    });

    tourAdvance('tasks.first-row');
  }, [tasks, updateTaskOptimistic, tourAdvance]);

  const handleDelete = useCallback((id: string) => {
    deleteTaskOptimistic(id);
    startTransition(async () => {
      await deleteTaskAction(id);
    });
  }, [deleteTaskOptimistic]);

  const handleCloseDialog = useCallback(() => {
    setShowCreateDialog(false);
  }, []);

  const handleOpenCreate = useCallback(() => {
    setShowCreateDialog(true);
  }, []);

  const handleFirstRowInteract = useCallback(() => {
    tourAdvance('tasks.first-row');
  }, [tourAdvance]);


  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = active.id as string;
    const overId = String(over.id);

    // Check if dropped over a folder droppable (prefixed with "folder:")
    if (overId.startsWith('folder:')) {
      const folderId = overId.replace('folder:', '');
      const targetFolder = folders.find((f) => f.id === folderId);
      if (targetFolder) {
        updateTaskOptimistic(activeId, { folderId: targetFolder.id });
        startTransition(async () => {
          await updateTask(activeId, { folderId: targetFolder.id });
        });
        return;
      }
    }

    // Reorder within the same list
    const currentFolderTasks = tasks
      .filter(
        (t) =>
          t.status !== 'deleted' &&
          t.folderId === activeView
      )
      .sort((a, b) => {
        if (a.status === 'completed' && b.status !== 'completed') return 1;
        if (a.status !== 'completed' && b.status === 'completed') return -1;
        return a.sortOrder - b.sortOrder;
      });

    const oldIndex = currentFolderTasks.findIndex((t) => t.id === activeId);
    const newIndex = currentFolderTasks.findIndex((t) => t.id === overId);

    if (oldIndex !== -1 && newIndex !== -1) {
      const reordered = arrayMove(currentFolderTasks, oldIndex, newIndex);
      const updatedTasks = tasks.map((t) => {
        const idx = reordered.findIndex((r) => r.id === t.id);
        if (idx !== -1) return { ...t, sortOrder: idx };
        return t;
      });

      setTasksOrderOptimistic(updatedTasks);

      startTransition(async () => {
        await updateTaskOrders(
          reordered.map((t, i) => ({ id: t.id, sortOrder: i }))
        );
      });

      tourAdvance('tasks.first-row');
    }
  }, [tasks, folders, activeView, updateTaskOptimistic, setTasksOrderOptimistic, tourAdvance]);

  const activeFolder = folders.find((f) => f.id === activeView);
  const isCustomFolder = activeFolder && !activeFolder.isDefault;
  const inboxId = folders.find((f) => f.name === 'Inbox' && f.isDefault)?.id;
  const isInboxView = inboxId !== undefined && activeView === inboxId;

  const headerTitle =
    activeView === 'completed'
      ? 'Completed'
      : isInboxView
      ? 'Inbox'
      : activeFolder?.name || 'Tasks';

  const inboxFilters: { label: string; value: InboxFilter }[] = [
    { label: 'All', value: 'all' },
    { label: 'Today', value: 'today' },
    { label: 'This Week', value: 'week' },
  ];

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={folderAwareCollision}
      onDragEnd={handleDragEnd}
    >
      {/* Fixed left rail — pinned to viewport edge, top padding matches the parent layout's py so it aligns with the middle column */}
      <aside className="fixed left-0 top-14 h-[calc(100vh-3.5rem)] w-56 z-30 overflow-y-auto px-5 py-12 md:py-20">
        <TaskSidebar
          activeView={activeView}
          onViewChange={(view) => {
            setActiveView(view);
            selectTask(null);
          }}
        />
      </aside>

      {/* Main column — centered tasks view */}
      <div className="space-y-4 max-w-[640px] mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-normal uppercase tracking-wider text-foreground/70">
              {headerTitle}
            </h2>
            {isInboxView && (
              <div className="flex items-center gap-1">
                {inboxFilters.map((f) => {
                  const active = inboxFilter === f.value;
                  return (
                    <button
                      key={f.value}
                      onClick={() => {
                        setInboxFilter(f.value);
                        selectTask(null);
                      }}
                      className={cn(
                        'rounded-md px-2 py-1 text-[11px] font-mono uppercase tracking-wider transition-colors',
                        active
                          ? 'bg-foreground/[0.07] text-foreground'
                          : 'text-foreground/50 hover:text-foreground'
                      )}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            )}
            {isCustomFolder && (
              <DeleteFolderButton
                folderId={activeView}
                onDeleted={() => {
                  if (inboxId) setActiveView(inboxId);
                }}
              />
            )}
          </div>
          {activeView !== 'completed' && (
            <div className="relative">
              <button
                ref={addBtnRef}
                onClick={handleOpenCreate}
                className="rounded-lg bg-foreground text-background px-4 py-1.5 text-sm font-medium hover:bg-foreground/90 transition-colors shadow-sm"
                title="Add task"
              >
                + Add Task
              </button>
              <span className="absolute top-full right-0 mt-1.5 text-[11px] text-foreground/40 font-mono whitespace-nowrap">
                {formatShortcutText(addTaskShortcut)}
              </span>
            </div>
          )}
        </div>

        <div className="mt-6">
          {activeView === 'completed' ? (
            <CompletedView onToggle={handleToggle} />
          ) : isInboxView ? (
            <InboxView
              folderId={activeView}
              filter={inboxFilter}
              onToggle={handleToggle}
              onDelete={handleDelete}
              onFirstRowInteract={handleFirstRowInteract}
            />
          ) : (
            <TaskList
              tasks={tasks}
              folderId={activeView}
              folderName={activeFolder?.name || 'Tasks'}
              onToggle={handleToggle}
              onDelete={handleDelete}
              onFirstRowInteract={handleFirstRowInteract}
            />
          )}
        </div>
      </div>

      <TaskCreationDialog
        visible={showCreateDialog}
        onClose={handleCloseDialog}
        activeFolderId={activeView !== 'completed' ? activeView : null}
      />

      <TaskDetailPanel />
    </DndContext>
  );
}
