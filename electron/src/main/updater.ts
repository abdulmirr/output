/**
 * Auto-update wiring. Uses `electron-updater` against the GitHub Releases feed
 * configured in electron-builder.yml (publish.provider=github). The flow:
 *
 *   1. On app launch (after main window is up), check the feed.
 *   2. If a new version is available, download in the background.
 *   3. Once download completes, surface a non-blocking notification — let the
 *      user choose between "Install on quit" (default, polite) and
 *      "Install now" (relaunches the app immediately).
 *
 * This is a desktop app for personal productivity, so we lean toward
 * non-interruption: never auto-relaunch, always let the user pick the moment.
 *
 * Skipped entirely in dev (`!app.isPackaged`) — there's no useful feed to
 * point at and the updater spams logs.
 *
 * Manual trigger: `triggerUpdateCheck()` is exposed for a future
 * "Check for updates…" tray menu item; no UI surface yet.
 */
import { app, dialog } from 'electron';
import log from './log.js';
import { autoUpdater } from 'electron-updater';
import { getMainWindow } from './main-window.js';

let initialized = false;

export function initUpdater(): void {
  if (initialized) return;
  if (!app.isPackaged) {
    log.info('[updater] dev build — skipping');
    return;
  }
  initialized = true;

  // Pipe electron-updater's logs through our shared logger. Without this its
  // output goes to its own log file (`<userData>/logs/main.log`, which we're
  // already using, but the auto-updater would write *its* logs independently).
  // Coalescing means one place to look.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (autoUpdater as unknown as { logger: unknown }).logger = log;

  // We choose when to download/install ourselves so the user is never
  // surprised by a relaunch. Auto-flag defaults are: autoDownload=true,
  // autoInstallOnAppQuit=true. Keeping autoDownload — it's polite to download
  // in the background — but flipping the install behavior to manual.
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = false;

  autoUpdater.on('checking-for-update', () => {
    log.info('[updater] checking for updates…');
  });
  autoUpdater.on('update-available', (info) => {
    log.info(`[updater] update available: ${info.version} (current: ${app.getVersion()})`);
  });
  autoUpdater.on('update-not-available', () => {
    log.info('[updater] no update available');
  });
  autoUpdater.on('error', (err) => {
    log.warn(`[updater] error: ${err?.message ?? err}`);
  });
  autoUpdater.on('download-progress', (p) => {
    log.info(`[updater] downloading: ${Math.round(p.percent)}%`);
  });
  autoUpdater.on('update-downloaded', (info) => {
    log.info(`[updater] update downloaded: ${info.version}`);
    void promptInstall(info.version);
  });

  // Kick off the first check ~10s after launch — enough time for the user to
  // notice the splash → main window swap, but soon enough that "checking…"
  // doesn't feel like background nagging.
  setTimeout(() => {
    autoUpdater.checkForUpdates().catch((err) => {
      log.warn(`[updater] initial check failed: ${err?.message ?? err}`);
    });
  }, 10_000);

  // Re-check every 4h while the app is running. Most users keep Output open
  // for hours — without this they'd never notice a release until quit/relaunch.
  setInterval(
    () => {
      autoUpdater.checkForUpdates().catch((err) => {
        log.warn(`[updater] periodic check failed: ${err?.message ?? err}`);
      });
    },
    4 * 60 * 60 * 1000
  );
}

/** Manually trigger an update check (e.g., from a tray menu item). */
export function triggerUpdateCheck(): void {
  if (!app.isPackaged) {
    log.info('[updater] manual check skipped — dev build');
    return;
  }
  autoUpdater.checkForUpdates().catch((err) => {
    log.warn(`[updater] manual check failed: ${err?.message ?? err}`);
  });
}

async function promptInstall(version: string): Promise<void> {
  const win = getMainWindow();
  // dialog.showMessageBox happily accepts a null parent — we attach to the
  // main window when present so the dialog feels owned by the app instead of
  // floating on the desktop.
  const opts: Electron.MessageBoxOptions = {
    type: 'info',
    buttons: ['Install on quit', 'Install now'],
    defaultId: 0,
    cancelId: 0,
    title: 'Update ready',
    message: `Output ${version} is ready to install.`,
    detail:
      'The new version has been downloaded. Install it whenever you quit the app, or relaunch now to get it immediately.',
  };
  const result = win
    ? await dialog.showMessageBox(win, opts)
    : await dialog.showMessageBox(opts);

  if (result.response === 1) {
    log.info('[updater] user chose install-now');
    // `quitAndInstall()` triggers the squirrel-mac flow: the running app
    // exits, the updater swaps in the new bundle, and the new version
    // launches. Brief flash of the dock icon disappearing/reappearing — the
    // best macOS lets us do.
    autoUpdater.quitAndInstall();
  } else {
    log.info('[updater] user chose install-on-quit');
    autoUpdater.autoInstallOnAppQuit = true;
  }
}
