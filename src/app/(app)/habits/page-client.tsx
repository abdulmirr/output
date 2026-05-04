'use client';

import { HabitsTable } from '@/components/habits/habits-table';
import type { Habit, HabitEntry } from '@/lib/types';

interface Props {
  habits: Habit[];
  entries: HabitEntry[];
  today: string;
}

export function HabitsPageClient({ habits, entries, today }: Props) {
  const activeCount = habits.filter((h) => !h.archivedAt).length;

  return (
    <div
      className="lg:[width:var(--w)] lg:[margin-left:calc((100%-var(--w))/2)]"
      style={
        { '--w': 'min(960px, calc(100vw - 4rem))' } as React.CSSProperties
      }
    >
      <div className="mb-12 md:mb-16 flex items-baseline justify-between gap-4">
        <h1 className="text-3xl md:text-4xl font-light tracking-tight">Habits</h1>
        {activeCount > 0 && (
          <p className="text-xs font-mono uppercase tracking-wider text-foreground/40">
            {activeCount} active
          </p>
        )}
      </div>

      <HabitsTable habits={habits} entries={entries} today={today} />
    </div>
  );
}
