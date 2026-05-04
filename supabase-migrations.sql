-- Migrations to apply against the existing live database.
-- Run each section in the Supabase SQL Editor.

-- ============================================
-- Tighten work_blocks.focus_score from 1-10 to 1-5
-- ============================================
-- First clamp any out-of-range values so the new CHECK doesn't reject existing
-- rows (rows with focus_score > 5 get set to 5).
update public.work_blocks
  set focus_score = 5
  where focus_score > 5;

alter table public.work_blocks
  drop constraint if exists work_blocks_focus_score_check;

alter table public.work_blocks
  add constraint work_blocks_focus_score_check
  check (focus_score between 1 and 5);

-- Note: daily_logs.daily_focus_score stays as 1-10 (end-of-day rating).

-- ============================================
-- Feedback table (user-submitted ideas/bugs/notes)
-- ============================================
create table if not exists public.feedback (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete set null,
  email text,
  message text not null check (char_length(message) between 1 and 5000),
  created_at timestamptz default now() not null
);

alter table public.feedback enable row level security;

-- Users can insert their own feedback. user_id must match auth.uid() (or be null
-- if anonymous — we always attach user_id from the server, so this covers it).
create policy "Users can insert own feedback"
  on public.feedback for insert
  with check (auth.uid() = user_id);

-- Users can read back their own submissions (e.g. for a future "my submissions"
-- view). Feedback is otherwise private to the app owner via the service role.
create policy "Users can view own feedback"
  on public.feedback for select
  using (auth.uid() = user_id);

create index if not exists idx_feedback_user_created
  on public.feedback (user_id, created_at desc);

-- ============================================
-- Onboarding v2: personalization + product tour progress
-- ============================================
alter table public.profiles
  add column if not exists preferred_name text,
  add column if not exists focus_area text,
  add column if not exists work_window text
    check (work_window in ('mornings', 'afternoons', 'evenings', 'split', 'flexible')),
  add column if not exists tour_progress jsonb not null default '{}'::jsonb;

-- ============================================
-- Fix theme check constraint to include 'light-grid'
-- ============================================
-- The app uses 'light-grid' as its default theme, but the original constraint
-- only allowed ('light', 'dark', 'system'). Any UPDATE to a profiles row
-- (e.g. resetting tour progress) fails because PostgreSQL re-evaluates all
-- check constraints on the row.
alter table public.profiles
  drop constraint if exists profiles_theme_check;

alter table public.profiles
  add constraint profiles_theme_check
  check (theme in ('light-grid', 'light', 'dark', 'system'));

-- ============================================
-- Avatars storage bucket
-- ============================================
-- Public bucket so getPublicUrl() works for rendering avatars in the app.
-- Files are uploaded at path "<auth.uid()>.<ext>" (flat, one file per user).
insert into storage.buckets (id, name, public)
  values ('avatars', 'avatars', true)
  on conflict (id) do update set public = true;

-- Anyone signed in can read avatars (bucket is public, but RLS still applies
-- to authenticated reads via the storage.objects table).
drop policy if exists "Avatars are publicly readable" on storage.objects;
create policy "Avatars are publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

-- Each user can upload only a file whose name starts with their own uid.
drop policy if exists "Users can upload own avatar" on storage.objects;
create policy "Users can upload own avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and split_part(name, '.', 1) = auth.uid()::text
  );

-- Each user can overwrite their own avatar (upsert path used by the client).
drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and split_part(name, '.', 1) = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and split_part(name, '.', 1) = auth.uid()::text
  );

-- Each user can delete their own avatar.
drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and split_part(name, '.', 1) = auth.uid()::text
  );

-- ============================================
-- Habits + habit entries
-- ============================================
create table if not exists public.habits (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  icon text not null default 'CircleDashed',
  type text not null check (type in ('checkbox', 'number', 'time')),
  config jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.habits enable row level security;

drop policy if exists "Users can view own habits" on public.habits;
create policy "Users can view own habits"
  on public.habits for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own habits" on public.habits;
create policy "Users can insert own habits"
  on public.habits for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own habits" on public.habits;
create policy "Users can update own habits"
  on public.habits for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own habits" on public.habits;
create policy "Users can delete own habits"
  on public.habits for delete
  using (auth.uid() = user_id);

create index if not exists idx_habits_user_sort
  on public.habits (user_id, archived_at, sort_order);

create table if not exists public.habit_entries (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  habit_id uuid references public.habits on delete cascade not null,
  date date not null,
  value jsonb not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  unique (habit_id, date)
);

alter table public.habit_entries enable row level security;

drop policy if exists "Users can view own habit entries" on public.habit_entries;
create policy "Users can view own habit entries"
  on public.habit_entries for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own habit entries" on public.habit_entries;
create policy "Users can insert own habit entries"
  on public.habit_entries for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own habit entries" on public.habit_entries;
create policy "Users can update own habit entries"
  on public.habit_entries for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own habit entries" on public.habit_entries;
create policy "Users can delete own habit entries"
  on public.habit_entries for delete
  using (auth.uid() = user_id);

create index if not exists idx_habit_entries_user_date
  on public.habit_entries (user_id, date desc);

create index if not exists idx_habit_entries_habit_date
  on public.habit_entries (habit_id, date desc);

-- ============================================
-- Weekly todos + weekly hour goal
-- ============================================
-- New /week page introduces a per-week to-do list (keyed by the week's Monday)
-- and a weekly hour goal that parallels the existing daily_goal_hours.

create table if not exists public.weekly_todos (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  week_start date not null,
  task_id uuid references public.tasks on delete set null,
  task_text text not null,
  completed boolean default false,
  sort_order integer default 0,
  created_at timestamptz default now() not null,
  check (extract(isodow from week_start) = 1)
);

alter table public.weekly_todos enable row level security;

drop policy if exists "Users can view own weekly todos" on public.weekly_todos;
create policy "Users can view own weekly todos"
  on public.weekly_todos for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own weekly todos" on public.weekly_todos;
create policy "Users can insert own weekly todos"
  on public.weekly_todos for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own weekly todos" on public.weekly_todos;
create policy "Users can update own weekly todos"
  on public.weekly_todos for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own weekly todos" on public.weekly_todos;
create policy "Users can delete own weekly todos"
  on public.weekly_todos for delete
  using (auth.uid() = user_id);

create index if not exists idx_weekly_todos_user_week
  on public.weekly_todos (user_id, week_start);

alter table public.profiles
  add column if not exists weekly_goal_hours integer default 20
    check (weekly_goal_hours between 1 and 80);

-- ============================================
-- Tour version: bump-once-per-update auto-replay flag
-- ============================================
-- Compared against CURRENT_TOUR_VERSION in the app code. When the user's stored
-- value is lower, the tour-provider auto-restarts the tour and writes the
-- current version back. Default 0 ensures every existing profile sees the
-- refreshed tour exactly once after this migration runs.
alter table public.profiles
  add column if not exists tour_version integer not null default 0;
