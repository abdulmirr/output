'use client';

import { useMemo, useState } from 'react';
import type { Habit, HabitEntry } from '@/lib/types';
import { computeStreaks } from '@/lib/habits/streak';
import { HabitCell } from './habit-cell';
import { HabitTemplatesPicker } from './habit-templates-picker';
import { HabitIcon } from '@/lib/habits/icons';
import { Flame } from 'lucide-react';

interface Props {
  habits: Habit[];
  entries: HabitEntry[]; // entries within streak window (for streak calc)
  date: string;
  today: string;
}

export function HabitsSection({ habits, entries, date, today }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const activeHabits = useMemo(
    () => habits.filter((h) => !h.archivedAt),
    [habits]
  );

  const streaks = useMemo(
    () => computeStreaks(habits, entries, today),
    [habits, entries, today]
  );

  const entriesForDate = useMemo(() => {
    const map = new Map<string, HabitEntry>();
    for (const e of entries) {
      if (e.date === date) map.set(e.habitId, e);
    }
    return map;
  }, [entries, date]);

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-normal uppercase tracking-wider text-foreground/70">
        Habits
      </h3>

      {activeHabits.length === 0 ? (
        <button
          onClick={() => setPickerOpen(true)}
          className="w-full rounded-lg border border-dashed border-border px-4 py-3 text-left text-xs text-muted-foreground hover:bg-foreground/[0.03] hover:text-foreground transition-colors"
        >
          No habits yet. Click to pick from templates →
        </button>
      ) : (
        <div className="space-y-0">
          {activeHabits.map((habit) => {
            const value = entriesForDate.get(habit.id)?.value ?? null;
            const streak = streaks[habit.id] ?? 0;
            return (
              <div
                key={habit.id}
                className="group/row flex items-center gap-2 -mx-2 px-2 py-1.5 rounded-md hover:bg-foreground/[0.03] transition-colors"
              >
                <HabitIcon
                  name={habit.icon}
                  strokeWidth={1.5}
                  className="h-3.5 w-3.5 text-foreground/55 shrink-0"
                />
                <span className="text-sm font-light text-foreground/85 truncate flex-1 min-w-0">
                  {habit.name}
                </span>
                {habit.type === 'checkbox' && streak >= 2 && (
                  <span
                    className="inline-flex items-center gap-0.5 text-[10px] font-mono text-foreground/50 tabular-nums shrink-0"
                    title={`${streak}-day streak`}
                  >
                    <Flame
                      className="h-3 w-3"
                      strokeWidth={1.75}
                      aria-hidden
                    />
                    {streak}
                  </span>
                )}
                <div className="shrink-0 w-14 flex items-center justify-end">
                  <HabitCell habit={habit} date={date} value={value} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <HabitTemplatesPicker open={pickerOpen} onOpenChange={setPickerOpen} />
    </div>
  );
}
