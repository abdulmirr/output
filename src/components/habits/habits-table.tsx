'use client';

import { useCallback, useEffect, useId, useMemo, useState, useTransition } from 'react';
import type { Habit, HabitEntry } from '@/lib/types';
import { computeStreaks } from '@/lib/habits/streak';
import { HabitColumnHeader } from './habit-column-header';
import { HabitCell } from './habit-cell';
import { HabitTemplatesPicker } from './habit-templates-picker';
import { DaysFilterControl } from './days-filter-control';
import { Plus, Eye, EyeOff } from 'lucide-react';
import { reorderHabits } from '@/app/(app)/habits/actions';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useTourTarget } from '@/components/tour/use-tour';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface Props {
  habits: Habit[];
  entries: HabitEntry[];
  today: string;
  defaultDays?: number;
}

const HABIT_COL_MIN = 200;
const DAY_COL = 80;
const DAYS_KEY = 'habits:days';
const SHOW_ARCHIVED_KEY = 'habits:show-archived';

const TODAY_COLUMN_CLASSES =
  'bg-foreground/[0.04] shadow-[inset_1px_0_0_var(--border),inset_-1px_0_0_var(--border)]';

function shiftDate(yyyyMmDd: string, days: number): string {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDayHeader(
  yyyyMmDd: string,
  showMonth: boolean
): { weekday: string; day: string } {
  const d = new Date(yyyyMmDd + 'T12:00:00');
  return {
    weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
    day: showMonth
      ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : String(d.getDate()),
  };
}

export function HabitsTable({ habits: initialHabits, entries, today, defaultDays = 7 }: Props) {
  const router = useRouter();
  const dndId = useId();
  const [, startTransition] = useTransition();
  // Drag-only optimistic override. We derive `habits` from the prop unless
  // the user just reordered locally — then we hold their order until the
  // server round-trip lands a fresh prop, at which point we clear it.
  // (The previous `useState(initialHabits) + useEffect-sync` pattern lagged
  // a render behind and intermittently kept new habits invisible.)
  const [dragOrder, setDragOrder] = useState<string[] | null>(null);
  const [days, setDays] = useState(defaultDays);
  const [showArchived, setShowArchived] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const addBtnRef = useTourTarget('habits.add-button');
  const daysFilterRef = useTourTarget('habits.days-filter');

  useEffect(() => {
    const savedDays = localStorage.getItem(DAYS_KEY);
    if (savedDays) {
      const n = parseInt(savedDays, 10);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage on mount
      if (n >= 1 && n <= 730) setDays(n);
    }
    const savedArchived = localStorage.getItem(SHOW_ARCHIVED_KEY);
    if (savedArchived === '1') setShowArchived(true);
  }, []);

  // Whenever the server hands us a new habits list, drop any stale drag order.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- discard optimistic order once the server-confirmed list arrives
    setDragOrder(null);
  }, [initialHabits]);

  const habits = useMemo(() => {
    if (!dragOrder) return initialHabits;
    const byId = new Map(initialHabits.map((h) => [h.id, h]));
    const ordered = dragOrder
      .map((id) => byId.get(id))
      .filter((h): h is Habit => !!h);
    const seen = new Set(dragOrder);
    return [...ordered, ...initialHabits.filter((h) => !seen.has(h.id))];
  }, [initialHabits, dragOrder]);

  const handleDaysChange = (n: number) => {
    setDays(n);
    localStorage.setItem(DAYS_KEY, String(n));
  };

  const toggleArchived = () => {
    const next = !showArchived;
    setShowArchived(next);
    localStorage.setItem(SHOW_ARCHIVED_KEY, next ? '1' : '0');
  };

  const visibleHabits = useMemo(
    () => (showArchived ? habits : habits.filter((h) => !h.archivedAt)),
    [habits, showArchived]
  );

  const hasArchived = useMemo(() => habits.some((h) => h.archivedAt), [habits]);

  // Chronological order: oldest left, today right.
  const dateColumns = useMemo(() => {
    const cols: string[] = [];
    for (let i = days - 1; i >= 0; i--) cols.push(shiftDate(today, -i));
    return cols;
  }, [today, days]);

  const entryMap = useMemo(() => {
    const map = new Map<string, HabitEntry>();
    for (const e of entries) map.set(`${e.habitId}:${e.date}`, e);
    return map;
  }, [entries]);

  const streaks = useMemo(
    () => computeStreaks(habits, entries, today),
    [habits, entries, today]
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = visibleHabits.findIndex((h) => h.id === active.id);
    const newIndex = visibleHabits.findIndex((h) => h.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reorderedVisible = [...visibleHabits];
    const [moved] = reorderedVisible.splice(oldIndex, 1);
    reorderedVisible.splice(newIndex, 0, moved);

    const visibleIds = new Set(reorderedVisible.map((h) => h.id));
    const merged = [
      ...reorderedVisible,
      ...habits.filter((h) => !visibleIds.has(h.id)),
    ];
    setDragOrder(merged.map((h) => h.id));

    startTransition(async () => {
      const result = await reorderHabits(merged.map((h) => h.id));
      if (result?.error) toast.error(result.error);
      router.refresh();
    });
  };

  if (initialHabits.length === 0) {
    return (
      <>
        <EmptyState onAdd={() => setPickerOpen(true)} buttonRef={addBtnRef} />
        <HabitTemplatesPicker open={pickerOpen} onOpenChange={setPickerOpen} />
      </>
    );
  }

  // Track 1: habit name column (auto-sized to fit longest name).
  // Tracks 2..N+1: one per date, fixed DAY_COL px.
  const gridTemplateColumns = `minmax(${HABIT_COL_MIN}px, max-content) repeat(${dateColumns.length}, ${DAY_COL}px)`;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-foreground/[0.06]">
        <span ref={daysFilterRef}>
          <DaysFilterControl days={days} onChange={handleDaysChange} />
        </span>
        <div className="flex items-center gap-1">
          {hasArchived && (
            <button
              onClick={toggleArchived}
              className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-foreground/60 hover:text-foreground hover:bg-foreground/[0.04] transition-colors"
            >
              {showArchived ? (
                <EyeOff strokeWidth={1.5} className="h-3.5 w-3.5" />
              ) : (
                <Eye strokeWidth={1.5} className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {showArchived ? 'Hide archived' : 'Show archived'}
              </span>
            </button>
          )}
          <button
            ref={addBtnRef}
            onClick={() => setPickerOpen(true)}
            className="ml-1 flex items-center gap-1.5 rounded-lg bg-foreground text-background px-3 py-1.5 text-xs font-medium hover:bg-foreground/90 transition-colors shadow-sm"
          >
            <Plus strokeWidth={2} className="h-3.5 w-3.5" />
            <span>Add habit</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto -mx-1">
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <div className="px-1">
            <div
              className="grid w-fit min-w-full"
              style={{ gridTemplateColumns }}
            >
              {/* Header row */}
              <div className="grid col-span-full grid-cols-subgrid">
                <div
                  className="sticky left-0 z-[2] bg-background"
                  aria-hidden
                />
                {dateColumns.map((date, i) => {
                  const isToday = date === today;
                  const showMonth = i === 0 || date.slice(8, 10) === '01';
                  const { weekday, day } = formatDayHeader(date, showMonth);
                  return (
                    <div
                      key={date}
                      className={`flex flex-col items-center justify-center py-4 leading-tight ${
                        isToday ? TODAY_COLUMN_CLASSES : ''
                      }`}
                    >
                      <span
                        className={`text-[11px] font-mono uppercase tracking-wider ${
                          isToday ? 'text-foreground font-medium' : 'text-foreground/40'
                        }`}
                      >
                        {weekday}
                      </span>
                      <span
                        className={`text-sm tabular-nums whitespace-nowrap mt-1 ${
                          isToday ? 'text-foreground font-medium' : 'text-foreground/70 font-light'
                        }`}
                      >
                        {day}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Habit rows */}
              <SortableContext
                items={visibleHabits.map((h) => h.id)}
                strategy={verticalListSortingStrategy}
              >
                {visibleHabits.map((habit, i) => (
                  <SortableHabitRow
                    key={habit.id}
                    habit={habit}
                    streak={streaks[habit.id] ?? 0}
                    dateColumns={dateColumns}
                    today={today}
                    entryMap={entryMap}
                    tourTargetId={i === 0 ? 'habits.first-row' : undefined}
                  />
                ))}
              </SortableContext>
            </div>
          </div>
        </DndContext>
      </div>

      <HabitTemplatesPicker open={pickerOpen} onOpenChange={setPickerOpen} />
    </div>
  );
}

interface SortableRowProps {
  habit: Habit;
  streak: number;
  dateColumns: string[];
  today: string;
  entryMap: Map<string, HabitEntry>;
  tourTargetId?: string;
}

function SortableHabitRow({ habit, streak, dateColumns, today, entryMap, tourTargetId }: SortableRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: habit.id });

  const tourRef = useTourTarget(tourTargetId ?? null);
  const composedRef = useCallback(
    (el: HTMLElement | null) => {
      setNodeRef(el);
      tourRef(el);
    },
    [setNodeRef, tourRef]
  );

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={composedRef}
      style={style}
      className={`group/row grid col-span-full grid-cols-subgrid ${
        isDragging ? 'opacity-40 z-20 relative' : ''
      }`}
    >
      <HabitColumnHeader
        habit={habit}
        streak={streak}
        dragHandle={{ attributes, listeners }}
      />
      {dateColumns.map((date) => {
        const isToday = date === today;
        return (
          <div
            key={date}
            className={`flex items-center justify-center px-1.5 py-4 ${
              isToday ? TODAY_COLUMN_CLASSES : ''
            }`}
          >
            <HabitCell
              habit={habit}
              date={date}
              value={entryMap.get(`${habit.id}:${date}`)?.value ?? null}
              size="md"
            />
          </div>
        );
      })}
    </div>
  );
}

function EmptyState({
  onAdd,
  buttonRef,
}: {
  onAdd: () => void;
  buttonRef?: (el: HTMLElement | null) => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center space-y-5">
      <div className="text-foreground/20 text-3xl tracking-widest select-none">— · —</div>
      <div className="space-y-1.5 max-w-[28rem]">
        <h2 className="text-lg font-light">Track your habits</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Log a habit every day — checkboxes, numbers, or times. Edit them here or on each
          day&apos;s output view.
        </p>
      </div>
      <button
        ref={buttonRef}
        onClick={onAdd}
        className="flex items-center gap-1.5 rounded-lg bg-foreground text-background px-4 py-2 text-sm font-medium hover:bg-foreground/90 transition-colors"
      >
        <Plus strokeWidth={1.75} className="h-4 w-4" />
        Pick from templates
      </button>
    </div>
  );
}
