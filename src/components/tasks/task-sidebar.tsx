'use client';

import { useState } from 'react';
import { useTaskStore } from '@/stores/task-store';
import { addFolder, deleteFolder } from '@/app/(app)/tasks/actions';
import { useDroppable } from '@dnd-kit/core';
import {
  Inbox,
  Check,
  Folder,
  Plus,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useTourTarget } from '@/components/tour/use-tour';

interface TaskSidebarProps {
  activeView: string;
  onViewChange: (view: string) => void;
}

function DroppableFolder({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `folder:${id}` });
  return (
    <div
      ref={setNodeRef}
      className={cn(isOver && 'ring-2 ring-primary/40 rounded-md')}
    >
      {children}
    </div>
  );
}

export function TaskSidebar({
  activeView,
  onViewChange,
}: TaskSidebarProps) {
  const { folders, tasks, addFolderOptimistic } = useTaskStore();
  const [isCreating, setIsCreating] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const tourRef = useTourTarget('tasks.tab-bar');

  const inbox = folders.find((f) => f.name === 'Inbox' && f.isDefault);
  const customFolders = folders.filter((f) => !f.isDefault);

  const activeTasks = tasks.filter((t) => t.status !== 'deleted');

  const getCount = (folderId: string) =>
    activeTasks.filter(
      (t) => t.folderId === folderId && t.status !== 'completed'
    ).length;

  const inboxCount = inbox ? getCount(inbox.id) : 0;

  const completedCount = activeTasks.filter(
    (t) => t.status === 'completed'
  ).length;

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    const result = await addFolder(newFolderName.trim(), '📋');
    if (result.error) {
      toast.error(result.error);
    } else if (result.folder) {
      addFolderOptimistic(result.folder);
      toast.success('Folder created');
    }
    setNewFolderName('');
    setIsCreating(false);
  };

  const isInboxActive = inbox !== undefined && activeView === inbox.id;

  const itemBase =
    'flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-base lowercase text-left transition-colors';
  const itemActive = 'bg-foreground/[0.07] font-normal text-foreground';
  const itemInactive =
    'font-light text-foreground/60 hover:bg-foreground/[0.04] hover:text-foreground';

  return (
    <nav ref={tourRef} className="flex flex-col gap-0.5">
      {/* Inbox */}
      {inbox && (
        <DroppableFolder id={inbox.id}>
          <button
            onClick={() => onViewChange(inbox.id)}
            className={cn(itemBase, isInboxActive ? itemActive : itemInactive)}
          >
            <Inbox className="h-[18px] w-[18px] shrink-0" />
            <span className="flex-1">Inbox</span>
            {inboxCount > 0 && (
              <span className="text-[13px] text-muted-foreground tabular-nums normal-case">
                {inboxCount}
              </span>
            )}
          </button>
        </DroppableFolder>
      )}

      {/* Completed */}
      <button
        onClick={() => onViewChange('completed')}
        className={cn(
          itemBase,
          activeView === 'completed' ? itemActive : itemInactive
        )}
      >
        <Check className="h-[18px] w-[18px] shrink-0" />
        <span className="flex-1">Completed</span>
        {completedCount > 0 && (
          <span className="text-[13px] text-muted-foreground tabular-nums normal-case">
            {completedCount}
          </span>
        )}
      </button>

      {customFolders.map((folder) => {
        const count = getCount(folder.id);
        return (
          <DroppableFolder key={folder.id} id={folder.id}>
            <button
              onClick={() => onViewChange(folder.id)}
              className={cn(
                itemBase,
                activeView === folder.id ? itemActive : itemInactive
              )}
            >
              <Folder className="h-[18px] w-[18px] shrink-0" />
              <span className="flex-1 truncate">{folder.name}</span>
              {count > 0 && (
                <span className="text-[13px] text-muted-foreground tabular-nums normal-case">
                  {count}
                </span>
              )}
            </button>
          </DroppableFolder>
        );
      })}

      {/* New folder */}
      {isCreating ? (
        <div className="mt-1 flex items-center gap-1 px-3">
          <input
            autoFocus
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateFolder();
              if (e.key === 'Escape') {
                setIsCreating(false);
                setNewFolderName('');
              }
            }}
            onBlur={() => {
              if (!newFolderName.trim()) {
                setIsCreating(false);
                setNewFolderName('');
              }
            }}
            placeholder="folder name…"
            className="w-full bg-transparent border-b border-input px-0 py-1 text-base font-light lowercase outline-none focus:border-ring transition-colors"
          />
          <button
            onClick={() => {
              setIsCreating(false);
              setNewFolderName('');
            }}
            className="p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <button
          onClick={() => setIsCreating(true)}
          className={cn(itemBase, 'text-foreground/40 hover:text-foreground hover:bg-foreground/[0.04] font-light')}
          title="New folder"
        >
          <Plus className="h-[18px] w-[18px] shrink-0" />
          <span className="flex-1 text-left">New folder</span>
        </button>
      )}
    </nav>
  );
}

/* Delete folder button — shown inside the folder view, not on the tab */
export function DeleteFolderButton({
  folderId,
  onDeleted,
}: {
  folderId: string;
  onDeleted: () => void;
}) {
  const { folders, deleteFolderOptimistic } = useTaskStore();
  const folder = folders.find((f) => f.id === folderId);

  if (!folder || folder.isDefault) return null;

  const handleDelete = async () => {
    const inboxId =
      folders.find((f) => f.name === 'Inbox' && f.isDefault)?.id || null;
    deleteFolderOptimistic(folderId, inboxId);
    const result = await deleteFolder(folderId);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success('Folder deleted — tasks moved to Inbox');
      onDeleted();
    }
  };

  return (
    <button
      onClick={handleDelete}
      className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors px-2 py-1 rounded hover:bg-destructive/10"
    >
      <X className="h-3 w-3" />
      Delete folder
    </button>
  );
}
