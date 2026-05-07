const KEY_LABELS: Record<string, string> = {
  meta: 'Cmd',
  ctrl: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
};

const KEY_SYMBOLS: Record<string, string> = {
  meta: '\u2318',
  shift: '\u21e7',
  ctrl: '\u2303',
  alt: '\u2325',
};

export function formatShortcutText(shortcut: string): string {
  return shortcut
    .split('+')
    .map((k) => KEY_LABELS[k.toLowerCase()] ?? k.toUpperCase())
    .join('+');
}

export function formatShortcutSymbols(shortcut: string): string[] {
  return shortcut
    .split('+')
    .map((k) => KEY_SYMBOLS[k.toLowerCase()] ?? k.toUpperCase());
}

export function keyEventToShortcut(e: KeyboardEvent): string | null {
  const key = e.key.toLowerCase();
  if (['meta', 'control', 'alt', 'shift', 'dead'].includes(key)) return null;

  const hasRealModifier = e.metaKey || e.ctrlKey || e.altKey;
  if (!hasRealModifier) return null;

  const parts: string[] = [];
  if (e.metaKey) parts.push('meta');
  if (e.ctrlKey) parts.push('ctrl');
  if (e.altKey) parts.push('alt');
  if (e.shiftKey) parts.push('shift');
  parts.push(key);
  return parts.join('+');
}

/**
 * Combos we never let a user assign to a customisable shortcut. `meta+/`
 * (cheat sheet) and `escape` (close overlay / minimize) are non-negotiable
 * baseline UX. Use `isReservedShortcut(combo, exclude?)` so callers can pass
 * an additional combo to forbid (typically the OTHER customisable shortcut,
 * to keep the two distinct).
 */
const RESERVED_SHORTCUTS = new Set(['meta+/', 'escape']);

export function isReservedShortcut(shortcut: string, exclude?: string): boolean {
  if (RESERVED_SHORTCUTS.has(shortcut)) return true;
  if (exclude && shortcut === exclude) return true;
  return false;
}

// ── Web ↔ Electron accelerator format conversion ──
//
// react-hotkeys-hook expects "meta+shift+u".
// Electron's globalShortcut.register expects "CommandOrControl+Shift+U".
// Both formats round-trip losslessly for the keys we allow (modifiers + a
// single non-modifier key).

const WEB_TO_ACCEL_KEY: Record<string, string> = {
  arrowup: 'Up',
  arrowdown: 'Down',
  arrowleft: 'Left',
  arrowright: 'Right',
  ' ': 'Space',
  space: 'Space',
  enter: 'Return',
  return: 'Return',
  tab: 'Tab',
  escape: 'Escape',
  esc: 'Escape',
  backspace: 'Backspace',
  delete: 'Delete',
  home: 'Home',
  end: 'End',
  pageup: 'PageUp',
  pagedown: 'PageDown',
};

const ACCEL_TO_WEB_KEY: Record<string, string> = {
  Up: 'arrowup',
  Down: 'arrowdown',
  Left: 'arrowleft',
  Right: 'arrowright',
  Space: 'space',
  Return: 'enter',
  Tab: 'tab',
  Escape: 'escape',
  Backspace: 'backspace',
  Delete: 'delete',
  Home: 'home',
  End: 'end',
  PageUp: 'pageup',
  PageDown: 'pagedown',
};

/** "meta+shift+u" → "CommandOrControl+Shift+U" */
export function webShortcutToAccelerator(shortcut: string): string {
  return shortcut
    .split('+')
    .map((raw) => {
      const k = raw.toLowerCase();
      if (k === 'meta' || k === 'ctrl' || k === 'control') return 'CommandOrControl';
      if (k === 'alt' || k === 'option') return 'Alt';
      if (k === 'shift') return 'Shift';
      if (k.length === 1) return k.toUpperCase();
      if (/^f\d{1,2}$/.test(k)) return k.toUpperCase();
      return WEB_TO_ACCEL_KEY[k] ?? raw.toUpperCase();
    })
    .join('+');
}

/** "CommandOrControl+Shift+U" → "meta+shift+u" */
export function acceleratorToWebShortcut(accel: string): string {
  return accel
    .split('+')
    .map((raw) => {
      if (raw === 'CommandOrControl' || raw === 'Cmd' || raw === 'Command') return 'meta';
      if (raw === 'Control' || raw === 'Ctrl') return 'ctrl';
      if (raw === 'Alt' || raw === 'Option') return 'alt';
      if (raw === 'Shift') return 'shift';
      if (/^F\d{1,2}$/.test(raw)) return raw.toLowerCase();
      return ACCEL_TO_WEB_KEY[raw] ?? raw.toLowerCase();
    })
    .join('+');
}
