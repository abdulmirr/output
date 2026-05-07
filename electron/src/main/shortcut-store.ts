import Store from 'electron-store';

export interface Shortcuts {
  workBlock: string; // Electron accelerator format
  addTask: string;
}

// Defaults — match the web app's HOTKEYS constants
export const DEFAULT_SHORTCUTS: Shortcuts = {
  workBlock: 'CommandOrControl+Shift+O',
  addTask: 'CommandOrControl+Shift+U',
};

interface SchemaShape {
  shortcuts: Shortcuts;
}

const store = new Store<SchemaShape>({
  name: 'output-config',
  defaults: { shortcuts: DEFAULT_SHORTCUTS },
});

export function getShortcuts(): Shortcuts {
  // electron-store's `.get` works at any time; fall back defensively if a
  // partial object got persisted from a prior version.
  const sc = store.get('shortcuts', DEFAULT_SHORTCUTS) as Partial<Shortcuts>;
  return {
    workBlock: sc.workBlock || DEFAULT_SHORTCUTS.workBlock,
    addTask: sc.addTask || DEFAULT_SHORTCUTS.addTask,
  };
}

export function setShortcuts(next: Shortcuts): void {
  store.set('shortcuts', next);
}

export function resetShortcuts(): void {
  store.set('shortcuts', DEFAULT_SHORTCUTS);
}
