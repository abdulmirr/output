'use client';

import { useMemo } from 'react';
import type { Habit, HabitEntry } from '@/lib/types';
import { HabitCell } from '@/components/habits/habit-cell';
import { HabitIcon } from '@/lib/habits/icons';
import { computeStreaks } from '@/lib/habits/streak';
import { Flame } from 'lucide-react';
import { useTourTarget } from '@/components/tour/use-tour';

interface WeeklyHabitsProps {
  habits: Habit[];
  entries: HabitEntry[];
  weekDateStrings: string[]; // Mon..Sun, length 7
  todayStr: string;
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function WeeklyHabits({
  habits,
  entries,
  weekDateStrings,
  todayStr,
}: WeeklyHabitsProps) {
  const tourRef = useTourTarget('week.weekly-habits');
  const visibleHabits = useMemo(() => habits.filter((h) => !h.archivedAt), [habits]);

  const entryMap = useMemo(() => {
    const map = new Map<string, HabitEntry>();
    for (const e of entries) {
      map.set(`${e.habitId}:${e.date}`, e);
    }
    return map;
  }, [entries]);

  const streaks = useMemo(
    () => computeStreaks(habits, entries, todayStr),
    [habits, entries, todayStr],
  );

  if (visibleHabits.length === 0) {
    // Keep the section mounted so the product tour can anchor on it. Renders
    // a soft placeholder until the user adds their first habit.
    return (
      <section ref={tourRef} className="space-y-3">
        <h2 className="text-sm font-normal uppercase tracking-wider text-foreground/70">
          Habits
        </h2>
        <p className="text-xs font-light text-foreground/40">
          No habits yet — add one on the Habits tab to see your week here.
        </p>
      </section>
    );
  }

  return (
    <section ref={tourRef} className="space-y-4">
      <h2 className="text-sm font-normal uppercase tracking-wider text-foreground/70">
        Habits
      </h2>

      <div className="space-y-0.5">
        {/* Day labels */}
        <div className="grid grid-cols-[minmax(0,1.5fr)_repeat(7,minmax(0,1fr))] gap-1 px-1 pb-1">
          <div />
          {weekDateStrings.map((d, i) => {
            const isToday = d === todayStr;
            const isFuture = d > todayStr;
            return (
              <div
                key={d}
                className={`text-center text-[10px] font-mono uppercase tracking-wider ${
                  isToday
                    ? 'text-foreground/70'
                    : isFuture
                    ? 'text-foreground/15'
                    : 'text-foreground/30'
                }`}
              >
                {DAY_LABELS[i]}
              </div>
            );
          })}
        </div>

        {/* Habit rows */}
        {visibleHabits.map((habit) => {
          const streak = streaks[habit.id] ?? 0;
          return (
            <div
              key={habit.id}
              className="grid grid-cols-[minmax(0,1.5fr)_repeat(7,minmax(0,1fr))] gap-1 items-center py-1.5 rounded-md hover:bg-foreground/[0.02] transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0 px-1">
                <HabitIcon
                  name={habit.icon}
                  strokeWidth={1.5}
                  className="h-3.5 w-3.5 text-foreground/60 shrink-0"
                />
                <span className="text-xs font-light truncate text-foreground/90">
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
              </div>
              {weekDateStrings.map((date) => {
                const isFuture = date > todayStr;
                return (
                  <div
                    key={date}
                    className={`flex items-center justify-center ${
                      isFuture ? 'opacity-40 pointer-events-none' : ''
                    }`}
                  >
                    <HabitCell
                      habit={habit}
                      date={date}
                      value={entryMap.get(`${habit.id}:${date}`)?.value ?? null}
                    />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
