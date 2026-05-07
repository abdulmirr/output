/**
 * Helpers for keeping the main window in sync after a menu bar mutation.
 *
 * The menu bar popups talk straight to Supabase (electron/src/main/ipc.ts → the
 * `output:work-block:start` and `output:task:add` handlers) instead of going
 * through the main window's Next server. That makes the popups fast, but it
 * means the Next server's caches don't know anything happened.
 *
 * After each mutation we:
 *  1. POST `/api/desktop/revalidate` on the local Next server with the user's
 *     Supabase cookie attached, so the route handler can `updateTag()` the
 *     relevant tags AND wipe the on-disk SWR cache for that user.
 *  2. Broadcast `output:desktop:refresh` to the main window. A small client
 *     bridge in the web app (DesktopRefreshBridge) calls `router.refresh()`,
 *     causing the visible page to re-render with fresh server-side data.
 *
 * Both steps are best-effort: a failure in step 1 falls back to the default
 * cache TTLs (cacheLife('minutes') ≈ 60s), and a missing main window in step 2
 * just means the user will see the change on the next navigation.
 */
import { session } from 'electron';
import { getActiveUrl } from './server-bootstrap.js';
import { getMainWindow } from './main-window.js';

export type RevalidateKind =
  | 'blocks'
  | 'tasks'
  | 'daily-todos'
  | 'daily-logs'
  | 'weekly-todos'
  | 'habits'
  | 'all';

/**
 * Tell the main window's Next server to invalidate caches for the given kinds,
 * then nudge the visible page to re-render. Safe to call when there's no main
 * window yet (e.g. the user only used the menu bar) — both halves no-op.
 */
export async function notifyDataChanged(kinds: RevalidateKind[]): Promise<void> {
  await invalidateNextServer(kinds);
  refreshMainWindow();
}

async function invalidateNextServer(kinds: RevalidateKind[]): Promise<void> {
  const baseUrl = getActiveUrl();
  if (!baseUrl) {
    // Server isn't running yet (we got called before bootstrap finished, or
    // it's been shut down). Nothing to invalidate.
    return;
  }

  // Pull the Supabase auth cookies out of the main window's session so the
  // route handler in the Next server sees an authenticated request. The web
  // app uses @supabase/ssr cookies (sb-<project>-auth-token, etc.) — those
  // live in Electron's default session cookie jar.
  //
  // We pass the base URL so we get the cookies scoped to the same origin the
  // request will actually hit. In dev that's http://localhost:3000, in
  // packaged builds it's http://127.0.0.1:<random-port>; both are read from
  // the same cookie jar.
  const cookies = await session.defaultSession.cookies.get({ url: baseUrl });
  if (cookies.length === 0) {
    // User isn't signed into the main window — nothing to invalidate there.
    // (The menu bar has its own session in Keychain; the two are independent
    // until the unified-SSO TODO in auth.ts lands.)
    return;
  }
  const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join('; ');

  try {
    const res = await fetch(`${baseUrl}/api/desktop/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ kinds }),
    });
    if (!res.ok) {
      console.warn(
        `[refresh] revalidate returned ${res.status} ${res.statusText}`
      );
    }
  } catch (err) {
    console.warn('[refresh] revalidate fetch failed:', err);
  }
}

function refreshMainWindow(): void {
  const win = getMainWindow();
  if (!win || win.isDestroyed()) return;
  win.webContents.send('output:desktop:refresh');
}
