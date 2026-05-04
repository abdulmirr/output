'use client';

import { DailyHeader } from '@/components/output/daily-header';
import { OutputSection } from '@/components/output/output-section';
import { LogOffFlow } from '@/components/output/log-off-flow';
import { TodaySidebar } from '@/components/output/today-sidebar';
import type { WorkBlock, DailyLog, DailyTodo, Habit, HabitEntry } from '@/lib/types';

interface OutputPageClientProps {
  initialBlocks: WorkBlock[];
  initialDailyLog: DailyLog | null;
  initialTodos: DailyTodo[];
  initialHabits: Habit[];
  initialHabitEntries: HabitEntry[];
  today: string;
  date: string;
}

export function OutputPageClient({
  initialBlocks,
  initialDailyLog,
  initialTodos,
  initialHabits,
  initialHabitEntries,
  today,
  date,
}: OutputPageClientProps) {
  return (
    <>
      <TodaySidebar
        initialTodos={initialTodos}
        initialHabits={initialHabits}
        initialHabitEntries={initialHabitEntries}
        date={date}
        today={today}
      />

      <div>
        <DailyHeader date={date} />
        <OutputSection initialBlocks={initialBlocks} date={date} />
        <LogOffFlow initialLog={initialDailyLog} today={date} />
      </div>
    </>
  );
}
