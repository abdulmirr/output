'use client';

import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { DailyTodos } from './daily-todos';
import { HabitsSection } from '@/components/habits/habits-section';
import { useTourTarget } from '@/components/tour/use-tour';
import { useResolvedStep } from '@/components/tour/use-tour';
import type { DailyTodo, Habit, HabitEntry } from '@/lib/types';

interface TodaySidebarProps {
  initialTodos: DailyTodo[];
  initialHabits: Habit[];
  initialHabitEntries: HabitEntry[];
  date: string;
  today: string;
}

const STORAGE_KEY = 'today-sidebar-open';

export function TodaySidebar({
  initialTodos,
  initialHabits,
  initialHabitEntries,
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
      {/* Toggle pinned just below the profile picture in the navbar.
          pl-6 keeps the icon centered under the avatar (px-6=24 + p-1=4 + icon 20 → center x=38). */}
      <div className="pt-3 pl-6 shrink-0">
        <button
          onClick={() => setOpen((v) => !v)}
          className="p-1 rounded-md text-foreground/40 hover:text-foreground hover:bg-foreground/[0.05] transition-colors"
          title={displayOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-label={displayOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          <Menu className="h-5 w-5" strokeWidth={1.5} />
        </button>
      </div>

      {/* Always mounted so it can slide in. Fixed w-[300px] (cross-axis in flex-col) keeps its
          layout stable while the aside width animates; aside `overflow-hidden` clips it when
          collapsed. Transform-only keeps this on the compositor so it stays smooth alongside
          the aside's width animation. pt aligns "To do" h3 with "Output" h3 in the main column:
          aside top (56) + button container (pt-3 12 + button 28 = 40) + pt-[176px] = 272 = main "Output" y. */}
      <div
        aria-hidden={!displayOpen}
        style={{ willChange: 'transform' }}
        className={`flex-1 min-h-0 w-[300px] overflow-y-auto px-6 pb-12 pt-[176px] space-y-14 transition-transform duration-200 ease-in-out ${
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
      </div>
    </aside>
  );
}
