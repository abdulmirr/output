import { BrowserWindow, screen } from 'electron';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export type PopupKind = 'work-block' | 'add-task' | 'preferences';

interface Spec {
  width: number;
  height: number;
}

const SPECS: Record<PopupKind, Spec> = {
  'work-block': { width: 480, height: 380 },
  'add-task': { width: 480, height: 480 },
  preferences: { width: 520, height: 360 },
};

const popups: Partial<Record<PopupKind, BrowserWindow>> = {};

export function createPopups(): void {
  for (const kind of Object.keys(SPECS) as PopupKind[]) {
    createPopup(kind);
  }
}

function createPopup(kind: PopupKind): BrowserWindow {
  const spec = SPECS[kind];
  const win = new BrowserWindow({
    width: spec.width,
    height: spec.height,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    // `panel` makes this a non-activating macOS NSPanel — showing it does
    // NOT bring the Output app to the foreground, so the user's previous
    // app (Safari, IDE, whatever) stays active behind the popup. Keyboard
    // input still routes here because NSPanel can be the key window without
    // activating its parent app. Without this, Cmd+Shift+O / Cmd+Shift+U
    // would yank the user's focus away from what they were doing.
    type: 'panel',
    // No `vibrancy` here — earlier we used `under-window` to get a frosted
    // glass effect, but on dark backgrounds it bleeds a light tint into the
    // four corners outside the popup's rounded `.popup-shell`. The shell
    // already paints its own translucent dark fill, so a fully transparent
    // window with no vibrancy reads as a clean rounded card.
    backgroundColor: '#00000000',
    hasShadow: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Float above fullscreen apps and follow the user across Spaces — the
  // expected behaviour for a global quick-add panel.
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setAlwaysOnTop(true, 'screen-saver');

  // Load renderer with ?window=<kind> so the SPA routes correctly
  const devUrl = process.env['ELECTRON_RENDERER_URL'];
  if (devUrl) {
    win.loadURL(`${devUrl}/index.html?window=${kind}`);
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'), {
      search: `window=${kind}`,
    });
  }

  // Hide on blur (except preferences — user is dragging through fields)
  win.on('blur', () => {
    if (kind !== 'preferences') {
      win.hide();
    }
  });

  win.on('closed', () => {
    delete popups[kind];
  });

  popups[kind] = win;
  return win;
}

export function getPopup(kind: PopupKind): BrowserWindow | undefined {
  return popups[kind];
}

export function showPopup(kind: PopupKind): void {
  let win = popups[kind];
  if (!win || win.isDestroyed()) {
    win = createPopup(kind);
  }
  if (win.isVisible()) {
    win.hide();
    return;
  }
  // Center on the display where the cursor currently is
  const cursor = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursor);
  const { x, y, width, height } = display.workArea;
  const spec = SPECS[kind];
  win.setBounds({
    x: Math.round(x + (width - spec.width) / 2),
    y: Math.round(y + (height - spec.height) / 3), // Slightly above center, feels right
    width: spec.width,
    height: spec.height,
  });
  win.show();
  win.focus();
  // Fire a 'reset' event so the renderer can clear form state
  win.webContents.send('output:popup:opened');
}

export function hidePopup(kind: PopupKind): void {
  const win = popups[kind];
  if (win && !win.isDestroyed()) win.hide();
}

export function broadcast(channel: string, ...args: unknown[]): void {
  for (const win of Object.values(popups)) {
    if (win && !win.isDestroyed()) win.webContents.send(channel, ...args);
  }
}
