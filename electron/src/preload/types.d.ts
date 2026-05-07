// Ambient types so the renderer can use `window.output` without importing the
// preload module (which is a different bundle).

export interface Shortcuts {
  workBlock: string;
  addTask: string;
}

export interface OutputApi {
  authStatus(): Promise<{ signedIn: boolean; email: string | null }>;
  signIn(email: string, password: string): Promise<{ ok: boolean; error?: string }>;
  signInWithGoogle(): Promise<{ ok: boolean; error?: string }>;
  signOut(): Promise<{ ok: boolean }>;
  getShortcuts(): Promise<{ current: Shortcuts; defaults: Shortcuts }>;
  setShortcuts(
    next: Shortcuts
  ): Promise<{ ok: boolean; error?: string; conflict?: 'workBlock' | 'addTask' }>;
  resetShortcuts(): Promise<{ ok: boolean; error?: string }>;
  startWorkBlock(args: {
    title: string;
    type: 'stopwatch' | 'timer';
    plannedDuration: number | null;
  }): Promise<{ ok: boolean; error?: string }>;
  addTask(args: {
    title: string;
    dueDate: string | null;
    estimatedDuration: number | null;
    notes: string | null;
  }): Promise<{ ok: boolean; error?: string }>;
  closeWindow(kind: 'work-block' | 'add-task' | 'preferences' | 'login'): void;
  onPopupOpened(cb: () => void): () => void;
  onOAuthResult(cb: (result: { ok: boolean; error?: string }) => void): () => void;
}

export interface OutputDesktopApi {
  /** Always true when running inside the desktop app — used as a feature detect. */
  isDesktop: true;
  /** Open a URL in the user's default browser. Used for OAuth sign-in flows. */
  openExternal(url: string): Promise<void>;
  /**
   * Subscribe to "data changed in the menu bar, please refresh" broadcasts.
   * Fires after a menu bar mutation once the main process has invalidated
   * the local Next server's caches. Wire this to `router.refresh()` in the
   * web app's layout. Returns an unsubscribe fn.
   */
  onRefresh(cb: () => void): () => void;
  /** Read the currently registered global menu bar shortcuts. */
  getShortcuts(): Promise<{ current: Shortcuts; defaults: Shortcuts }>;
  /** Persist + re-register a new shortcut pair. Returns conflict info on failure. */
  setShortcuts(
    next: Shortcuts
  ): Promise<{ ok: boolean; error?: string; conflict?: 'workBlock' | 'addTask' }>;
  /** Reset both shortcuts to their defaults and re-register. */
  resetShortcuts(): Promise<{ ok: boolean; error?: string }>;
}

declare global {
  interface Window {
    output: OutputApi;
    outputDesktop?: OutputDesktopApi;
  }
}

export {};
