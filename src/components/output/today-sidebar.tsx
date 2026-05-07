'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, Menu } from 'lucide-react';
import { DailyTodos } from './daily-todos';
import { DailyNotes } from './daily-notes';
import { HabitsSection } from '@/components/habits/habits-section';
import { useTourTarget } from '@/components/tour/use-tour';
import { useResolvedStep } from '@/components/tour/use-tour';
import type { DailyTodo, Habit, HabitEntry, DailyLog } from '@/lib/types';

interface TodaySidebarProps {
  initialTodos: DailyTodo[];
  initialHabits: Habit[];
  initialHabitEntries: HabitEntry[];
  initialDailyLog: DailyLog | null;
  date: string;
  today: string;
}

const STORAGE_KEY = 'today-sidebar-open';

export function TodaySidebar({
  initialTodos,
  initialHabits,
  initialHabitEntries,
  initialDailyLog,
  date,
  today,
}: TodaySidebarProps) {
  const [open, setOpen] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const sidebarRef = useTourTarget('output.today-sidebar');
  const tourStep = useResolvedStep();

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'false') setOpen(false);
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, String(open));
    } catch {}
  }, [open, hydrated]);

  // Force-open while the tour is highlighting the sidebar so the spotlight
  // has a meaningful surface to target. Derived (not stored) so the user's
  // preference is preserved once the tour moves on.
  const tourForcesOpen = tourStep?.targetId === 'output.today-sidebar';
  const displayOpen = open || tourForcesOpen;

  return (
    <aside
      ref={sidebarRef}
      className={`fixed left-0 top-14 bottom-0 z-30 hidden md:flex flex-col bg-background overflow-hidden transition-[width] duration-200 ease-in-out ${
        displayOpen ? 'w-[300px]' : 'w-14'
      }`}
    >
      {/* Toggle button. Anchored left at the avatar position when collapsed
          (pl-6 keeps the icon centered under the avatar: 24 + p-1 4 + icon 20
          → center x≈38). When expanded, anchored to the right edge so it
          lands at the top-right corner as a left-arrow "collapse" affordance.
          right-[22px] makes its 20px icon center sit on the same vertical
          line as the To-do "+" button below it: panel width 300 − content
          padding 24 − half of the +'s 24px button (12) = icon center 36px
          from the right; toggle has p-1 + 20px icon = 28px wide, so its
          right offset = 36 − 14 = 22. */}
      <button
        onClick={() => setOpen((v) => !v)}
        className={`absolute top-1.5 z-10 p-1 rounded-md text-foreground/40 hover:text-foreground hover:bg-foreground/[0.05] transition-colors ${
          displayOpen ? 'right-[22px]' : 'left-6'
        }`}
        title={displayOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        aria-label={displayOpen ? 'Collapse sidebar' : 'Expand sidebar'}
      >
        {displayOpen ? (
          <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
        ) : (
          <Menu className="h-5 w-5" strokeWidth={1.5} />
        )}
      </button>

      {/* Always mounted so it can slide in. Fixed w-[300px] (cross-axis in
          flex-col) keeps its layout stable while the aside width animates;
          aside `overflow-hidden` clips it when collapsed. Transform-only keeps
          this on the compositor so it stays smooth alongside the aside's width
          animation. pt-14 reserves space for the absolutely-positioned toggle
          row at the top while letting the To do / Habits / Notes content sit
          high in the panel. */}
      <div
        aria-hidden={!displayOpen}
        style={{ willChange: 'transform' }}
        className={`flex-1 min-h-0 w-[300px] overflow-y-auto px-6 pb-12 pt-[50px] space-y-12 transition-transform duration-200 ease-in-out ${
          displayOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
      >
        <DailyTodos initialTodos={initialTodos} today={date} />
        <HabitsSection
          habits={initialHabits}
          entries={initialHabitEntries}
          date={date}
          today={today}
        />
        <DailyNotes
          initialNotes={initialDailyLog?.dailyThoughts ?? ''}
          date={date}
        />
      </div>
    </aside>
  );
}
