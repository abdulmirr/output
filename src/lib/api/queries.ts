import { cache } from 'react';
import { cacheLife, cacheTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { cachedQuery } from '@/lib/cache/persistent-cache';
import type { WorkBlock, Task, TaskFolder, DailyLog, DailyTodo, WeeklyTodo, UserProfile, TourProgress, WorkWindow, Habit, HabitEntry, HabitValue } from '@/lib/types';
import { getLocalDayUtcRange } from '@/lib/utils';

// ── Tag constants ──

export const TAG = {
  profile: 'profile',
  blocks: 'blocks',
  tasks: 'tasks',
  folders: 'folders',
  dailyLogs: 'daily-logs',
  dailyTodos: 'daily-todos',
  weeklyTodos: 'weekly-todos',
  habits: 'habits',
  habitEntries: 'habit-entries',
} as const;

// ── Work Blocks ──

export async function getBlocksForDate(date: string, tzOffsetMinutes = 0): Promise<WorkBlock[]> {
  'use cache: private';
  cacheTag(TAG.blocks, `${TAG.blocks}:${date}`);
  cacheLife('minutes');

  return cachedQuery(['blocks-for-date', date, tzOffsetMinutes], async () => {
    const supabase = await createClient();
    const { startUtc, endUtc } = getLocalDayUtcRange(date, tzOffsetMinutes);
    const { data, error } = await supabase
      .from('work_blocks')
      .select('*')
      .eq('status', 'completed')
      .gte('start_time', startUtc)
      .lt('start_time', endUtc)
      .order('start_time', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapWorkBlock);
  });
}

export async function getAllBlocks(): Promise<WorkBlock[]> {
  'use cache: private';
  cacheTag(TAG.blocks);
  cacheLife('minutes');

  return cachedQuery(['all-blocks'], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('work_blocks')
      .select('*')
      .eq('status', 'completed')
      .order('start_time', { ascending: false });

    if (error) throw error;
    return (data || []).map(mapWorkBlock);
  });
}

export async function getBlocksSince(sinceUtcISO: string): Promise<WorkBlock[]> {
  'use cache: private';
  cacheTag(TAG.blocks);
  cacheLife('minutes');

  return cachedQuery(['blocks-since', sinceUtcISO], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('work_blocks')
      .select('*')
      .eq('status', 'completed')
      .gte('start_time', sinceUtcISO)
      .order('start_time', { ascending: false });

    if (error) throw error;
    return (data || []).map(mapWorkBlock);
  });
}

export async function getBlocksBetween(startUtcISO: string, endUtcISO: string): Promise<WorkBlock[]> {
  'use cache: private';
  cacheTag(TAG.blocks);
  cacheLife('minutes');

  return cachedQuery(['blocks-between', startUtcISO, endUtcISO], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('work_blocks')
      .select('*')
      .eq('status', 'completed')
      .gte('start_time', startUtcISO)
      .lt('start_time', endUtcISO)
      .order('start_time', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapWorkBlock);
  });
}

// ── Task Folders ──

export async function getTaskFolders(): Promise<TaskFolder[]> {
  'use cache: private';
  cacheTag(TAG.folders);
  cacheLife('hours');

  return cachedQuery(['task-folders'], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('task_folders')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapTaskFolder);
  });
}

// ── Tasks ──

export async function getTasks(): Promise<Task[]> {
  'use cache: private';
  cacheTag(TAG.tasks);
  cacheLife('minutes');

  return cachedQuery(['tasks'], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .neq('status', 'deleted')
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapTask);
  });
}

export async function getCompletedTasks(): Promise<Task[]> {
  'use cache: private';
  cacheTag(TAG.tasks);
  cacheLife('minutes');

  return cachedQuery(['completed-tasks'], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('status', 'completed')
      .order('completed_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(mapTask);
  });
}

// ── Daily Logs ──

export async function getDailyLog(date: string): Promise<DailyLog | null> {
  'use cache: private';
  cacheTag(TAG.dailyLogs, `${TAG.dailyLogs}:${date}`);
  cacheLife('minutes');

  return cachedQuery(['daily-log', date], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('date', date)
      .single();

    if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
    return data ? mapDailyLog(data) : null;
  });
}

export async function getAllDailyLogs(): Promise<Record<string, DailyLog>> {
  'use cache: private';
  cacheTag(TAG.dailyLogs);
  cacheLife('minutes');

  return cachedQuery(['all-daily-logs'], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('daily_logs')
      .select('*')
      .order('date', { ascending: false });

    if (error) throw error;
    const logs: Record<string, DailyLog> = {};
    (data || []).forEach((row) => {
      const log = mapDailyLog(row);
      logs[log.date] = log;
    });
    return logs;
  });
}

export async function getDailyLogsSince(sinceDate: string): Promise<Record<string, DailyLog>> {
  'use cache: private';
  cacheTag(TAG.dailyLogs);
  cacheLife('minutes');

  return cachedQuery(['daily-logs-since', sinceDate], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('daily_logs')
      .select('*')
      .gte('date', sinceDate)
      .order('date', { ascending: false });

    if (error) throw error;
    const logs: Record<string, DailyLog> = {};
    (data || []).forEach((row) => {
      const log = mapDailyLog(row);
      logs[log.date] = log;
    });
    return logs;
  });
}

export async function getDailyLogsBetween(startDate: string, endDate: string): Promise<Record<string, DailyLog>> {
  'use cache: private';
  cacheTag(TAG.dailyLogs);
  cacheLife('minutes');

  return cachedQuery(['daily-logs-between', startDate, endDate], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('daily_logs')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false });

    if (error) throw error;
    const logs: Record<string, DailyLog> = {};
    (data || []).forEach((row) => {
      const log = mapDailyLog(row);
      logs[log.date] = log;
    });
    return logs;
  });
}

// ── Daily Todos ──

export async function getTodosForDate(date: string): Promise<DailyTodo[]> {
  'use cache: private';
  cacheTag(TAG.dailyTodos, `${TAG.dailyTodos}:${date}`);
  cacheLife('minutes');

  return cachedQuery(['todos-for-date', date], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('daily_todos')
      .select('*')
      .eq('date', date)
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapDailyTodo);
  });
}

export async function getAllDailyTodos(): Promise<DailyTodo[]> {
  'use cache: private';
  cacheTag(TAG.dailyTodos);
  cacheLife('minutes');

  return cachedQuery(['all-daily-todos'], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('daily_todos')
      .select('*')
      .order('date', { ascending: false })
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapDailyTodo);
  });
}

// ── Weekly Todos ──

export async function getWeeklyTodos(weekStart: string): Promise<WeeklyTodo[]> {
  'use cache: private';
  cacheTag(TAG.weeklyTodos, `${TAG.weeklyTodos}:${weekStart}`);
  cacheLife('minutes');

  return cachedQuery(['weekly-todos', weekStart], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('weekly_todos')
      .select('*')
      .eq('week_start', weekStart)
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapWeeklyTodo);
  });
}

// ── Habits ──

export async function getHabits(): Promise<Habit[]> {
  'use cache: private';
  cacheTag(TAG.habits);
  cacheLife('minutes');

  return cachedQuery(['habits'], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('habits')
      .select('*')
      .order('archived_at', { ascending: true, nullsFirst: true })
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapHabit);
  });
}

export async function getHabitEntriesForDate(date: string): Promise<HabitEntry[]> {
  'use cache: private';
  cacheTag(TAG.habitEntries, `${TAG.habitEntries}:${date}`);
  cacheLife('minutes');

  return cachedQuery(['habit-entries-for-date', date], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('habit_entries')
      .select('*')
      .eq('date', date);

    if (error) throw error;
    return (data || []).map(mapHabitEntry);
  });
}

export async function getHabitEntriesForRange(
  startDate: string,
  endDate: string
): Promise<HabitEntry[]> {
  'use cache: private';
  cacheTag(TAG.habitEntries);
  cacheLife('minutes');

  return cachedQuery(['habit-entries-for-range', startDate, endDate], async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('habit_entries')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false });

    if (error) throw error;
    return (data || []).map(mapHabitEntry);
  });
}

// ── Profile ──
// Kept as a per-request React cache() (not `use cache`) because it's used by
// auth helpers (getTzOffsetMinutes) that themselves run inside tz-cookie paths.
// The profile is read once per request via request-level memoization.

export const getProfile = cache(async (): Promise<UserProfile | null> => {
  return cachedQuery(['profile'], async () => {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) return null;
    return mapProfile(data);
  });
});

// ── Mappers (DB row → TypeScript interface) ──

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapWorkBlock(row: any): WorkBlock {
  return {
    id: row.id,
    title: row.title,
    startTime: new Date(row.start_time),
    endTime: row.end_time ? new Date(row.end_time) : null,
    duration: row.duration,
    type: row.type,
    plannedDuration: row.planned_duration,
    focusScore: row.focus_score,
    thoughts: row.thoughts,
    status: row.status,
    quality: row.quality ?? null,
    createdAt: new Date(row.created_at),
  };
}

function mapTaskFolder(row: any): TaskFolder {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    sortOrder: row.sort_order,
    isDefault: row.is_default,
    createdAt: new Date(row.created_at),
  };
}

function mapTask(row: any): Task {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    dueDate: row.due_date ? new Date(row.due_date) : null,
    status: row.status,
    folderId: row.folder_id,
    estimatedDuration: row.estimated_duration,
    sortOrder: row.sort_order ?? 0,
    createdAt: new Date(row.created_at),
    completedAt: row.completed_at ? new Date(row.completed_at) : null,
  };
}

function mapDailyLog(row: any): DailyLog {
  return {
    id: row.id,
    date: row.date,
    dailyThoughts: row.daily_thoughts || '',
    dailyFocusScore: row.daily_focus_score,
    dailyReflection: row.daily_reflection,
    loggedOff: row.logged_off,
    createdAt: new Date(row.created_at),
  };
}

function mapDailyTodo(row: any): DailyTodo {
  return {
    id: row.id,
    taskText: row.task_text,
    completed: row.completed,
    order: row.sort_order,
    date: row.date,
    taskId: row.task_id ?? null,
  };
}

function mapWeeklyTodo(row: any): WeeklyTodo {
  return {
    id: row.id,
    taskText: row.task_text,
    completed: row.completed,
    order: row.sort_order,
    weekStart: row.week_start,
    taskId: row.task_id ?? null,
  };
}

function mapHabit(row: any): Habit {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    type: row.type,
    config: row.config ?? {},
    sortOrder: row.sort_order,
    archivedAt: row.archived_at ? new Date(row.archived_at) : null,
    createdAt: new Date(row.created_at),
  };
}

function mapHabitEntry(row: any): HabitEntry {
  return {
    id: row.id,
    habitId: row.habit_id,
    date: row.date,
    value: row.value as HabitValue,
  };
}

function mapProfile(row: any): UserProfile {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    theme: row.theme || 'light-grid',
    createdAt: new Date(row.created_at),
    role: row.role ?? null,
    dailyGoalHours: row.daily_goal_hours ?? 4,
    timezone: row.timezone ?? null,
    onboardingCompleted: row.onboarding_completed ?? false,
    hasCompletedFirstBlock: row.has_completed_first_block ?? false,
    preferredName: row.preferred_name ?? null,
    focusArea: row.focus_area ?? null,
    workWindow: (row.work_window ?? null) as WorkWindow | null,
    tourProgress: normalizeTourProgress(row.tour_progress),
    tourVersion: typeof row.tour_version === 'number' ? row.tour_version : 0,
  };
}

const TOUR_STAGES = ['output', 'week', 'habits', 'tasks', 'done'] as const;

function normalizeTourProgress(raw: unknown): TourProgress {
  if (!raw || typeof raw !== 'object') {
    return { stage: 'done', step: 0, skipped: false };
  }
  const r = raw as Record<string, unknown>;
  const stage = (TOUR_STAGES as readonly string[]).includes(r.stage as string)
    ? (r.stage as TourProgress['stage'])
    : 'done';
  const step = typeof r.step === 'number' ? r.step : 0;
  const skipped = typeof r.skipped === 'boolean' ? r.skipped : false;
  return { stage, step, skipped };
}
