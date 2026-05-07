import { BrowserWindow, shell } from 'electron';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWindowState, attachWindowStatePersistence } from './window-state.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

let mainWindow: BrowserWindow | null = null;

/**
 * Inline splash shown while the bundled Next standalone server is booting.
 * Matches the app's dark background so there's no flash when we swap in the
 * real URL.
 */
const SPLASH_HTML = `<!doctype html>
<html>
  <head><meta charset="utf-8"><title>Output</title></head>
  <body style="background:#0a0a0a;color:#666;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <div style="text-align:center;">
      <div style="border:2px solid #2a2a2a;border-top-color:#888;border-radius:50%;width:22px;height:22px;animation:spin 0.8s linear infinite;margin:0 auto 14px;"></div>
      <div style="font-size:13px;letter-spacing:0.3px;">Output</div>
    </div>
    <style>@keyframes spin{to{transform:rotate(360deg)}}</style>
  </body>
</html>`;
const SPLASH_URL = 'data:text/html;charset=utf-8,' + encodeURIComponent(SPLASH_HTML);

/**
 * Domains that must navigate INSIDE the Electron window. Limited to our own
 * local Next server + Supabase (for any rare in-app reauth flows). OAuth
 * provider domains (accounts.google.com, github.com/login) are intentionally
 * NOT here — sign-in via Google is meant to happen in the user's default
 * browser and come back via the `output://auth/callback` deep link
 * (registered in main/index.ts → app.on('open-url')).
 */
const IN_APP_HOSTS: RegExp[] = [
  /^https?:\/\/127\.0\.0\.1:/i,
  /^https?:\/\/localhost:/i,
  /^https?:\/\/[^/]*\.supabase\.co/i,
];

function shouldOpenInApp(url: string): boolean {
  return IN_APP_HOSTS.some((rx) => rx.test(url));
}

export function getMainWindow(): BrowserWindow | null {
  return mainWindow && !mainWindow.isDestroyed() ? mainWindow : null;
}

/**
 * Creates the main window, loads the splash, and returns it. The caller is
 * expected to call `loadAppUrl()` once the Next server is ready.
 */
export async function createMainWindow(): Promise<BrowserWindow> {
  const state = loadWindowState();

  const win = new BrowserWindow({
    x: state.bounds.x ?? undefined,
    y: state.bounds.y ?? undefined,
    width: state.bounds.width,
    height: state.bounds.height,
    minWidth: 800,
    minHeight: 600,
    title: 'Output',
    backgroundColor: '#0a0a0a',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 12, y: 14 },
    show: false,
    webPreferences: {
      // Same preload as the popups. We need it on the main window so the
      // web app can detect it's running inside Electron (`window.outputDesktop`)
      // and route OAuth via the system browser through `openExternal`.
      // sandbox stays true; the preload uses ipcRenderer + contextBridge,
      // which both work in sandbox mode.
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: true,
    },
  });

  attachWindowStatePersistence(win);
  if (state.isMaximized) win.maximize();

  // External links: OAuth domains stay in-app, everything else opens in the
  // user's default browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (shouldOpenInApp(url)) return { action: 'allow' };
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (shouldOpenInApp(url)) return;
    if (/^https?:\/\//i.test(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });

  await win.loadURL(SPLASH_URL);

  mainWindow = win;
  return win;
}

/** Swap the splash for the real app URL once the Next server is listening. */
export async function loadAppUrl(url: string): Promise<void> {
  const win = getMainWindow();
  if (!win) return;
  await win.loadURL(url);
}

/** Bring the main window to the front (used by tray "Open Output" item). */
export function showAndFocusMainWindow(): void {
  const win = getMainWindow();
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}
