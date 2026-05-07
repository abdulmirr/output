// IMPORTANT: log.js must be imported *first*. It's a side-effect module that
// installs file logging + uncaughtException/unhandledRejection handlers at
// load time. Anything imported after it gets logged; anything before it
// doesn't.
import './log.js';
import { app, BrowserWindow, dialog } from 'electron';
import { initTray } from './tray.js';
import { createPopups } from './windows.js';
import { registerShortcuts, unregisterShortcuts } from './shortcuts.js';
import { initIpc } from './ipc.js';
import {
  initAuth,
  syncSessionFromMainWindow,
  attachMainWindowSessionListener,
  setOnAuthStateChange,
} from './auth.js';
import { rebuildMenu } from './tray.js';
import {
  createMainWindow,
  loadAppUrl,
  getMainWindow,
  showAndFocusMainWindow,
} from './main-window.js';
import {
  startNextServer,
  stopNextServer,
  getActivePort,
  getActiveUrl,
} from './server-bootstrap.js';
import { initUpdater } from './updater.js';

// macOS notification grouping & dock identity. Must be set before any window
// is created — bake it in at module load.
app.setAppUserModelId('com.builtbyabdul.output');

// Register the `output://` custom protocol. macOS uses this to hand OAuth
// callbacks back to us: Supabase redirects the system browser to
// `output://auth/callback?code=…`, the OS launches/focuses this app, and
// `app.on('open-url')` (below) forwards the code to the local Next server.
// On macOS this writes a LaunchServices binding the first time it runs.
if (!app.isDefaultProtocolClient('output')) {
  app.setAsDefaultProtocolClient('output');
}

// Single-instance lock — second launch focuses an existing main window
// instead of starting a duplicate Next server. Also: OAuth deep links arrive
// as a second-instance launch on Windows/Linux (macOS uses 'open-url'),
// so we inspect argv here too.
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    showAndFocusMainWindow();
    // Pick up an `output://…` URL passed as the trailing argv (Win/Linux).
    const deepLink = argv.find((a) => /^output:\/\//i.test(a));
    if (deepLink) handleDeepLink(deepLink);
  });
}

// macOS deep-link handoff. Fires for every `output://…` open, including
// before app.whenReady() — we buffer in that case and flush once the main
// window + server are up.
let pendingDeepLink: string | null = null;
app.on('open-url', (event, url) => {
  event.preventDefault();
  if (!getMainWindow() || !getActiveUrl()) {
    pendingDeepLink = url;
    return;
  }
  handleDeepLink(url);
});

/**
 * Routes an `output://auth/callback?code=…` deep link to the main window's
 * /auth/callback route, which runs the @supabase/ssr PKCE exchange and sets
 * the auth cookie on Electron's session. Once the cookie lands, the cookie
 * listener wired up by `attachMainWindowSessionListener()` automatically
 * propagates the session to the popup Supabase client.
 *
 * (The previous "implicit / menubar" branch — `#access_token=…` in the URL
 * fragment, decoded into a separate Keychain session — is gone. Only the main
 * window signs in now; the tray inherits its session via cookies.)
 */
function handleDeepLink(url: string): void {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    console.error('[main] bad deep link:', url);
    return;
  }
  if (parsed.protocol !== 'output:') return;
  if (parsed.host !== 'auth' || parsed.pathname !== '/callback') {
    console.warn('[main] unrecognized deep link:', url);
    return;
  }

  if (!parsed.searchParams.has('code') && !parsed.searchParams.has('error')) {
    console.warn('[main] deep link with no code:', url);
    return;
  }
  const port = getActivePort();
  if (!port) {
    pendingDeepLink = url;
    return;
  }
  const local = `http://127.0.0.1:${port}/auth/callback${parsed.search}`;
  void loadAppUrl(local).catch((err) => {
    console.error('[main] failed to forward deep link:', err);
  });
  showAndFocusMainWindow();
}

app.whenReady().then(async () => {
  // Wire IPC handlers before any window/tray exists so renderer code can call
  // them as soon as it loads.
  initIpc();

  // Auth state changes (sign-in via main window, sign-out via tray, refresh)
  // need to rebuild the tray menu so "Sign in…" / "Sign out" stays accurate.
  // Pass the callback in here rather than importing tray.ts from auth.ts —
  // auth has no business knowing tray exists, and the dependency would create
  // a cycle (tray → auth → tray).
  setOnAuthStateChange(() => rebuildMenu());

  try {
    // 1. Show the main window with the splash data URL *immediately*. The
    //    user sees app chrome within ~50ms instead of staring at the dock.
    const mainWin = await createMainWindow();

    // 2. Boot the Next server and init Supabase auth in parallel — both take
    //    1-3s and are independent. initAuth() restores the popup client's
    //    session from Keychain so the tray "feels" signed in instantly on
    //    relaunch, before the main window has finished booting.
    const [{ url }] = await Promise.all([startNextServer(), initAuth()]);

    // 3. Swap the splash for the real app URL. Window is already visible so
    //    this is a content swap, not a window-creation event.
    if (!mainWin.isDestroyed()) {
      await loadAppUrl(url);
    }

    // 4. With the Next server up and the main window loaded, the @supabase/ssr
    //    cookies are now visible to us. Sync the popup client to whatever the
    //    main window says is the current session, then subscribe to changes
    //    so future sign-ins / refreshes / sign-outs in the main window
    //    propagate to the tray automatically.
    await syncSessionFromMainWindow();
    attachMainWindowSessionListener();

    // 5. Now that auth state is known, build the tray menu. Tray UI depends
    //    on isSignedIn() — has to come after the auth sync above.
    createPopups();
    initTray();
    registerShortcuts();

    // 6. Wire auto-update against the GitHub Releases feed. No-op in dev.
    //    We start it last so a network hiccup during the version check can't
    //    delay the user-visible bootstrap.
    initUpdater();

    // 7. Flush any deep link that arrived before we were ready.
    if (pendingDeepLink) {
      const queued = pendingDeepLink;
      pendingDeepLink = null;
      handleDeepLink(queued);
    }
  } catch (err) {
    console.error('[main] bootstrap failed:', err);
    dialog.showErrorBox(
      'Failed to start Output',
      err instanceof Error ? err.message : String(err)
    );
    app.exit(1);
  }

  app.on('activate', async () => {
    // macOS: clicking the dock icon re-shows the window. If we somehow lost
    // the main window (closed without quitting — unusual on macOS), recreate
    // and re-load the same URL.
    const existing = getMainWindow();
    if (existing) {
      showAndFocusMainWindow();
      return;
    }
    if (BrowserWindow.getAllWindows().length === 0) {
      // No windows at all — main window must have been destroyed. Rebuild it.
      const win = await createMainWindow();
      // Re-load the active URL if the server is still running.
      try {
        const { url } = await startNextServer();
        if (!win.isDestroyed()) await loadAppUrl(url);
      } catch (err) {
        console.error('[main] activate: bootstrap failed:', err);
      }
    }
  });
});

// macOS apps stay alive when all windows close (the tray keeps the menu bar
// surface accessible). Don't quit on `window-all-closed`.
app.on('window-all-closed', () => {
  // no-op
});

// Graceful shutdown: kill the Next child, drop global hotkeys.
let alreadyShuttingDown = false;
app.on('before-quit', (event) => {
  if (alreadyShuttingDown) return;
  alreadyShuttingDown = true;
  event.preventDefault();
  shutdown().finally(() => {
    app.exit(0);
  });
});

async function shutdown(): Promise<void> {
  try {
    unregisterShortcuts();
  } catch (err) {
    console.error('[main] shortcuts cleanup failed:', err);
  }
  try {
    await stopNextServer();
  } catch (err) {
    console.error('[main] server cleanup failed:', err);
  }
}
