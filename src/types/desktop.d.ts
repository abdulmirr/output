/**
 * Ambient declaration for the desktop-app preload bridge.
 *
 * The Electron desktop wrapper injects a small `window.outputDesktop` object
 * into the renderer (see electron/src/preload/index.ts). The web app uses it
 * to detect that it's running inside the desktop shell, route OAuth flows
 * through the user's default browser, mirror menu bar shortcut preferences
 * into the global accelerator registry, and react to data mutations made by
 * menu bar popups.
 *
 * In a normal web browser the property is `undefined`, so always feature-test
 * before use:
 *
 *   if (typeof window !== 'undefined' && window.outputDesktop?.isDesktop) {
 *     ...
 *   }
 */

export {};

/**
 * Shortcut tuple stored by the desktop app. Each value is an Electron-format
 * accelerator string ("CommandOrControl+Shift+O", "Alt+F1", etc.).
 * See https://www.electronjs.org/docs/latest/api/accelerator.
 */
export interface DesktopShortcuts {
  workBlock: string;
  addTask: string;
}

declare global {
  interface Window {
    outputDesktop?: {
      /** Always `true` when running inside the desktop app. */
      isDesktop: true;
      /** Open a URL in the user's default browser. Used for OAuth sign-in. */
      openExternal(url: string): Promise<void>;
      /**
       * Subscribe to refresh broadcasts from the menu bar. Fires after the
       * user starts a work block or adds a task from a popup, once the main
       * process has invalidated the Next server's caches. Hook this up to
       * `router.refresh()` so the visible page updates without a reload.
       * Returns an unsubscribe function.
       */
      onRefresh(cb: () => void): () => void;
      /** Read the currently registered global shortcuts plus the built-in defaults. */
      getShortcuts(): Promise<{
        current: DesktopShortcuts;
        defaults: DesktopShortcuts;
      }>;
      /**
       * Persist a new shortcut pair AND re-register the global accelerators.
       * Returns `{ ok: false, conflict }` when one of the combos is already
       * taken by another macOS app (or is malformed); the caller should keep
       * the previous value and surface an error.
       */
      setShortcuts(next: DesktopShortcuts): Promise<{
        ok: boolean;
        error?: string;
        conflict?: 'workBlock' | 'addTask';
      }>;
      /** Reset both shortcuts to their defaults and re-register. */
      resetShortcuts(): Promise<{ ok: boolean; error?: string }>;
    };
  }
}
