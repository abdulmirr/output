'use client';

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Pencil, Archive, ArchiveRestore, Trash2, MoreHorizontal } from 'lucide-react';
import { useState, useTransition } from 'react';
import type { Habit } from '@/lib/types';
import { archiveHabit, deleteHabit } from '@/app/(app)/habits/actions';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CustomizeHabitDialog, fromHabit } from './customize-habit-dialog';
import { HabitIcon } from '@/lib/habits/icons';

// We accept whatever dnd-kit hands us via useSortable() and just spread it
// onto the root. No introspection, so a permissive type is fine.
type DragHandle = {
  attributes: React.HTMLAttributes<HTMLElement>;
  listeners: React.HTMLAttributes<HTMLElement> | undefined;
};

interface Props {
  habit: Habit;
  streak: number;
  dragHandle?: DragHandle;
}

export function HabitColumnHeader({ habit, streak, dragHandle }: Props) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isArchived = habit.archivedAt !== null;

  const handleArchive = () => {
    startTransition(async () => {
      const result = await archiveHabit(habit.id, !isArchived);
      if (result?.error) toast.error(result.error);
      router.refresh();
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteHabit(habit.id);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success('Habit deleted');
        setConfirmDelete(false);
      }
      router.refresh();
    });
  };

  return (
    <>
      <div
        {...(dragHandle?.attributes ?? {})}
        {...(dragHandle?.listeners ?? {})}
        className={`group/col sticky left-0 z-[1] bg-background flex items-center gap-3 px-3 py-4 ${
          dragHandle ? 'cursor-grab active:cursor-grabbing select-none' : ''
        } ${isArchived ? 'opacity-50' : ''}`}
      >
        <HabitIcon
          name={habit.icon}
          strokeWidth={1.5}
          className="h-[18px] w-[18px] text-foreground/60 shrink-0"
        />
        <span
          className="text-sm sm:text-base font-light text-foreground/60 whitespace-nowrap"
          title={habit.name}
        >
          {habit.name}
        </span>
        {streak >= 2 && (
          <span
            className="text-[10px] font-mono text-foreground/55 tabular-nums shrink-0"
            title={`${streak}-day streak`}
          >
            {streak}
          </span>
        )}
        <span className="flex-1 min-w-2" />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="-mr-1 p-0.5 rounded text-muted-foreground/40 opacity-0 group-hover/col:opacity-100 hover:text-foreground hover:bg-foreground/[0.06] transition-colors shrink-0"
                title="Habit options"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            }
          />
          <DropdownMenuContent
            align="end"
            sideOffset={6}
            className="w-44 p-1 rounded-lg shadow-lg"
          >
            <DropdownMenuItem
              onClick={() => setEditing(true)}
              className="gap-2.5 px-2 py-1.5 text-[13px] font-light text-foreground/85 [&_svg]:size-[15px] [&_svg]:text-foreground/45"
            >
              <Pencil strokeWidth={1.5} />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleArchive}
              className="gap-2.5 px-2 py-1.5 text-[13px] font-light text-foreground/85 [&_svg]:size-[15px] [&_svg]:text-foreground/45"
            >
              {isArchived ? (
                <ArchiveRestore strokeWidth={1.5} />
              ) : (
                <Archive strokeWidth={1.5} />
              )}
              {isArchived ? 'Unarchive' : 'Archive'}
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-foreground/[0.06]" />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setConfirmDelete(true)}
              className="gap-2.5 px-2 py-1.5 text-[13px] font-light [&_svg]:size-[15px]"
            >
              <Trash2 strokeWidth={1.5} />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {editing && (
        <CustomizeHabitDialog
          open={editing}
          onOpenChange={setEditing}
          initial={fromHabit(habit)}
          mode="edit"
        />
      )}

      {confirmDelete && (
        <ConfirmDeleteDialog
          habitName={habit.name}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}

function ConfirmDeleteDialog({
  habitName,
  onCancel,
  onConfirm,
}: {
  habitName: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center pt-[20vh]"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel();
      }}
    >
      <div className="fixed inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative z-10 w-[22rem] rounded-xl border border-border bg-background shadow-xl p-5 space-y-4">
        <div>
          <div className="text-sm font-medium mb-1">Delete &quot;{habitName}&quot;?</div>
          <div className="text-xs text-muted-foreground">
            This permanently deletes the habit and all its entries. To keep history, archive it instead.
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <button
            onClick={onCancel}
            className="text-sm px-3 py-1.5 rounded-lg border border-border hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="text-sm px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
