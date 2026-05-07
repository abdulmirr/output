import { ipcMain, shell } from 'electron';
import {
  getClient,
  getUserId,
  isSignedIn,
  signOut,
  getEmail,
} from './auth.js';
import { getShortcuts, resetShortcuts, DEFAULT_SHORTCUTS } from './shortcut-store.js';
import { updateShortcuts } from './shortcuts.js';
import { hidePopup, type PopupKind } from './windows.js';
import { rebuildMenu } from './tray.js';
import { notifyDataChanged } from './refresh.js';

const MAX_BLOCK_DURATION = 12 * 60 * 60;

export function initIpc(): void {
  // ── Auth ──
  // Sign-in is owned by the main window's /login route (PKCE via @supabase/ssr).
  // The popups inherit the resulting session via cookie sync (see auth.ts →
  // syncSessionFromMainWindow), so there are no popup-side sign-in handlers
  // here. We expose just a read-only status query and a sign-out — the latter
  // is also exposed for completeness, but in practice users sign out from the
  // tray menu, not from a popup.
  ipcMain.handle('output:auth:status', () => ({
    signedIn: isSignedIn(),
    email: getEmail(),
  }));

  ipcMain.handle('output:auth:signOut', async () => {
    await signOut();
    rebuildMenu();
    return { ok: true };
  });

  // ── Shortcuts ──
  ipcMain.handle('output:shortcuts:get', () => ({
    current: getShortcuts(),
    defaults: DEFAULT_SHORTCUTS,
  }));

  ipcMain.handle(
    'output:shortcuts:set',
    (_e, args: { workBlock: string; addTask: string }) => updateShortcuts(args)
  );

  ipcMain.handle('output:shortcuts:reset', () => {
    resetShortcuts();
    return updateShortcuts(DEFAULT_SHORTCUTS);
  });

  // ── Window control ──
  ipcMain.on('output:window:close', (_e, kind: PopupKind) => hidePopup(kind));

  // ── Shell ──
  // Open a URL in the user's default browser. Restricted to http(s) and our
  // own custom scheme; we never want the renderer to push file:// or other
  // arbitrary schemes to the OS.
  ipcMain.handle('output:shell:openExternal', async (_e, url: string) => {
    if (typeof url !== 'string') return { ok: false, error: 'url must be a string' };
    const safe = /^(https?|output):\/\//i.test(url);
    if (!safe) return { ok: false, error: 'unsupported scheme' };
    await shell.openExternal(url);
    return { ok: true };
  });

  // ── Work block ──
  ipcMain.handle(
    'output:work-block:start',
    async (_e, args: { title: string; type: 'stopwatch' | 'timer'; plannedDuration: number | null }) => {
      const userId = getUserId();
      if (!userId) return { ok: false, error: 'Not signed in' };

      const title = args.title?.trim();
      if (!title) return { ok: false, error: 'Title is required' };
      if (title.length > 500) return { ok: false, error: 'Title too long' };
      if (args.type !== 'stopwatch' && args.type !== 'timer')
        return { ok: false, error: 'Invalid block type' };
      if (args.type === 'timer') {
        if (!args.plannedDuration || args.plannedDuration <= 0)
          return { ok: false, error: 'Duration is required' };
        if (args.plannedDuration > MAX_BLOCK_DURATION)
          return { ok: false, error: 'Duration exceeds 12h max' };
      }

      // Insert as an active, no-end-time block. The web app's active state is
      // localStorage-only, so the menu bar app records it directly as an active
      // row. User completes / discards it from the web app.
      const startTime = new Date().toISOString();
      const supabase = getClient();
      const { error } = await supabase.from('work_blocks').insert({
        user_id: userId,
        title,
        start_time: startTime,
        end_time: null,
        duration: 0,
        type: args.type,
        planned_duration: args.type === 'timer' ? args.plannedDuration : null,
        focus_score: null,
        thoughts: null,
        status: 'active',
      });
      if (error) return { ok: false, error: error.message };
      // Don't await — invalidation runs against the local Next server and
      // shouldn't block the popup's response. The IPC reply lets the popup
      // close immediately; the main window catches up via the refresh
      // broadcast a moment later.
      void notifyDataChanged(['blocks', 'daily-logs']);
      return { ok: true };
    }
  );

  // ── Tasks ──
  ipcMain.handle(
    'output:task:add',
    async (
      _e,
      args: {
        title: string;
        dueDate: string | null;
        estimatedDuration: number | null;
        notes: string | null;
      }
    ) => {
      const userId = getUserId();
      if (!userId) return { ok: false, error: 'Not signed in' };

      const title = args.title?.trim();
      if (!title) return { ok: false, error: 'Title is required' };
      if (title.length > 500) return { ok: false, error: 'Title too long' };
      if (args.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(args.dueDate))
        return { ok: false, error: 'Invalid date' };
      if (args.estimatedDuration != null) {
        if (args.estimatedDuration <= 0 || args.estimatedDuration > 8 * 3600)
          return { ok: false, error: 'Invalid duration' };
      }
      if (args.notes && args.notes.length > 5000)
        return { ok: false, error: 'Notes too long' };

      const supabase = getClient();

      // Drop into the user's default Inbox folder, matching web behavior.
      const { data: inbox } = await supabase
        .from('task_folders')
        .select('id')
        .eq('user_id', userId)
        .eq('is_default', true)
        .eq('name', 'Inbox')
        .single();

      const folderId = inbox?.id ?? null;

      let sortOrder = 0;
      if (folderId) {
        const { data: maxRow } = await supabase
          .from('tasks')
          .select('sort_order')
          .eq('user_id', userId)
          .eq('folder_id', folderId)
          .order('sort_order', { ascending: false })
          .limit(1)
          .single();
        sortOrder = maxRow ? (maxRow.sort_order || 0) + 1 : 0;
      }

      const { error } = await supabase.from('tasks').insert({
        user_id: userId,
        title,
        folder_id: folderId,
        estimated_duration: args.estimatedDuration,
        notes: args.notes,
        due_date: args.dueDate,
        sort_order: sortOrder,
      });
      if (error) return { ok: false, error: error.message };

      // Note: We deliberately don't sync to daily_todos here. The web app does
      // that via a Server Action that also walks daily_logs; replicating it here
      // doubles the failure surface. The next time the web app opens, its query
      // layer handles the surfacing.

      // Invalidate the main window's caches so the new task appears
      // immediately (instead of after a hard reload). Fire-and-forget — the
      // popup closes on the IPC reply, the main window catches up async.
      void notifyDataChanged(['tasks', 'daily-todos']);

      return { ok: true };
    }
  );
}
