// Helpers for capturing/displaying Electron-style accelerator strings.
// Electron format: "CommandOrControl+Shift+O", "Alt+F1", etc.
// https://www.electronjs.org/docs/latest/api/accelerator

const SYMBOLS_MAC: Record<string, string> = {
  CommandOrControl: '⌘', // ⌘
  Cmd: '⌘',
  Command: '⌘',
  Control: '⌃',
  Ctrl: '⌃',
  Alt: '⌥',
  Option: '⌥',
  Shift: '⇧',
};

export function formatAccelerator(accel: string): string {
  if (!accel) return '';
  return accel
    .split('+')
    .map((part) => SYMBOLS_MAC[part] ?? part.toUpperCase())
    .join('');
}

/** Reads a KeyboardEvent and returns an Electron-format accelerator string, or null
 *  if the keystroke isn't a complete shortcut yet (only modifiers held, etc.). */
export function eventToAccelerator(e: KeyboardEvent): string | null {
  // Skip pure modifier presses
  const k = e.key;
  const isModifier = k === 'Meta' || k === 'Control' || k === 'Alt' || k === 'Shift' || k === 'Dead';
  if (isModifier) return null;

  // Require at least one non-shift modifier — global shortcuts without Cmd/Ctrl/Alt
  // would steal common typing keys.
  const hasReal = e.metaKey || e.ctrlKey || e.altKey;
  if (!hasReal) return null;

  const parts: string[] = [];
  // Use CommandOrControl so the same accelerator works on Win/Linux later
  if (e.metaKey) parts.push('CommandOrControl');
  else if (e.ctrlKey) parts.push('CommandOrControl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');

  // Map keys to Electron's expected names
  const mapped = mapKey(e);
  if (!mapped) return null;
  parts.push(mapped);
  return parts.join('+');
}

function mapKey(e: KeyboardEvent): string | null {
  const k = e.key;
  if (k.length === 1) return k.toUpperCase();
  // Function keys
  if (/^F\d{1,2}$/.test(k)) return k;
  switch (k) {
    case 'ArrowUp': return 'Up';
    case 'ArrowDown': return 'Down';
    case 'ArrowLeft': return 'Left';
    case 'ArrowRight': return 'Right';
    case ' ': return 'Space';
    case 'Tab': return 'Tab';
    case 'Enter': return 'Return';
    case 'Backspace': return 'Backspace';
    case 'Delete': return 'Delete';
    case 'Escape': return 'Escape';
    case 'Home': return 'Home';
    case 'End': return 'End';
    case 'PageUp': return 'PageUp';
    case 'PageDown': return 'PageDown';
    default: return null;
  }
}
