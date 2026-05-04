'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Plus, X, Pencil, GripVertical, ArrowRightFromLine } from 'lucide-react';
import { useId, useState, useTransition } from 'react';
import { addDailyTodo, toggleDailyTodo, removeDailyTodo, updateDailyTodo, reorderDailyTodos, moveDailyTodoToTomorrow } from '@/app/(app)/output/actions';
import { useRouter } from 'next/navigation';
import type { DailyTodo } from '@/lib/types';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTourTarget } from '@/components/tour/use-tour';

interface DailyTodosProps {
  initialTodos: DailyTodo[];
  today: string;
}

interface SortableTodoItemProps {
  todo: DailyTodo;
  editingId: string | null;
  editText: string;
  onEditTextChange: (text: string) => void;
  onToggle: (id: string, completed: boolean) => void;
  onRemove: (id: string) => void;
  onStartEdit: (todo: DailyTodo) => void;
  onSaveEdit: (id: string) => void;
  onCancelEdit: () => void;
  onMoveToTomorrow: (id: string) => void;
}

function SortableTodoItem({
  todo,
  editingId,
  editText,
  onEditTextChange,
  onToggle,
  onRemove,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onMoveToTomorrow,
}: SortableTodoItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: todo.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-start group -ml-6 rounded-md transition-colors pr-1 py-1.5 ${isDragging ? 'bg-foreground/[0.03] [&>*]:opacity-0' : 'hover:bg-foreground/[0.03]'}`}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-0.5 rounded text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity w-6 flex justify-center mt-0.5"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <Checkbox
        checked={todo.completed}
        onCheckedChange={() => onToggle(todo.id, todo.completed)}
        className="h-4 w-4 mr-2 mt-1"
      />
      {editingId === todo.id ? (
        <Input
          value={editText}
          onChange={(e) => onEditTextChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSaveEdit(todo.id);
            if (e.key === 'Escape') onCancelEdit();
          }}
          className="h-7 text-sm flex-1 border-0 shadow-none focus-visible:ring-0 px-0"
          autoFocus
        />
      ) : (
        <>
          <span
            className={`text-sm font-light leading-relaxed flex-1 min-w-0 break-words ${
              todo.completed ? 'line-through text-foreground/30' : ''
            }`}
          >
            {todo.taskText}
          </span>
          <button
            onClick={() => onMoveToTomorrow(todo.id)}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:text-foreground text-muted-foreground"
            title="Move to tomorrow"
          >
            <ArrowRightFromLine className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onStartEdit(todo)}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:text-foreground text-muted-foreground"
            title="Edit"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onRemove(todo.id)}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:text-destructive text-muted-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </>
      )}
    </div>
  );
}

export function DailyTodos({ initialTodos, today }: DailyTodosProps) {
  const router = useRouter();
  const [todos, setTodos] = useState(initialTodos);
  const [isAdding, setIsAdding] = useState(false);
  const [newText, setNewText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [isPending, startTransition] = useTransition();
  const [activeId, setActiveId] = useState<string | null>(null);

  const dndId = useId();
  const tourRef = useTourTarget('output.daily-todos');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleAdd = () => {
    if (!newText.trim()) return;
    const text = newText.trim();
    setNewText('');
    setIsAdding(false);

    // Optimistic update
    const optimisticTodo: DailyTodo = {
      id: `temp-${Date.now()}`,
      taskText: text,
      completed: false,
      order: todos.length,
      date: today,
      taskId: null,
    };
    setTodos((prev) => [...prev, optimisticTodo]);

    startTransition(async () => {
      await addDailyTodo(today, text);
      router.refresh();
    });
  };

  const handleToggle = (id: string, currentCompleted: boolean) => {
    // Optimistic update
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );

    startTransition(async () => {
      await toggleDailyTodo(id, !currentCompleted);
      router.refresh();
    });
  };

  const handleRemove = (id: string) => {
    // Optimistic update
    setTodos((prev) => prev.filter((t) => t.id !== id));

    startTransition(async () => {
      await removeDailyTodo(id);
      router.refresh();
    });
  };

  const handleStartEdit = (todo: DailyTodo) => {
    setEditingId(todo.id);
    setEditText(todo.taskText);
  };

  const handleSaveEdit = (id: string) => {
    if (!editText.trim()) return;
    const text = editText.trim();

    // Optimistic update
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, taskText: text } : t))
    );
    setEditingId(null);
    setEditText('');

    startTransition(async () => {
      await updateDailyTodo(id, text);
      router.refresh();
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleMoveToTomorrow = (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));

    startTransition(async () => {
      await moveDailyTodoToTomorrow(id);
      router.refresh();
    });
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = todos.findIndex((t) => t.id === active.id);
    const newIndex = todos.findIndex((t) => t.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = [...todos];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    // Optimistic update
    setTodos(reordered);

    startTransition(async () => {
      await reorderDailyTodos(reordered.map((t) => t.id));
      router.refresh();
    });
  };

  const total = todos.length;
  const completed = todos.filter((t) => t.completed).length;
  const allDone = total > 0 && completed === total;

  return (
    <div ref={tourRef} className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-normal uppercase tracking-wider text-foreground/70">
            To do
          </h3>
          {total > 0 && (
            <span
              className={`text-[11px] font-mono tabular-nums ${
                allDone ? 'text-[#1DB954]' : 'text-foreground/40'
              }`}
            >
              {completed} / {total}
            </span>
          )}
        </div>
        <button
          onClick={() => setIsAdding(true)}
          disabled={isPending || isAdding}
          className="flex items-center justify-center w-6 h-6 rounded text-foreground/30 hover:text-foreground/70 hover:bg-foreground/[0.04] transition-colors disabled:hover:bg-transparent disabled:hover:text-foreground/30"
          title="Add focus"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext
          items={todos.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-0">
            {todos.map((todo) => (
              <SortableTodoItem
                key={todo.id}
                todo={todo}
                editingId={editingId}
                editText={editText}
                onEditTextChange={setEditText}
                onToggle={handleToggle}
                onRemove={handleRemove}
                onStartEdit={handleStartEdit}
                onSaveEdit={handleSaveEdit}
                onCancelEdit={handleCancelEdit}
                onMoveToTomorrow={handleMoveToTomorrow}
              />
            ))}
          </div>
        </SortableContext>
        <DragOverlay>
          {activeId ? (() => {
            const todo = todos.find((t) => t.id === activeId);
            if (!todo) return null;
            return (
              <div className="flex items-start -ml-6 rounded-md bg-foreground/[0.03] pr-1 py-1.5">
                <div className="w-6 shrink-0" />
                <Checkbox checked={todo.completed} className="h-4 w-4 mr-2 mt-1 shrink-0" />
                <span className={`text-sm font-light flex-1 min-w-0 break-words ${todo.completed ? 'line-through text-foreground/30' : ''}`}>
                  {todo.taskText}
                </span>
              </div>
            );
          })() : null}
        </DragOverlay>
      </DndContext>

      {isAdding && (
        <div className="flex items-center -ml-6">
          <div className="w-6 shrink-0" />
          <Input
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd();
              if (e.key === 'Escape') {
                setIsAdding(false);
                setNewText('');
              }
            }}
            onBlur={() => {
              if (!newText.trim()) {
                setIsAdding(false);
                setNewText('');
              }
            }}
            placeholder="What's your focus?"
            className="h-8 text-sm font-light flex-1 border-0 shadow-none focus-visible:ring-0 px-0 placeholder:text-foreground/30"
            autoFocus
          />
        </div>
      )}
    </div>
  );
}
