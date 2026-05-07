import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { HOTKEYS } from '@/lib/constants';

/**
 * Source of truth for customizable hotkeys in the web layer.
 *
 * Two consumers:
 *  - `GlobalHotkeys` registers `useHotkeys(workBlockShortcut, …)` and
 *    `useHotkeys(addTaskShortcut, …)` so an in-page keypress opens the right
 *    overlay (this is what runs in a regular browser).
 *  - The Settings page's `ShortcutRecorder` reads/writes these values, AND —
 *    when running inside the Electron desktop app — mirrors them to the
 *    OS-wide global accelerator registry via `window.outputDesktop.setShortcuts`.
 *    The mirror keeps the in-app hotkey and the menu bar's global shortcut
 *    aligned, so a user who customizes one finds both honoured the same way.
 *
 * Stored values are in the web format ("meta+shift+u"), matching what
 * react-hotkeys-hook understands. The desktop bridge translates to/from the
 * Electron accelerator format ("CommandOrControl+Shift+U") at the boundary.
 */
interface ShortcutState {
  workBlockShortcut: string;
  addTaskShortcut: string;
  setWorkBlockShortcut: (shortcut: string) => void;
  setAddTaskShortcut: (shortcut: string) => void;
  resetWorkBlockShortcut: () => void;
  resetAddTaskShortcut: () => void;
  /** Bulk set — used when reconciling with the desktop app's stored values. */
  hydrate: (next: { workBlockShortcut: string; addTaskShortcut: string }) => void;
}

export const useShortcutStore = create<ShortcutState>()(
  persist(
    (set) => ({
      workBlockShortcut: HOTKEYS.TOGGLE_WORK_BLOCK,
      addTaskShortcut: HOTKEYS.ADD_TASK,
      setWorkBlockShortcut: (workBlockShortcut) => set({ workBlockShortcut }),
      setAddTaskShortcut: (addTaskShortcut) => set({ addTaskShortcut }),
      resetWorkBlockShortcut: () =>
        set({ workBlockShortcut: HOTKEYS.TOGGLE_WORK_BLOCK }),
      resetAddTaskShortcut: () => set({ addTaskShortcut: HOTKEYS.ADD_TASK }),
      hydrate: (next) =>
        set({
          workBlockShortcut: next.workBlockShortcut,
          addTaskShortcut: next.addTaskShortcut,
        }),
    }),
    { name: 'output-shortcuts' }
  )
);
