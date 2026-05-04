'use server';

import { updateTag } from 'next/cache';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TAG } from '@/lib/api/queries';
import { HABIT_PRESETS } from '@/lib/habits/presets';
import { CURRENT_TOUR_VERSION } from '@/lib/tour/tour-types';
import { z } from 'zod';

const RoleSchema = z.enum(['founder', 'developer', 'designer', 'student', 'creator', 'other']);
const GoalSchema = z.number().int().min(1).max(8);
const WorkWindowSchema = z.enum(['mornings', 'afternoons', 'evenings', 'split', 'flexible']);
const TourStageSchema = z.enum(['output', 'week', 'habits', 'tasks', 'done']);
const TourProgressSchema = z.object({
  stage: TourStageSchema,
  step: z.number().int().min(0).max(20),
  skipped: z.boolean(),
});
const ProfileDetailsSchema = z.object({
  preferredName: z.string().trim().max(40).nullable().optional(),
  focusArea: z.string().trim().max(80).nullable().optional(),
  workWindow: WorkWindowSchema.nullable().optional(),
});

export async function saveRole(role: string) {
  const parsed = RoleSchema.safeParse(role);
  if (!parsed.success) return { error: 'Invalid role' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('profiles')
    .update({ role: parsed.data })
    .eq('id', user.id);

  if (error) return { error: 'Could not save role' };
  return { success: true };
}

export async function saveDailyGoal(hours: number) {
  const parsed = GoalSchema.safeParse(hours);
  if (!parsed.success) return { error: 'Invalid goal' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('profiles')
    .update({ daily_goal_hours: parsed.data })
    .eq('id', user.id);

  if (error) return { error: 'Could not save goal' };
  return { success: true };
}

export async function completeOnboarding(options?: { startTour?: boolean }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const tourProgress = options?.startTour
    ? { stage: 'output', step: 0, skipped: false }
    : { stage: 'done', step: 0, skipped: true };

  const { error } = await supabase
    .from('profiles')
    .update({ onboarding_completed: true, tour_progress: tourProgress })
    .eq('id', user.id);

  if (error) return { error: 'Could not complete onboarding' };

  const cookieStore = await cookies();
  cookieStore.set('output-onboarding-done', '1', {
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
  });

  updateTag(TAG.profile);
  return { success: true };
}

export async function restoreOnboardingCookie() {
  const cookieStore = await cookies();
  cookieStore.set('output-onboarding-done', '1', {
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
  });
}

export async function saveProfileDetails(details: {
  preferredName?: string | null;
  focusArea?: string | null;
  workWindow?: 'mornings' | 'afternoons' | 'evenings' | 'split' | 'flexible' | null;
}) {
  const parsed = ProfileDetailsSchema.safeParse(details);
  if (!parsed.success) return { error: 'Invalid profile details' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const payload: Record<string, unknown> = {};
  if (parsed.data.preferredName !== undefined) {
    payload.preferred_name = parsed.data.preferredName || null;
  }
  if (parsed.data.focusArea !== undefined) {
    payload.focus_area = parsed.data.focusArea || null;
  }
  if (parsed.data.workWindow !== undefined) {
    payload.work_window = parsed.data.workWindow;
  }
  if (Object.keys(payload).length === 0) return { success: true };

  const { error } = await supabase.from('profiles').update(payload).eq('id', user.id);
  if (error) return { error: 'Could not save details' };
  return { success: true };
}

export async function saveStarterHabits(presetNames: string[]) {
  const parsed = z.array(z.string().min(1).max(100)).max(20).safeParse(presetNames);
  if (!parsed.success) return { error: 'Invalid selection' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const presetByName = new Map(HABIT_PRESETS.map((p) => [p.name, p]));
  const rows = parsed.data
    .map((name, i) => {
      const preset = presetByName.get(name);
      if (!preset) return null;
      return {
        user_id: user.id,
        name: preset.name,
        icon: preset.icon,
        type: preset.type,
        config: preset.config ?? {},
        sort_order: i,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (rows.length === 0) return { success: true };

  const { error } = await supabase.from('habits').insert(rows);
  if (error) return { error: 'Could not save habits' };

  updateTag(TAG.habits);
  return { success: true };
}

export async function bumpTourVersion() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('profiles')
    .update({ tour_version: CURRENT_TOUR_VERSION })
    .eq('id', user.id);

  if (error) return { error: 'Could not bump tour version' };
  updateTag(TAG.profile);
  return { success: true };
}

export async function updateTourProgress(progress: {
  stage: 'output' | 'week' | 'habits' | 'tasks' | 'done';
  step: number;
  skipped: boolean;
}) {
  const parsed = TourProgressSchema.safeParse(progress);
  if (!parsed.success) return { error: 'Invalid progress' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('profiles')
    .update({ tour_progress: parsed.data })
    .eq('id', user.id);

  if (error) return { error: 'Could not update tour progress' };
  return { success: true };
}

export async function resetTour() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('profiles')
    .update({
      tour_progress: { stage: 'output', step: 0, skipped: false },
      tour_version: CURRENT_TOUR_VERSION,
    })
    .eq('id', user.id);

  if (error) return { error: 'Could not reset tour' };
  updateTag(TAG.profile);
  return { success: true };
}

export async function markFirstBlockCompleted() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase
    .from('profiles')
    .update({ has_completed_first_block: true })
    .eq('id', user.id);

  if (error) return { error: 'Could not update profile' };
  updateTag(TAG.profile);
  return { success: true };
}
