import { Suspense } from 'react';
import {
  getBlocksSince,
  getDailyLogsSince,
  getWeeklyTodos,
  getHabits,
  getHabitEntriesForRange,
} from '@/lib/api/queries';
import { getTzOffsetMinutes } from '@/lib/tz';
import { computeStats } from '@/lib/stats';
import { getTodayString } from '@/lib/utils';
import { WeekPageClient } from './page-client';

const INSIGHTS_WINDOW_DAYS = 90;
const HABIT_STREAK_WINDOW_DAYS = 60;

function getMondayInTz(tzOffsetMinutes: number, ref: Date = new Date()): string {
  const localMs = ref.getTime() - tzOffsetMinutes * 60_000;
  const local = new Date(localMs);
  const dow = local.getUTCDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  local.setUTCDate(local.getUTCDate() + diff);
  return local.toISOString().slice(0, 10);
}

function isValidMondayString(s: string | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return false;
  // ISO weekday: Monday = 1
  const isoDay = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  return isoDay === 1;
}

function shiftIsoDate(yyyyMmDd: string, days: number): string {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function WeekData({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const tzOffset = await getTzOffsetMinutes();
  const { week: weekParam } = await searchParams;
  const currentMonday = getMondayInTz(tzOffset);
  const weekStart = isValidMondayString(weekParam) ? weekParam! : currentMonday;

  // Fetch a window broad enough to cover (a) the heatmap in the insights drawer
  // and (b) the previous week for week-over-week deltas, regardless of which
  // historical week the user is browsing.
  const today = new Date();
  const ninetyDaysAgoMs = today.getTime() - INSIGHTS_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  const prevWeekStart = shiftIsoDate(weekStart, -7);
  const prevWeekStartMs = new Date(`${prevWeekStart}T00:00:00Z`).getTime();
  const dataStartMs = Math.min(ninetyDaysAgoMs, prevWeekStartMs);
  const sinceUtcISO = new Date(dataStartMs).toISOString();
  const sinceDate = new Date(dataStartMs).toISOString().slice(0, 10);

  const todayStr = getTodayString(tzOffset);
  // For habit streak computation we need a wider window than the visible week,
  // and it must extend far enough back from today for streaks to be accurate
  // even when the user is browsing past weeks.
  const habitWindowStart = shiftIsoDate(todayStr, -(HABIT_STREAK_WINDOW_DAYS - 1));
  const habitWindowEnd =
    weekStart > todayStr ? shiftIsoDate(weekStart, 6) : todayStr;

  const [blocks, logs, weeklyTodos, habits, habitEntries] = await Promise.all([
    getBlocksSince(sinceUtcISO),
    getDailyLogsSince(sinceDate),
    getWeeklyTodos(weekStart),
    getHabits(),
    getHabitEntriesForRange(habitWindowStart, habitWindowEnd),
  ]);

  const statsData = computeStats(blocks, logs, tzOffset);

  return (
    <WeekPageClient
      key={weekStart}
      data={statsData}
      weekStart={weekStart}
      currentMonday={currentMonday}
      weeklyTodos={weeklyTodos}
      habits={habits}
      habitEntries={habitEntries}
      todayStr={todayStr}
    />
  );
}

export default function WeekPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <WeekData searchParams={searchParams} />
    </Suspense>
  );
}
