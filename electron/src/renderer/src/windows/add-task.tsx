import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { parseDuration, formatDuration, parseDate, formatDateLabel } from '../lib/utils';

export function AddTaskWindow(): React.ReactElement {
  const [title, setTitle] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [dueDate, setDueDate] = useState<string>('');
  const [durationInput, setDurationInput] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    window.output.authStatus().then(({ signedIn }) => setAuthed(signedIn));
  }, []);

  useEffect(() => {
    const off = window.output.onPopupOpened(() => {
      setTitle('');
      setDateInput('');
      setDueDate('');
      setDurationInput('');
      setNotes('');
      setError(null);
      setSubmitting(false);
      requestAnimationFrame(() => titleRef.current?.focus());
    });
    titleRef.current?.focus();
    return off;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') window.output.closeWindow('add-task');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleDateChange = (val: string): void => {
    setDateInput(val);
    if (!val.trim()) {
      setDueDate('');
      return;
    }
    setDueDate(parseDate(val) ?? '');
  };

  const handleSave = async (): Promise<void> => {
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    const estimated = durationInput ? parseDuration(durationInput) : null;
    const result = await window.output.addTask({
      title: title.trim(),
      dueDate: dueDate || null,
      estimatedDuration: estimated,
      notes: notes.trim() || null,
    });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Could not add task');
      return;
    }
    window.output.closeWindow('add-task');
  };

  if (authed === false) return <NotSignedInTask />;

  return (
    <div className="popup-shell flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-[color:var(--color-border)]/60">
        <span className="text-xs font-medium uppercase tracking-wider text-[color:var(--color-muted-foreground)]">
          New Task
        </span>
        <button
          onClick={() => window.output.closeWindow('add-task')}
          className="p-1 rounded text-[color:var(--color-muted-foreground)] hover:bg-[color:var(--color-muted)] hover:text-[color:var(--color-foreground)] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="px-5 py-4 space-y-5 flex-1 overflow-auto">
        <textarea
          ref={titleRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSave();
            }
          }}
          rows={2}
          placeholder="What do you want to get done?"
          autoComplete="off"
          autoFocus
          className="w-full text-base font-medium bg-transparent outline-none resize-none leading-snug placeholder:text-[color:var(--color-muted-foreground)]/50"
        />

        <Field label="Date">
          <div className="flex items-center gap-2">
            <input
              value={dateInput}
              onChange={(e) => handleDateChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && title.trim()) handleSave();
              }}
              placeholder="today, tmr, next wed…"
              autoComplete="off"
              className="w-full text-sm bg-transparent outline-none border-b border-transparent focus:border-[color:var(--color-border)] transition-colors pb-1 placeholder:text-[color:var(--color-muted-foreground)]/50"
            />
            {dueDate && (
              <button
                onClick={() => { setDueDate(''); setDateInput(''); }}
                className="p-0.5 text-[color:var(--color-muted-foreground)] hover:text-[color:var(--color-foreground)] shrink-0"
                aria-label="Clear date"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {dueDate && <p className="text-xs text-[color:var(--color-muted-foreground)] mt-1">{formatDateLabel(dueDate)}</p>}
          {dateInput.trim() && !dueDate && (
            <p className="text-xs text-[color:var(--color-muted-foreground)]/50 mt-1">Try: today, tmr, next wed, mar 15</p>
          )}
        </Field>

        <Field label="Duration">
          <input
            value={durationInput}
            onChange={(e) => setDurationInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && title.trim()) handleSave();
            }}
            placeholder="45m, 2h 30m"
            autoComplete="off"
            className="w-full text-sm bg-transparent outline-none border-b border-transparent focus:border-[color:var(--color-border)] transition-colors pb-1 placeholder:text-[color:var(--color-muted-foreground)]/50"
          />
          {durationInput && parseDuration(durationInput) && (
            <p className="text-xs text-[color:var(--color-muted-foreground)] mt-1">{formatDuration(parseDuration(durationInput)!)}</p>
          )}
        </Field>

        <Field label="Notes">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add notes…"
            rows={2}
            className="w-full text-sm bg-transparent outline-none resize-none placeholder:text-[color:var(--color-muted-foreground)]/50 leading-relaxed"
          />
        </Field>

        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>

      {/* Footer */}
      <div className="flex gap-3 px-5 pb-5 pt-2">
        <button
          onClick={() => window.output.closeWindow('add-task')}
          className="flex-1 rounded-xl px-4 py-2 text-sm font-light border border-[color:var(--color-border)] hover:bg-[color:var(--color-muted)] transition-colors"
        >
          Discard
        </button>
        <button
          onClick={handleSave}
          disabled={!title.trim() || submitting}
          className="flex-1 rounded-xl px-4 py-2 text-sm font-light bg-[color:var(--color-foreground)] text-[color:var(--color-background)] disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
        >
          {submitting ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

function Field(props: { label: string; children: React.ReactNode }): React.ReactElement {
  return (
    <div className="space-y-1">
      <label className="text-xs text-[color:var(--color-muted-foreground)]">{props.label}</label>
      {props.children}
    </div>
  );
}

function NotSignedInTask(): React.ReactElement {
  return (
    <div className="popup-shell flex flex-col items-center justify-center p-8 text-center gap-3">
      <p className="text-base font-light">Sign in to use Output</p>
      <p className="text-sm text-[color:var(--color-muted-foreground)]">Open the menu bar icon → Sign in…</p>
      <button
        onClick={() => window.output.closeWindow('add-task')}
        className="mt-2 rounded-xl px-5 py-2 text-sm font-light border border-[color:var(--color-border)]"
      >
        Close
      </button>
    </div>
  );
}
