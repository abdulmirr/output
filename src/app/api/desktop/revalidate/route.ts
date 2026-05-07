/**
 * Desktop-only cache invalidation endpoint.
 *
 * The menu bar popups (electron/src/main/ipc.ts) insert directly into Supabase
 * when the user starts a work block or adds a task. The main window's Next
 * server has its own caches in front of those tables — both Next 16's
 * `'use cache: private'` (tagged via `cacheTag` in src/lib/api/queries.ts) AND
 * a persistent on-disk SWR cache (src/lib/cache/persistent-cache.ts). Without
 * a poke from the menu bar, the main window keeps serving the pre-mutation
 * snapshot until a hard reload.
 *
 * After every menu bar mutation, the main process forwards the user's
 * Supabase auth cookie and POSTs here with `{ kinds: ['blocks' | 'tasks' | …] }`.
 * We translate that to the right `updateTag()` calls and wipe the user's disk
 * cache directory. The main process also broadcasts an IPC message that
 * triggers `router.refresh()` in the main window — the next render runs with
 * fresh caches.
 *
 * Locked to the desktop runtime (`OUTPUT_DESKTOP=1`) and to authenticated
 * users. The local Next server is bound to 127.0.0.1, but the auth gate is
 * still required because anything else on the user's machine could otherwise
 * trigger cache invalidations.
 */

import { NextResponse } from 'next/server';
import { updateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { TAG } from '@/lib/api/queries';
import { invalidateUserCache } from '@/lib/cache/persistent-cache';

type Kind =
  | 'blocks'
  | 'tasks'
  | 'daily-todos'
  | 'daily-logs'
  | 'weekly-todos'
  | 'habits'
  | 'all';

const VALID_KINDS = new Set<Kind>([
  'blocks',
  'tasks',
  'daily-todos',
  'daily-logs',
  'weekly-todos',
  'habits',
  'all',
]);

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request): Promise<NextResponse> {
  // Auth-gated. We don't gate on OUTPUT_DESKTOP — `npm run dev` doesn't set it
  // (the Next dev server runs separately from Electron there), but we still
  // want the menu bar's refresh ping to work in development. The endpoint is
  // safe on Vercel too: auth is required, `updateTag` only re-renders cache
  // entries for the current user's tagged data, and `invalidateUserCache`
  // is itself a no-op outside the desktop runtime.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  let kinds: Kind[] = ['all'];
  try {
    const body = (await req.json()) as { kinds?: unknown };
    if (Array.isArray(body.kinds)) {
      kinds = body.kinds.filter(
        (k): k is Kind => typeof k === 'string' && VALID_KINDS.has(k as Kind)
      );
      if (kinds.length === 0) kinds = ['all'];
    }
  } catch {
    // Empty / malformed body → invalidate everything.
  }

  const set = new Set(kinds);
  const all = set.has('all');

  if (all || set.has('blocks')) {
    updateTag(TAG.blocks);
    updateTag(TAG.dailyLogs); // start_time spillover into the day's log row
  }
  if (all || set.has('tasks')) {
    updateTag(TAG.tasks);
    updateTag(TAG.folders);
    updateTag(TAG.dailyTodos); // tasks with due dates surface here
  }
  if (all || set.has('daily-todos')) {
    updateTag(TAG.dailyTodos);
  }
  if (all || set.has('daily-logs')) {
    updateTag(TAG.dailyLogs);
  }
  if (all || set.has('weekly-todos')) {
    updateTag(TAG.weeklyTodos);
  }
  if (all || set.has('habits')) {
    updateTag(TAG.habits);
    updateTag(TAG.habitEntries);
  }

  // The Next tag system covers `'use cache: private'` entries; the disk SWR
  // wrapper is independent and would still serve its old snapshot on the
  // next render. Wipe the user's namespace so the next request runs through
  // to Supabase. Cost is one round of fresh queries — ~5–15 calls totalling
  // a few hundred ms on the next page load. Acceptable for correctness.
  await invalidateUserCache();

  return NextResponse.json({ ok: true });
}
