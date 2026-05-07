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
      {/* Sidebar is intentionally OUTSIDE the zoom wrapper so its
          `position: fixed` keeps docking to the viewport's left edge. */}
      <TodaySidebar
        initialTodos={initialTodos}
        initialHabits={initialHabits}
        initialHabitEntries={initialHabitEntries}
        initialDailyLog={initialDailyLog}
        date={date}
        today={today}
      />

      {/* Scale the today page's main column by 5%. CSS `zoom` scales text,
          components, spacing, and the container width uniformly. The
          slide-in WorkBlockDetailPanel and the AddBlockDialog popup are
          portaled out of this subtree, so their viewport-anchored
          `position: fixed` is unaffected. */}
      <div style={{ zoom: 1.05 }}>
        <DailyHeader date={date} />
        <OutputSection initialBlocks={initialBlocks} date={date} />
        <LogOffFlow initialLog={initialDailyLog} today={date} />
      </div>
    </>
  );
}
