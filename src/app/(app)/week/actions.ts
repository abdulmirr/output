'use server';

import { updateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { TAG } from '@/lib/api/queries';
import { z } from 'zod';

function invalidateWeeklyTodos() {
  updateTag(TAG.weeklyTodos);
}

const DATE_STRING = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD');
const UUID = z.uuid();

export async function addWeeklyTodo(weekStart: string, taskText: string) {
  const parsedDate = DATE_STRING.safeParse(weekStart);
  if (!parsedDate.success) return { error: 'Invalid week_start format' };
  const parsedText = z.string().min(1).max(500).safeParse(taskText);
  if (!parsedText.success) return { error: parsedText.error.issues[0].message };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { count } = await supabase
    .from('weekly_todos')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('week_start', weekStart);

  const { error } = await supabase.from('weekly_todos').insert({
    user_id: user.id,
    week_start: weekStart,
    task_text: taskText.trim(),
    completed: false,
    sort_order: count || 0,
  });

  if (error) return { error: error.message };
  invalidateWeeklyTodos();
  return { success: true };
}

export async function toggleWeeklyTodo(id: string, completed: boolean) {
  const parsedId = UUID.safeParse(id);
  if (!parsedId.success) return { error: 'Invalid ID' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('weekly_todos')
    .update({ completed })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  invalidateWeeklyTodos();
  return { success: true };
}

export async function updateWeeklyTodo(id: string, taskText: string) {
  const parsedId = UUID.safeParse(id);
  if (!parsedId.success) return { error: 'Invalid ID' };
  const parsedText = z.string().min(1).max(500).safeParse(taskText);
  if (!parsedText.success) return { error: parsedText.error.issues[0].message };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('weekly_todos')
    .update({ task_text: taskText.trim() })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  invalidateWeeklyTodos();
  return { success: true };
}

export async function removeWeeklyTodo(id: string) {
  const parsedId = UUID.safeParse(id);
  if (!parsedId.success) return { error: 'Invalid ID' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('weekly_todos')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  invalidateWeeklyTodos();
  return { success: true };
}

export async function reorderWeeklyTodos(orderedIds: string[]) {
  const parsed = z.array(UUID).min(1).max(50).safeParse(orderedIds);
  if (!parsed.success) return { error: 'Invalid IDs' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const updates = parsed.data.map((id, index) =>
    supabase
      .from('weekly_todos')
      .update({ sort_order: index })
      .eq('id', id)
      .eq('user_id', user.id)
  );

  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);
  if (failed?.error) return { error: failed.error.message };

  invalidateWeeklyTodos();
  return { success: true };
}

export async function moveWeeklyTodoToNextWeek(id: string) {
  const parsedId = UUID.safeParse(id);
  if (!parsedId.success) return { error: 'Invalid ID' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { data: todo } = await supabase
    .from('weekly_todos')
    .select('week_start')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (!todo) return { error: 'Todo not found' };

  const next = new Date(`${todo.week_start}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 7);
  const nextWeekStart = next.toISOString().split('T')[0];

  const { count } = await supabase
    .from('weekly_todos')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('week_start', nextWeekStart);

  const { error } = await supabase
    .from('weekly_todos')
    .update({
      week_start: nextWeekStart,
      sort_order: count || 0,
    })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { error: error.message };
  invalidateWeeklyTodos();
  return { success: true };
}
