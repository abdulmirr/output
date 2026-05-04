import type { Habit, HabitEntry, HabitValue } from '@/lib/types';

function isCompleted(habit: Habit, value: HabitValue): boolean {
  if (habit.type === 'checkbox') {
    return 'b' in value && value.b === true;
  }
  if ('n' in value) return Number.isFinite(value.n);
  if ('t' in value) return /^\d{2}:\d{2}$/.test(value.t);
  return false;
}

function shiftDate(yyyyMmDd: string, days: number): string {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function computeStreaks(
  habits: Habit[],
  entries: HabitEntry[],
  today: string,
): Record<string, number> {
  const byHabitDate = new Map<string, HabitValue>();
  for (const e of entries) {
    byHabitDate.set(`${e.habitId}:${e.date}`, e.value);
  }

  const streaks: Record<string, number> = {};
  for (const habit of habits) {
    let count = 0;
    let cursor = today;
    const todayValue = byHabitDate.get(`${habit.id}:${today}`);
    const todayPasses = todayValue ? isCompleted(habit, todayValue) : false;
    if (!todayPasses) cursor = shiftDate(today, -1);
    while (count < 60) {
      const value = byHabitDate.get(`${habit.id}:${cursor}`);
      if (!value || !isCompleted(habit, value)) break;
      count += 1;
      cursor = shiftDate(cursor, -1);
    }
    streaks[habit.id] = count;
  }
  return streaks;
}
