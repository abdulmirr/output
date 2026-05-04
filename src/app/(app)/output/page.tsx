import { Suspense } from 'react';
import { getBlocksForDate, getDailyLog, getTodosForDate, getHabits, getHabitEntriesForRange } from '@/lib/api/queries';
import { getTodayString } from '@/lib/utils';
import { getTzOffsetMinutes } from '@/lib/tz';
import { OutputPageClient } from './page-client';

const HABIT_STREAK_WINDOW_DAYS = 60;

function shiftDate(yyyyMmDd: string, days: number): string {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export const unstable_instant = {
  prefetch: 'static',
  unstable_disableBuildValidation: true,
};

async function OutputData({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const tzOffset = await getTzOffsetMinutes();
  const today = getTodayString(tzOffset);
  const { date: dateParam } = await searchParams;
  const date = dateParam ?? today;

  const habitWindowStart = shiftDate(today, -(HABIT_STREAK_WINDOW_DAYS - 1));

  const [blocks, dailyLog, todos, habits, habitEntries] = await Promise.all([
    getBlocksForDate(date, tzOffset),
    getDailyLog(date),
    getTodosForDate(date),
    getHabits(),
    getHabitEntriesForRange(habitWindowStart, today),
  ]);

  return (
    <OutputPageClient
      key={date}
      initialBlocks={blocks}
      initialDailyLog={dailyLog}
      initialTodos={todos}
      initialHabits={habits}
      initialHabitEntries={habitEntries}
      today={today}
      date={date}
    />
  );
}

export default function OutputPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <OutputData searchParams={searchParams} />
    </Suspense>
  );
}
