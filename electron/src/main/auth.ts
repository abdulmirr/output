import { safeStorage, session } from 'electron';
import Store from 'electron-store';
import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';
import { WebSocket as WsWebSocket } from 'ws';
import { getActiveUrl } from './server-bootstrap.js';

// ─────────────────────────────────────────────────────────────────────────────
// Auth model (post-unified-SSO)
//
// The Electron main window runs the full Next.js web app and uses the standard
// `@supabase/ssr` cookie-based session — exactly the same flow as the browser.
// When the user signs in / out / refreshes from the main window, the
// `sb-<project>-auth-token[.<n>]` cookie(s) update in Electron's default
// session.
//
// The menu bar tray and its popups (start work block, add task, preferences)
// live in the main process. They need an authenticated Supabase JS client to
// talk to the database directly — without piping every quick-add through the
// local Next server.
//
// Solution: this module owns a SECOND Supabase client and keeps its session
// in sync with whatever the main window's cookies say is current.
//
//   1. On boot: load any persisted session (Keychain / safeStorage) so the
//      tray works for ~1s before the main window's cookies are visible.
//   2. After the main window loads the app URL: read the auth cookie out of
//      Electron's default session, decode it, and call `setSession()` on the
//      popup client. Persist back to Keychain. This is `syncSessionFromMainWindow()`.
//   3. Subscribe to cookie changes on the default session — so a sign-in / sign-out
//      / token-refresh inside the main window propagates to the tray within
//      milliseconds. This is `attachMainWindowSessionListener()`.
//
// There's no menu-bar-only sign-in surface anymore; the tray's "Sign in…" item
// just focuses the main window's /login route. That collapses the previous
// dual-session, dual-OAuth design into one source of truth (the main window).
// ─────────────────────────────────────────────────────────────────────────────

const SUPABASE_URL = process.env['VITE_SUPABASE_URL'] || process.env['NEXT_PUBLIC_SUPABASE_URL'] || '';
const SUPABASE_ANON = process.env['VITE_SUPABASE_ANON_KEY'] || process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'] || '';

interface SessionShape {
  session: string | null; // base64 of safeStorage-encrypted JSON
}

const store = new Store<SessionShape>({
  name: 'output-session',
  defaults: { session: null },
});

let client: SupabaseClient | null = null;
let signedInState = false;
let currentUserId: string | null = null;
let currentEmail: string | null = null;

// Optional callback invoked whenever the popup auth state changes (sign-in,
// sign-out, refresh). Set by the bootstrap code in main/index.ts so the tray
// menu rebuilds without auth.ts needing to import tray.ts (which would create
// a circular dependency: tray imports auth → auth imports tray).
let onAuthStateExternalCb: (() => void) | null = null;

export function setOnAuthStateChange(cb: () => void): void {
  onAuthStateExternalCb = cb;
}

function notifyAuthStateChanged(): void {
  if (onAuthStateExternalCb) {
    try {
      onAuthStateExternalCb();
    } catch (err) {
      console.error('[auth] external auth-state callback threw:', err);
    }
  }
}

export function getClient(): SupabaseClient {
  if (!client) {
    if (!SUPABASE_URL || !SUPABASE_ANON) {
      throw new Error(
        'Supabase env not set. Copy electron/.env.example → electron/.env.local and fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
      );
    }
    client = createClient(SUPABASE_URL, SUPABASE_ANON, {
      auth: {
        // We persist the session ourselves via safeStorage — and primarily
        // mirror the main window's cookie session. Disable the lib's storage
        // path so it doesn't try to reach for a non-existent localStorage in
        // the main process.
        persistSession: false,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      // Electron's bundled Node 20 doesn't expose a global WebSocket — without
      // this Supabase logs "Node.js 20 detected without native WebSocket support"
      // and the auth call throws before signing in. The `ws` package's
      // WebSocket class is structurally compatible with what realtime-js
      // needs; cast through unknown to bypass TS's strict event-type matching.
      realtime: {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        transport: WsWebSocket as unknown as any,
      },
    });
  }
  return client;
}

export async function initAuth(): Promise<void> {
  if (!SUPABASE_URL || !SUPABASE_ANON) return; // surfaced to UI instead of crashing

  // 1. Restore any session persisted from the previous run (Keychain). Lets
  //    the tray feel "signed in" instantly on relaunch — before the main
  //    window has finished booting and we can read its cookies.
  const persisted = loadSession();
  if (persisted) {
    const c = getClient();
    const { data, error } = await c.auth.setSession({
      access_token: persisted.access_token,
      refresh_token: persisted.refresh_token,
    });
    if (!error && data.session) {
      onSessionChange(data.session);
    } else {
      clearSession();
    }
  }

  // 2. Persist refreshed sessions on every change (auto-refresh fires here
  //    since `autoRefreshToken: true` is on).
  if (client) {
    client.auth.onAuthStateChange((_event, session) => {
      if (session) {
        saveSession(session);
        onSessionChange(session);
      } else {
        clearSession();
        signedInState = false;
        currentUserId = null;
        currentEmail = null;
        notifyAuthStateChanged();
      }
    });
  }
}

function onSessionChange(session: Session): void {
  const wasSignedIn = signedInState;
  const wasUserId = currentUserId;
  signedInState = true;
  currentUserId = session.user.id;
  currentEmail = session.user.email || null;
  // Only fire the external callback on a meaningful change (sign-in or user
  // swap). Token refresh keeps the same user — no reason to rebuild the menu.
  if (!wasSignedIn || wasUserId !== session.user.id) {
    notifyAuthStateChanged();
  }
}

export function isSignedIn(): boolean {
  return signedInState;
}

export function getUserId(): string | null {
  return currentUserId;
}

export function getEmail(): string | null {
  return currentEmail;
}

export async function signOut(): Promise<void> {
  try {
    if (client) await client.auth.signOut();
  } catch {
    // ignore — clear local state regardless
  }
  clearSession();
  signedInState = false;
  currentUserId = null;
  currentEmail = null;
  notifyAuthStateChanged();
  // The main window's @supabase/ssr cookie session is independent of this
  // popup client. Sign the user out of it too by clearing the auth cookies in
  // Electron's default session — otherwise they'd still appear signed-in in
  // the main window even though the tray says they're not.
  try {
    await clearMainWindowAuthCookies();
  } catch (err) {
    console.warn('[auth] failed to clear main window cookies on sign-out:', err);
  }
}

// ─── Cookie-based sync with the main window ───

/**
 * Pull the Supabase auth tokens out of the main window's session cookies
 * (set by `@supabase/ssr` when the user signs in via the main window) and
 * apply them to the popup's Supabase client. Persists to safeStorage so the
 * popup stays authenticated even after the main window closes.
 *
 * Returns true if the popup is now signed in as a result of this call.
 *
 * Safe to call repeatedly — token refreshes update the cookie too, and we
 * just re-apply.
 */
export async function syncSessionFromMainWindow(): Promise<boolean> {
  if (!SUPABASE_URL || !SUPABASE_ANON) return false;

  const baseUrl = getActiveUrl();
  if (!baseUrl) return false;

  const all = await session.defaultSession.cookies.get({ url: baseUrl });
  // @supabase/ssr cookies are named `sb-<project>-auth-token`. Large
  // sessions get chunked across `.0`, `.1`, … because cookies have a 4KB
  // size limit and a refresh_token + access_token + user object is often
  // bigger than that.
  const authCookies = all
    .filter((c) => c.name.startsWith('sb-') && /-auth-token(\.\d+)?$/.test(c.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (authCookies.length === 0) {
    // No main-window cookie. Don't tear down a Keychain-restored popup
    // session here — that would surprise-sign-out a user who only uses the
    // tray, and on a cold relaunch the cookies just haven't been observed
    // yet. Active sign-out is handled by the cookie change listener
    // explicitly, where we can tell removal from never-present.
    return signedInState;
  }

  let raw = authCookies.map((c) => c.value).join('');
  let parsed: { access_token?: string; refresh_token?: string } | null = null;
  try {
    if (raw.startsWith('base64-')) {
      // @supabase/ssr ≥ 0.5: cookie value is `base64-` + base64(JSON).
      raw = raw.slice('base64-'.length);
      parsed = JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
    } else {
      // Older format: URL-encoded JSON. Defensive fallback.
      parsed = JSON.parse(decodeURIComponent(raw));
    }
  } catch (err) {
    console.warn('[auth] failed to parse main-window auth cookie:', err);
    return false;
  }

  if (!parsed?.access_token || !parsed?.refresh_token) return false;

  // Skip a no-op setSession if we already have this exact pair active. Cookie
  // listeners can fire several times per logical change (one per chunk).
  const c = getClient();
  const current = (await c.auth.getSession()).data.session;
  if (
    current?.access_token === parsed.access_token &&
    current?.refresh_token === parsed.refresh_token
  ) {
    return signedInState;
  }

  const { data, error } = await c.auth.setSession({
    access_token: parsed.access_token,
    refresh_token: parsed.refresh_token,
  });
  if (error || !data.session) {
    console.warn('[auth] setSession from main window cookies failed:', error?.message);
    return false;
  }

  saveSession(data.session);
  onSessionChange(data.session);
  return true;
}

/**
 * Subscribe to cookie changes in Electron's default session and keep the
 * popup client in sync. Idempotent — calling twice replaces the prior
 * listener so we never double-fire.
 *
 * Cookie changes fire in three cases that matter to us:
 *   - sign-in:        cookie added (cause='explicit', removed=false)
 *   - token refresh:  cookie overwritten (cause='overwrite', removed=false)
 *   - sign-out:       cookie removed (removed=true)
 */
let cookieListenerAttached = false;
let resyncTimer: NodeJS.Timeout | null = null;

export function attachMainWindowSessionListener(): void {
  if (cookieListenerAttached) return;
  cookieListenerAttached = true;

  session.defaultSession.cookies.on('changed', (_event, cookie, _cause, removed) => {
    if (!cookie.name.startsWith('sb-')) return;
    if (!/-auth-token(\.\d+)?$/.test(cookie.name)) return;
    // Debounce: a single sign-in often touches `.0` and `.1` in the same
    // tick. Same goes for sign-out (each chunk removed separately). Coalesce
    // into one resolution after a short delay.
    if (resyncTimer) clearTimeout(resyncTimer);
    resyncTimer = setTimeout(() => {
      resyncTimer = null;
      if (removed) {
        // Cookie went away → user signed out in the main window.
        // Drive the popup to match. We can't always trust syncSessionFromMainWindow
        // to see the absence (other chunks may still exist for a few ms), so
        // do the sign-out directly here.
        void popupSignOutLocal();
      } else {
        void syncSessionFromMainWindow();
      }
    }, 75);
  });
}

/**
 * Tear down the popup's auth state without touching the main window's
 * cookies (which already triggered this code path) or calling Supabase's
 * `signOut()` (which would invalidate the access token globally — fine if
 * the main window already did the same, but redundant work).
 */
async function popupSignOutLocal(): Promise<void> {
  // Re-check: if any chunk of the auth cookie is still present, this was
  // a cookie rotation (overwrite shows up as remove+add for some clients),
  // not a real sign-out. Re-run a normal sync instead.
  const baseUrl = getActiveUrl();
  if (baseUrl) {
    const all = await session.defaultSession.cookies.get({ url: baseUrl });
    const stillHere = all.some(
      (c) => c.name.startsWith('sb-') && /-auth-token(\.\d+)?$/.test(c.name)
    );
    if (stillHere) {
      void syncSessionFromMainWindow();
      return;
    }
  }
  clearSession();
  signedInState = false;
  currentUserId = null;
  currentEmail = null;
  notifyAuthStateChanged();
}

/**
 * Used during sign-out to wipe the main window's @supabase/ssr cookie session
 * in lockstep with the popup client. Without this the user would sign out via
 * the tray and find the main window still showing their data — only to be
 * kicked the next time a Server Action ran.
 */
async function clearMainWindowAuthCookies(): Promise<void> {
  const baseUrl = getActiveUrl();
  if (!baseUrl) return;
  const all = await session.defaultSession.cookies.get({ url: baseUrl });
  const authCookies = all.filter(
    (c) => c.name.startsWith('sb-') && /-auth-token(\.\d+)?$/.test(c.name)
  );
  await Promise.all(
    authCookies.map((c) =>
      session.defaultSession.cookies.remove(baseUrl, c.name).catch(() => undefined)
    )
  );
}

// ─── Encrypted session storage (macOS Keychain via safeStorage) ───

interface PersistedSession {
  access_token: string;
  refresh_token: string;
}

function saveSession(session: Session): void {
  const blob: PersistedSession = {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  };
  const plaintext = JSON.stringify(blob);
  if (safeStorage.isEncryptionAvailable()) {
    const ct = safeStorage.encryptString(plaintext);
    store.set('session', ct.toString('base64'));
  } else {
    // Fallback: store unencrypted. macOS should always have it; we just don't crash.
    store.set('session', Buffer.from(plaintext, 'utf8').toString('base64'));
  }
}

function loadSession(): PersistedSession | null {
  const b64 = store.get('session');
  if (!b64) return null;
  try {
    const buf = Buffer.from(b64, 'base64');
    const plaintext = safeStorage.isEncryptionAvailable()
      ? safeStorage.decryptString(buf)
      : buf.toString('utf8');
    return JSON.parse(plaintext);
  } catch {
    clearSession();
    return null;
  }
}

function clearSession(): void {
  store.set('session', null);
}
