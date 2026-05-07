import { contextBridge, ipcRenderer } from 'electron';

const api = {
  // ── Auth ──
  // No popup-side sign-in: the tray's "Sign in…" menu item routes the user
  // to the main window's /login (PKCE via @supabase/ssr). The popups inherit
  // that session via cookie sync in the main process. Only status + sign-out
  // are exposed here.
  authStatus: (): Promise<{ signedIn: boolean; email: string | null }> =>
    ipcRenderer.invoke('output:auth:status'),
  signOut: (): Promise<{ ok: boolean }> => ipcRenderer.invoke('output:auth:signOut'),

  // ── Shortcuts ──
  getShortcuts: (): Promise<{ current: Shortcuts; defaults: Shortcuts }> =>
    ipcRenderer.invoke('output:shortcuts:get'),
  setShortcuts: (
    next: Shortcuts
  ): Promise<{ ok: boolean; error?: string; conflict?: 'workBlock' | 'addTask' }> =>
    ipcRenderer.invoke('output:shortcuts:set', next),
  resetShortcuts: (): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('output:shortcuts:reset'),

  // ── Work block ──
  startWorkBlock: (args: {
    title: string;
    type: 'stopwatch' | 'timer';
    plannedDuration: number | null;
  }): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('output:work-block:start', args),

  // ── Task ──
  addTask: (args: {
    title: string;
    dueDate: string | null;
    estimatedDuration: number | null;
    notes: string | null;
  }): Promise<{ ok: boolean; error?: string }> => ipcRenderer.invoke('output:task:add', args),

  // ── Window control ──
  closeWindow: (kind: 'work-block' | 'add-task' | 'preferences'): void =>
    ipcRenderer.send('output:window:close', kind),

  // ── Lifecycle events from main ──
  onPopupOpened: (cb: () => void): (() => void) => {
    const handler = (): void => cb();
    ipcRenderer.on('output:popup:opened', handler);
    return () => ipcRenderer.off('output:popup:opened', handler);
  },
};

export interface Shortcuts {
  workBlock: string;
  addTask: string;
}

contextBridge.exposeInMainWorld('output', api);

// ── Desktop bridge — used by the main window's web-app renderer ──
// The popups don't use this, but exposing it on every preload-enabled window
// keeps the bridge surface uniform (and harmless).
const desktopApi = {
  isDesktop: true as const,
  // Open a URL in the user's default browser instead of navigating in-app.
  // Used by the web app's OAuth flow: it gets a Google sign-in URL from the
  // server action and pushes it through here so the user signs in in their
  // real browser, not embedded.
  openExternal: (url: string): Promise<void> =>
    ipcRenderer.invoke('output:shell:openExternal', url),

  /**
   * Subscribe to "data changed in the menu bar, please refresh" events. The
   * main process broadcasts this on `output:desktop:refresh` after a menu bar
   * mutation (start work block, add task) once it's invalidated the local
   * Next server's caches. The web app's DesktopRefreshBridge listens here
   * and calls `router.refresh()`.
   *
   * Returns an unsubscribe fn — wire it into your useEffect cleanup.
   */
  onRefresh: (cb: () => void): (() => void) => {
    const handler = (): void => cb();
    ipcRenderer.on('output:desktop:refresh', handler);
    return () => ipcRenderer.off('output:desktop:refresh', handler);
  },

  /**
   * Read / write the global menu bar shortcuts from inside the web app's
   * settings page. Same wire as the popups' `window.output.*` calls — the
   * main process treats both surfaces identically (electron/src/main/ipc.ts).
   */
  getShortcuts: (): Promise<{ current: Shortcuts; defaults: Shortcuts }> =>
    ipcRenderer.invoke('output:shortcuts:get'),
  setShortcuts: (
    next: Shortcuts
  ): Promise<{ ok: boolean; error?: string; conflict?: 'workBlock' | 'addTask' }> =>
    ipcRenderer.invoke('output:shortcuts:set', next),
  resetShortcuts: (): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('output:shortcuts:reset'),
};

contextBridge.exposeInMainWorld('outputDesktop', desktopApi);

export type OutputApi = typeof api;
export type OutputDesktopApi = typeof desktopApi;
