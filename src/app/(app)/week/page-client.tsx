'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { StatsData } from '@/lib/stats';
import { computeWeekDeltas } from '@/lib/stats';
import type { WeeklyTodo, Habit, HabitEntry } from '@/lib/types';
import { WeekHeader } from '@/components/week/week-header';
import { WeeklyTodos } from '@/components/week/weekly-todos';
import { WeeklyHabits } from '@/components/week/weekly-habits';
import { WeeklyStatsStrip } from '@/components/week/weekly-stats-strip';
import { DayCardRow } from '@/components/week/day-card-row';

interface WeekPageClientProps {
  data: StatsData;
  weekStart: string; // YYYY-MM-DD (Monday)
  currentMonday: string;
  weeklyTodos: WeeklyTodo[];
  habits: Habit[];
  habitEntries: HabitEntry[];
  todayStr: string;
}

function dateStrToLocalDate(s: string): Date {
  // Parse as local-time midnight to keep day-of-month math aligned with the
  // browser's timezone (which matches tz_offset cookie).
  return new Date(`${s}T00:00:00`);
}

function shiftIsoDate(yyyyMmDd: string, days: number): string {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function WeekPageClient({
  data,
  weekStart,
  currentMonday,
  weeklyTodos,
  habits,
  habitEntries,
  todayStr,
}: WeekPageClientProps) {
  const router = useRouter();

  const weekStartDate = useMemo(() => dateStrToLocalDate(weekStart), [weekStart]);
  const weekDates = useMemo(() => {
    const out: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStartDate);
      d.setDate(weekStartDate.getDate() + i);
      out.push(d);
    }
    return out;
  }, [weekStartDate]);
  const weekDateStrings = useMemo(() => weekDates.map(toLocalDateStr), [weekDates]);
  const isCurrentWeek = weekStart === currentMonday;
  const deltas = useMemo(() => computeWeekDeltas(data.days, weekStartDate), [data.days, weekStartDate]);

  const handlePrev = () => {
    router.push(`/week?week=${shiftIsoDate(weekStart, -7)}`);
  };
  const handleNext = () => {
    router.push(`/week?week=${shiftIsoDate(weekStart, 7)}`);
  };
  const handleToday = () => {
    router.push('/week');
  };

  return (
    <div className="space-y-12 md:space-y-14">
      <WeekHeader
        weekStart={weekStartDate}
        isCurrentWeek={isCurrentWeek}
        onPrev={handlePrev}
        onNext={handleNext}
        onToday={handleToday}
        insightsData={data}
      />

      <WeeklyTodos initialTodos={weeklyTodos} weekStart={weekStart} />

      <div className="h-px bg-foreground/[0.06]" />

      <WeeklyStatsStrip
        weekDateStrings={weekDateStrings}
        days={data.days}
        deltas={deltas}
      />

      <DayCardRow
        weekDates={weekDates}
        weekDateStrings={weekDateStrings}
        days={data.days}
        todayStr={todayStr}
      />

      <div className="h-px bg-foreground/[0.06]" />

      <WeeklyHabits
        habits={habits}
        entries={habitEntries}
        weekDateStrings={weekDateStrings}
        todayStr={todayStr}
      />
    </div>
  );
}
