import { useEffect, useRef, useState } from 'react';
import { Clock, Timer } from 'lucide-react';
import { cn, parseDuration, formatDuration } from '../lib/utils';

const PHRASES = [
  'Study for CS 225',
  'Draft out Position essay outline',
  'Brainstorm content ideas',
  'Schedule 3 carousels for the week',
  'Deep work building product',
];

type Mode = 'stopwatch' | 'timer';

export function WorkBlockWindow(): React.ReactElement {
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<Mode>('stopwatch');
  const [durationInput, setDurationInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.output.authStatus().then(({ signedIn }) => setAuthed(signedIn));
  }, []);

  // Reset and refocus whenever the popup is summoned
  useEffect(() => {
    const off = window.output.onPopupOpened(() => {
      setTitle('');
      setMode('stopwatch');
      setDurationInput('');
      setError(null);
      setSubmitting(false);
      requestAnimationFrame(() => inputRef.current?.focus());
    });
    inputRef.current?.focus();
    return off;
  }, []);

  // Esc closes
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') window.output.closeWindow('work-block');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Animated placeholder (typewriter from web app)
  const placeholder = useTypewriterPlaceholder(PHRASES);

  const plannedDuration = mode === 'timer' ? parseDuration(durationInput) : null;
  const canSubmit =
    !!title.trim() && !submitting && (mode === 'stopwatch' || (mode === 'timer' && !!plannedDuration));

  const handleSubmit = async (): Promise<void> => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    const result = await window.output.startWorkBlock({
      title: title.trim(),
      type: mode,
      plannedDuration,
    });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Could not start block');
      return;
    }
    window.output.closeWindow('work-block');
  };

  if (authed === false) return <NotSignedIn kind="work-block" />;

  return (
    <div className="popup-shell flex flex-col p-6">
      <div className="space-y-1 mb-5">
        <h2 className="text-lg font-light tracking-tight">Start work block</h2>
        <p className="text-sm text-[color:var(--color-muted-foreground)]">What are you working on?</p>
      </div>

      <input
        ref={inputRef}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
        placeholder={`ex ${placeholder}`}
        autoFocus
        autoComplete="off"
        className="w-full bg-transparent border-0 border-b border-[color:var(--color-border)] focus:border-[color:var(--color-foreground)]/40 outline-none text-base font-light pb-2 mb-5 transition-colors placeholder:text-[color:var(--color-muted-foreground)]/60"
      />

      <p className="text-sm text-[color:var(--color-muted-foreground)] mb-2">Mode</p>
      <div className="grid grid-cols-2 gap-2 mb-5">
        <ModeButton active={mode === 'stopwatch'} onClick={() => setMode('stopwatch')} icon={<Clock className="h-3.5 w-3.5" />} label="Stopwatch" />
        <ModeButton active={mode === 'timer'} onClick={() => setMode('timer')} icon={<Timer className="h-3.5 w-3.5" />} label="Timer" />
      </div>

      {mode === 'timer' && (
        <div className="mb-5">
          <p className="text-sm text-[color:var(--color-muted-foreground)] mb-2">Duration</p>
          <input
            value={durationInput}
            onChange={(e) => setDurationInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            placeholder="45m, 1h 30m"
            className="w-full bg-transparent border-0 border-b border-[color:var(--color-border)] focus:border-[color:var(--color-foreground)]/40 outline-none text-sm font-light pb-1.5 transition-colors placeholder:text-[color:var(--color-muted-foreground)]/60"
            autoComplete="off"
          />
          {plannedDuration && (
            <p className="text-xs text-[color:var(--color-muted-foreground)] mt-1.5">{formatDuration(plannedDuration)}</p>
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-500 mb-3">{error}</p>}

      <div className="mt-auto flex gap-2 justify-end">
        <button
          onClick={() => window.output.closeWindow('work-block')}
          className="rounded-xl px-5 py-2 text-sm font-light border border-[color:var(--color-border)] hover:bg-[color:var(--color-muted)] transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="rounded-xl px-5 py-2 text-sm font-light bg-[color:var(--color-foreground)] text-[color:var(--color-background)] disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
        >
          {submitting ? 'Starting…' : 'Start'}
        </button>
      </div>
    </div>
  );
}

function ModeButton(props: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }): React.ReactElement {
  return (
    <button
      onClick={props.onClick}
      className={cn(
        'flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-light border transition-colors',
        props.active
          ? 'bg-[color:var(--color-foreground)] text-[color:var(--color-background)] border-[color:var(--color-foreground)]'
          : 'bg-transparent text-[color:var(--color-muted-foreground)] border-[color:var(--color-border)] hover:text-[color:var(--color-foreground)]'
      )}
    >
      {props.icon}
      {props.label}
    </button>
  );
}

function NotSignedIn(props: { kind: 'work-block' | 'add-task' }): React.ReactElement {
  return (
    <div className="popup-shell flex flex-col items-center justify-center p-8 text-center gap-3">
      <p className="text-base font-light">Sign in to use Output</p>
      <p className="text-sm text-[color:var(--color-muted-foreground)]">Open the menu bar icon → Sign in…</p>
      <button
        onClick={() => window.output.closeWindow(props.kind)}
        className="mt-2 rounded-xl px-5 py-2 text-sm font-light border border-[color:var(--color-border)]"
      >
        Close
      </button>
    </div>
  );
}

function useTypewriterPlaceholder(phrases: string[]): string {
  const [pIdx, setPIdx] = useState(0);
  const [cIdx, setCIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const cur = phrases[pIdx];
    let t: ReturnType<typeof setTimeout>;
    if (deleting) {
      if (cIdx > 0) t = setTimeout(() => setCIdx((c) => c - 1), 20);
      else {
        setDeleting(false);
        setPIdx((p) => (p + 1) % phrases.length);
      }
    } else {
      if (cIdx < cur.length) t = setTimeout(() => setCIdx((c) => c + 1), 50);
      else t = setTimeout(() => setDeleting(true), 2500);
    }
    return () => clearTimeout(t);
  }, [cIdx, deleting, pIdx, phrases]);

  return phrases[pIdx].substring(0, cIdx);
}
