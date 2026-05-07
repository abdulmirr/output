import { Tray, Menu, app, nativeImage } from 'electron';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { showPopup, getPopup } from './windows.js';
import { getShortcuts } from './shortcut-store.js';
import { isSignedIn, signOut } from './auth.js';
import { showAndFocusMainWindow, loadAppUrl } from './main-window.js';
import { getActiveUrl } from './server-bootstrap.js';
import { triggerUpdateCheck } from './updater.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

let tray: Tray | null = null;

function resolveIcon(): Electron.NativeImage {
  // In dev, resources/ is at the project root (../../resources from out/main).
  // In a packaged build, electron-builder copies resources/ next to the app's
  // Resources dir, exposed via process.resourcesPath.
  const candidates = app.isPackaged
    ? [join(process.resourcesPath, 'resources', 'trayTemplate.png')]
    : [join(__dirname, '../../resources/trayTemplate.png')];

  for (const p of candidates) {
    const img = nativeImage.createFromPath(p);
    if (!img.isEmpty()) {
      img.setTemplateImage(true); // Auto-invert for light/dark menu bar
      return img;
    }
  }
  return nativeImage.createEmpty();
}

export function initTray(): void {
  const icon = resolveIcon();
  tray = new Tray(icon);
  if (icon.isEmpty() && process.platform === 'darwin') {
    // Fallback: no PNG found, show a unicode bolt as text
    tray.setTitle('⚡');
  } else {
    tray.setToolTip('Output');
  }

  tray.on('click', () => {
    tray?.popUpContextMenu();
  });

  rebuildMenu();
}

export function rebuildMenu(): void {
  if (!tray) return;
  const sc = getShortcuts();
  const signedIn = isSignedIn();

  const menu = Menu.buildFromTemplate([
    {
      label: 'Start work block',
      accelerator: sc.workBlock,
      enabled: signedIn,
      click: () => showPopup('work-block'),
    },
    {
      label: 'Add task',
      accelerator: sc.addTask,
      enabled: signedIn,
      click: () => showPopup('add-task'),
    },
    { type: 'separator' },
    !signedIn
      ? { label: 'Sign in…', click: () => openMainWindowSignIn() }
      : { label: 'Sign out', click: () => signOutAndUpdate() },
    { type: 'separator' },
    {
      label: 'Open Output',
      // Brings the main window to the front. Same desktop app — no browser
      // hop. (Pre-merge this opened the web URL externally; now the main
      // window IS the app.)
      click: () => showAndFocusMainWindow(),
    },
    {
      label: 'Preferences…',
      accelerator: 'CmdOrCtrl+,',
      click: () => showPopup('preferences'),
    },
    {
      label: 'Check for updates…',
      // Only meaningful in packaged builds — `triggerUpdateCheck` no-ops in
      // dev. The menu item still shows in dev for layout consistency, and
      // clicking it just logs "skipped — dev build".
      click: () => triggerUpdateCheck(),
    },
    { type: 'separator' },
    {
      label: 'Quit Output',
      accelerator: 'CmdOrCtrl+Q',
      click: () => {
        // Force quit from a menu bar app
        const all = ['work-block', 'add-task', 'preferences'] as const;
        for (const w of all) {
          const win = getPopup(w);
          if (win && !win.isDestroyed()) win.destroy();
        }
        app.exit(0);
      },
    },
  ]);

  tray.setContextMenu(menu);
}

async function signOutAndUpdate(): Promise<void> {
  await signOut();
  rebuildMenu();
}

/**
 * Tray "Sign in…" handler. Brings the main window forward and navigates to
 * /login on the bundled Next server. Once the user signs in there, the
 * @supabase/ssr cookie is set in Electron's default session and the popup
 * client picks it up automatically (see attachMainWindowSessionListener in
 * auth.ts), which fires the auth-state callback that rebuilds this menu.
 */
function openMainWindowSignIn(): void {
  showAndFocusMainWindow();
  const baseUrl = getActiveUrl();
  if (!baseUrl) return; // Server not ready yet; user can navigate manually.
  void loadAppUrl(`${baseUrl}/login`).catch((err) => {
    console.error('[tray] failed to navigate main window to /login:', err);
  });
}
