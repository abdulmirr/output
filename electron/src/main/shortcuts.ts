import { globalShortcut } from 'electron';
import { showPopup } from './windows.js';
import { getShortcuts, setShortcuts, type Shortcuts } from './shortcut-store.js';
import { rebuildMenu } from './tray.js';

let registered: string[] = [];

export function registerShortcuts(): void {
  unregisterShortcuts();
  const sc = getShortcuts();
  tryRegister(sc.workBlock, () => showPopup('work-block'));
  tryRegister(sc.addTask, () => showPopup('add-task'));
}

function tryRegister(accelerator: string, fn: () => void): boolean {
  try {
    const ok = globalShortcut.register(accelerator, fn);
    if (ok) {
      registered.push(accelerator);
      return true;
    }
  } catch {
    // Bad accelerator string — silently skip, surfaced in preferences UI
  }
  return false;
}

export function unregisterShortcuts(): void {
  for (const a of registered) {
    try {
      globalShortcut.unregister(a);
    } catch {
      // ignore
    }
  }
  registered = [];
}

export interface UpdateResult {
  ok: boolean;
  error?: string;
  conflict?: 'workBlock' | 'addTask';
}

/** Validates → persists → re-registers → rebuilds tray menu. */
export function updateShortcuts(next: Shortcuts): UpdateResult {
  if (!next.workBlock?.trim() || !next.addTask?.trim()) {
    return { ok: false, error: 'Both shortcuts are required' };
  }
  if (next.workBlock === next.addTask) {
    return { ok: false, error: 'Shortcuts must be different' };
  }
  // Probe registration before committing — globalShortcut.register returns false
  // if the OS won't accept the binding (taken by another app, malformed, etc.)
  unregisterShortcuts();
  const wbOk = globalShortcut.register(next.workBlock, () => showPopup('work-block'));
  if (!wbOk) {
    registerShortcuts(); // restore previous
    return { ok: false, error: 'Could not register work block shortcut', conflict: 'workBlock' };
  }
  const tOk = globalShortcut.register(next.addTask, () => showPopup('add-task'));
  if (!tOk) {
    globalShortcut.unregister(next.workBlock);
    registerShortcuts(); // restore previous
    return { ok: false, error: 'Could not register add task shortcut', conflict: 'addTask' };
  }
  registered = [next.workBlock, next.addTask];
  setShortcuts(next);
  rebuildMenu();
  return { ok: true };
}
