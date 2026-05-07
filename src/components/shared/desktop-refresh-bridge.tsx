'use client';

/**
 * Listens for "data changed in the menu bar, please refresh" broadcasts and
 * triggers `router.refresh()` so the currently rendered Server Component tree
 * picks up the new data.
 *
 * Why we need this: menu bar popups (Cmd+Shift+O / Cmd+Shift+U) write directly
 * to Supabase via the Electron main process, bypassing the Next server that's
 * driving the main window. Without this bridge, the cached snapshot in the
 * main window keeps showing the pre-mutation state until the user navigates
 * away and back, OR closes and reopens the app.
 *
 * The flow is:
 *   menu bar popup → IPC → main process inserts row → POST /api/desktop/revalidate
 *     → main process broadcasts `output:desktop:refresh` → this component's
 *     `onRefresh` callback fires → router.refresh() → fresh server render.
 *
 * Lives in the (app) layout — only authenticated routes need this, and we
 * don't want to fire `router.refresh()` on /login or marketing pages.
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function DesktopRefreshBridge(): null {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const desktop = window.outputDesktop;
    if (!desktop?.isDesktop || typeof desktop.onRefresh !== 'function') return;

    return desktop.onRefresh(() => {
      router.refresh();
    });
  }, [router]);

  return null;
}
