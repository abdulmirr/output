'use server';

import { refresh, updateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { TAG } from '@/lib/api/queries';
import { z } from 'zod';
import type { HabitType } from '@/lib/types';

const UUID = z.uuid();
const DATE_STRING = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD');
const HABIT_TYPE = z.enum(['checkbox', 'number', 'time']);
const HABIT_NAME = z.string().min(1).max(100);
const HABIT_ICON = z.string().min(1).max(50);
const HABIT_CONFIG = z.object({
  unit: z.string().max(20).optional(),
  target: z.number().finite().optional(),
}).strict();

const HABIT_VALUE = z.union([
  z.object({ b: z.boolean() }).strict(),
  z.object({ n: z.number().finite() }).strict(),
  z.object({ t: z.string().regex(/^\d{2}:\d{2}$/) }).strict(),
]);

function invalidateHabits() {
  updateTag(TAG.habits);
}

function invalidateHabitEntries(date?: string) {
  updateTag(TAG.habitEntries);
  if (date) updateTag(`${TAG.habitEntries}:${date}`);
}

export async function createHabit(input: {
  name: string;
  icon: string;
  type: HabitType;
  config?: { unit?: string; target?: number };
}) {
  const parsed = z.object({
    name: HABIT_NAME,
    icon: HABIT_ICON,
    type: HABIT_TYPE,
    config: HABIT_CONFIG.optional(),
  }).safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { count } = await supabase
    .from('habits')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .is('archived_at', null);

  const { data, error } = await supabase.from('habits').insert({
    user_id: user.id,
    name: parsed.data.name.trim(),
    icon: parsed.data.icon,
    type: parsed.data.type,
    config: parsed.data.config ?? {},
    sort_order: count ?? 0,
  }).select('id').single();

  if (error) return { error: error.message };
  invalidateHabits();
  refresh();
  return { success: true, id: data.id as string };
}

export async function updateHabit(
  id: string,
  patch: {
    name?: string;
    icon?: string;
    type?: HabitType;
    config?: { unit?: string; target?: number };
  },
  options?: { force?: boolean }
) {
  const parsedId = UUID.safeParse(id);
  if (!parsedId.success) return { error: 'Invalid ID' };
  const parsed = z.object({
    name: HABIT_NAME.optional(),
    icon: HABIT_ICON.optional(),
    type: HABIT_TYPE.optional(),
    config: HABIT_CONFIG.optional(),
  }).safeParse(patch);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { data: existing, error: fetchErr } = await supabase
    .from('habits')
    .select('type')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();
  if (fetchErr || !existing) return { error: 'Habit not found' };

  const typeChanging = parsed.data.type && parsed.data.type !== existing.type;
  if (typeChanging) {
    const { count } = await supabase
      .from('habit_entries')
      .select('*', { count: 'exact', head: true })
      .eq('habit_id', id)
      .eq('user_id', user.id);
    if ((count ?? 0) > 0 && !options?.force) {
      return {
        error: 'TYPE_CHANGE_HAS_ENTRIES',
        entryCount: count ?? 0,
      };
    }
    if (options?.force && (count ?? 0) > 0) {
      const { error: delErr } = await supabase
        .from('habit_entries')
        .delete()
        .eq('habit_id', id)
        .eq('user_id', user.id);
      if (delErr) return { error: delErr.message };
    }
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.name !== undefined) updates.name = parsed.data.name.trim();
  if (parsed.data.icon !== undefined) updates.icon = parsed.data.icon;
  if (parsed.data.type !== undefined) updates.type = parsed.data.type;
  if (parsed.data.config !== undefined) updates.config = parsed.data.config;

  const { error } = await supabase
    .from('habits')
    .update(updates)
    .eq('id', id)
    .eq('user_id', user.id);
  if (error) return { error: error.message };

  invalidateHabits();
  if (typeChanging && options?.force) invalidateHabitEntries();
  refresh();
  return { success: true };
}

export async function archiveHabit(id: string, archived: boolean) {
  const parsedId = UUID.safeParse(id);
  if (!parsedId.success) return { error: 'Invalid ID' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('habits')
    .update({
      archived_at: archived ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('user_id', user.id);
  if (error) return { error: error.message };

  invalidateHabits();
  refresh();
  return { success: true };
}

export async function deleteHabit(id: string) {
  const parsedId = UUID.safeParse(id);
  if (!parsedId.success) return { error: 'Invalid ID' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('habits')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);
  if (error) return { error: error.message };

  invalidateHabits();
  invalidateHabitEntries();
  refresh();
  return { success: true };
}

export async function reorderHabits(orderedIds: string[]) {
  const parsed = z.array(UUID).min(1).max(100).safeParse(orderedIds);
  if (!parsed.success) return { error: 'Invalid IDs' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const updates = parsed.data.map((id, index) =>
    supabase
      .from('habits')
      .update({ sort_order: index })
      .eq('id', id)
      .eq('user_id', user.id)
  );

  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);
  if (failed?.error) return { error: failed.error.message };

  invalidateHabits();
  refresh();
  return { success: true };
}

export async function upsertHabitEntry(
  habitId: string,
  date: string,
  value: { b: boolean } | { n: number } | { t: string }
) {
  const parsedId = UUID.safeParse(habitId);
  if (!parsedId.success) return { error: 'Invalid habit ID' };
  const parsedDate = DATE_STRING.safeParse(date);
  if (!parsedDate.success) return { error: 'Invalid date' };
  const parsedValue = HABIT_VALUE.safeParse(value);
  if (!parsedValue.success) return { error: 'Invalid value' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('habit_entries')
    .upsert(
      {
        user_id: user.id,
        habit_id: habitId,
        date,
        value: parsedValue.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'habit_id,date' }
    );
  if (error) return { error: error.message };

  invalidateHabitEntries(date);
  refresh();
  return { success: true };
}

export async function deleteHabitEntry(habitId: string, date: string) {
  const parsedId = UUID.safeParse(habitId);
  if (!parsedId.success) return { error: 'Invalid habit ID' };
  const parsedDate = DATE_STRING.safeParse(date);
  if (!parsedDate.success) return { error: 'Invalid date' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('habit_entries')
    .delete()
    .eq('habit_id', habitId)
    .eq('user_id', user.id)
    .eq('date', date);
  if (error) return { error: error.message };

  invalidateHabitEntries(date);
  refresh();
  return { success: true };
}
