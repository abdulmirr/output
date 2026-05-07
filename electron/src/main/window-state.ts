import type { BrowserWindow } from 'electron';
import Store from 'electron-store';

/**
 * Persists the main window's bounds (position + size + maximized) across
 * launches. Uses electron-store on a separate file from the auth store so
 * a corrupt window-state record can't take auth down with it.
 */

interface Bounds {
  x: number | null;
  y: number | null;
  width: number;
  height: number;
}

interface WindowStateShape {
  bounds: Bounds;
  isMaximized: boolean;
}

const DEFAULT_STATE: WindowStateShape = {
  bounds: { x: null, y: null, width: 1280, height: 800 },
  isMaximized: false,
};

const store = new Store<WindowStateShape>({
  name: 'output-window-state',
  defaults: DEFAULT_STATE,
});

export function loadWindowState(): WindowStateShape {
  const bounds = store.get('bounds', DEFAULT_STATE.bounds);
  return {
    bounds: {
      x: typeof bounds.x === 'number' ? bounds.x : null,
      y: typeof bounds.y === 'number' ? bounds.y : null,
      width: bounds.width || DEFAULT_STATE.bounds.width,
      height: bounds.height || DEFAULT_STATE.bounds.height,
    },
    isMaximized: !!store.get('isMaximized', false),
  };
}

/**
 * Wires up listeners on `win` to keep the persisted state in sync. Debounced
 * so dragging/resizing doesn't thrash disk.
 */
export function attachWindowStatePersistence(win: BrowserWindow): void {
  let timer: NodeJS.Timeout | null = null;

  const persist = (): void => {
    if (win.isDestroyed()) return;
    const isMaximized = win.isMaximized();
    if (!isMaximized) {
      const b = win.getBounds();
      store.set('bounds', { x: b.x, y: b.y, width: b.width, height: b.height });
    }
    store.set('isMaximized', isMaximized);
  };

  const schedule = (): void => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(persist, 500);
  };

  win.on('move', schedule);
  win.on('resize', schedule);
  win.on('maximize', persist);
  win.on('unmaximize', persist);
  win.on('close', persist);
}
