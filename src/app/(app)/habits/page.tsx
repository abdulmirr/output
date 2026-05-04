import { Suspense } from 'react';
import { getHabits, getHabitEntriesForRange } from '@/lib/api/queries';
import { getTodayString } from '@/lib/utils';
import { getTzOffsetMinutes } from '@/lib/tz';
import { HabitsPageClient } from './page-client';

// Always fetch a 60-day window so streak computation is correct even when
// the user filters the table to a smaller range.
const STREAK_WINDOW_DAYS = 60;

function shiftDate(yyyyMmDd: string, days: number): string {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function HabitsData() {
  const tzOffset = await getTzOffsetMinutes();
  const today = getTodayString(tzOffset);
  const startDate = shiftDate(today, -(STREAK_WINDOW_DAYS - 1));

  const [habits, entries] = await Promise.all([
    getHabits(),
    getHabitEntriesForRange(startDate, today),
  ]);

  return <HabitsPageClient habits={habits} entries={entries} today={today} />;
}

export default function HabitsPage() {
  return (
    <Suspense fallback={null}>
      <HabitsData />
    </Suspense>
  );
}
