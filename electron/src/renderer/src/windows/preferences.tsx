import { useEffect, useState } from 'react';
import { eventToAccelerator, formatAccelerator } from '../lib/shortcut';
import type { Shortcuts } from '../../../preload/types';

export function PreferencesWindow(): React.ReactElement {
  const [current, setCurrent] = useState<Shortcuts | null>(null);
  const [defaults, setDefaults] = useState<Shortcuts | null>(null);
  const [editing, setEditing] = useState<'workBlock' | 'addTask' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    window.output.getShortcuts().then(({ current, defaults }) => {
      setCurrent(current);
      setDefaults(defaults);
    });
    const off = window.output.onPopupOpened(() => {
      window.output.getShortcuts().then(({ current }) => setCurrent(current));
      setError(null);
      setEditing(null);
    });
    return off;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !editing) window.output.closeWindow('preferences');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing]);

  // While capturing, intercept all keystrokes
  useEffect(() => {
    if (!editing || !current) return;
    const onKey = (e: KeyboardEvent): void => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setEditing(null);
        return;
      }
      const accel = eventToAccelerator(e);
      if (!accel) return;
      void save({ ...current, [editing]: accel } as Shortcuts);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [editing, current]);

  const save = async (next: Shortcuts): Promise<void> => {
    setError(null);
    const r = await window.output.setShortcuts(next);
    if (!r.ok) {
      setError(r.error || 'Could not save');
      setEditing(null);
      return;
    }
    setCurrent(next);
    setEditing(null);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1200);
  };

  const reset = async (): Promise<void> => {
    const r = await window.output.resetShortcuts();
    if (!r.ok) { setError(r.error || 'Could not reset'); return; }
    const fresh = await window.output.getShortcuts();
    setCurrent(fresh.current);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1200);
  };

  if (!current) {
    return <div className="popup-shell p-6 text-sm text-[color:var(--color-muted-foreground)]">Loading…</div>;
  }

  return (
    <div className="popup-shell flex flex-col p-6">
      <div className="mb-5">
        <h2 className="text-lg font-light tracking-tight">Preferences</h2>
        <p className="text-sm text-[color:var(--color-muted-foreground)]">Customize global shortcuts.</p>
      </div>

      <div className="space-y-3 mb-5">
        <ShortcutRow
          label="Start work block"
          value={current.workBlock}
          editing={editing === 'workBlock'}
          onEdit={() => { setError(null); setEditing('workBlock'); }}
          onCancel={() => setEditing(null)}
        />
        <ShortcutRow
          label="Add task"
          value={current.addTask}
          editing={editing === 'addTask'}
          onEdit={() => { setError(null); setEditing('addTask'); }}
          onCancel={() => setEditing(null)}
        />
      </div>

      {error && <p className="text-xs text-red-500 mb-2">{error}</p>}
      {savedFlash && <p className="text-xs text-emerald-500 mb-2">Saved.</p>}

      {defaults && (
        <p className="text-xs text-[color:var(--color-muted-foreground)] mb-2">
          Defaults: {formatAccelerator(defaults.workBlock)} · {formatAccelerator(defaults.addTask)}
        </p>
      )}

      <div className="mt-auto flex gap-2 justify-between">
        <button
          onClick={reset}
          className="rounded-xl px-5 py-2 text-sm font-light border border-[color:var(--color-border)] hover:bg-[color:var(--color-muted)] transition-colors"
        >
          Reset to defaults
        </button>
        <button
          onClick={() => window.output.closeWindow('preferences')}
          className="rounded-xl px-5 py-2 text-sm font-light bg-[color:var(--color-foreground)] text-[color:var(--color-background)]"
        >
          Done
        </button>
      </div>
    </div>
  );
}

function ShortcutRow(props: {
  label: string;
  value: string;
  editing: boolean;
  onEdit: () => void;
  onCancel: () => void;
}): React.ReactElement {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm">{props.label}</span>
      {props.editing ? (
        <button
          onClick={props.onCancel}
          className="rounded-md px-3 py-1.5 text-sm font-mono border border-[color:var(--color-foreground)]/40 bg-[color:var(--color-muted)] animate-pulse"
        >
          Press keys… (esc to cancel)
        </button>
      ) : (
        <button
          onClick={props.onEdit}
          className="rounded-md px-3 py-1.5 text-sm font-mono border border-[color:var(--color-border)] hover:bg-[color:var(--color-muted)] transition-colors min-w-[80px]"
        >
          {formatAccelerator(props.value)}
        </button>
      )}
    </div>
  );
}
