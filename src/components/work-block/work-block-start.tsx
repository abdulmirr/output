'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TimerInput } from './timer-input';
import { useState, useEffect } from 'react';
import { WorkBlockType } from '@/lib/types';
import { cn, parseDurationInput } from '@/lib/utils';
import { Timer, Clock, X } from 'lucide-react';

interface WorkBlockStartProps {
  onStart: (title: string, type: WorkBlockType, plannedDuration: number | null) => void;
  onCancel?: () => void;
}

const PHRASES = [
  "Study for CS 225",
  "Draft out Position essay outline",
  "Brainstorm content ideas",
  "Create and schedule 3 carousels for the week",
  "Deep work building product"
];

const DURATION_PRESETS = [
  { label: '15m', seconds: 15 * 60 },
  { label: '25m', seconds: 25 * 60 },
  { label: '45m', seconds: 45 * 60 },
  { label: '1h', seconds: 60 * 60 },
  { label: '90m', seconds: 90 * 60 },
];

export function WorkBlockStart({ onStart, onCancel }: WorkBlockStartProps) {
  const [title, setTitle] = useState('');
  const [blockType, setBlockType] = useState<WorkBlockType>('stopwatch');
  const [durationText, setDurationText] = useState('');
  const duration = parseDurationInput(durationText);

  const canSubmit = title.trim().length > 0 && (blockType === 'stopwatch' || !!duration);

  const handleSubmit = () => {
    if (!canSubmit) return;
    onStart(title.trim(), blockType, blockType === 'timer' ? duration : null);
  };

  // Typewriter placeholder
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    const currentPhrase = PHRASES[phraseIndex];

    if (isDeleting) {
      if (charIndex > 0) {
        timer = setTimeout(() => setCharIndex((c) => c - 1), 20);
      } else {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- typewriter state machine
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % PHRASES.length);
      }
    } else {
      if (charIndex < currentPhrase.length) {
        timer = setTimeout(() => setCharIndex((c) => c + 1), 50);
      } else {
        timer = setTimeout(() => setIsDeleting(true), 2500);
      }
    }

    return () => clearTimeout(timer);
  }, [charIndex, isDeleting, phraseIndex]);

  const placeholderText = `ex ${PHRASES[phraseIndex].substring(0, charIndex)}`;

  return (
    <div className="space-y-7">
      {onCancel && (
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div className="space-y-1.5">
        <h2 className="text-lg font-normal tracking-tight">New work block</h2>
        <p className="text-sm text-muted-foreground">What are you working on?</p>
      </div>

      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSubmit();
          if (e.key === 'Escape' && onCancel) onCancel();
        }}
        placeholder={placeholderText}
        className="border-0 border-b border-border/40 rounded-none shadow-none focus-visible:ring-0 focus-visible:border-foreground/30 px-0 pb-2 text-base font-light bg-transparent dark:bg-transparent placeholder:text-muted-foreground/50 transition-colors h-auto"
        autoComplete="off"
        autoFocus
      />

      <div className="space-y-2.5">
        <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Mode</p>
        <div className="relative grid grid-cols-2 rounded-xl bg-muted/40 p-1 border border-border/40">
          <div
            aria-hidden
            className={cn(
              'absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-background border border-border/60 shadow-sm transition-transform duration-200 ease-out',
              blockType === 'timer' && 'translate-x-full'
            )}
          />
          <button
            type="button"
            onClick={() => setBlockType('stopwatch')}
            className={cn(
              'relative z-10 flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-light transition-colors',
              blockType === 'stopwatch'
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            Stopwatch
          </button>
          <button
            type="button"
            onClick={() => setBlockType('timer')}
            className={cn(
              'relative z-10 flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-light transition-colors',
              blockType === 'timer'
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Timer className="h-3.5 w-3.5" />
            Timer
          </button>
        </div>
      </div>

      {blockType === 'timer' && (
        <div className="space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
          <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Duration</p>
          <div className="flex flex-wrap gap-1.5">
            {DURATION_PRESETS.map((preset) => {
              const active = duration === preset.seconds;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setDurationText(preset.label)}
                  className={cn(
                    'rounded-lg px-3 py-1 text-xs font-light transition-colors border',
                    active
                      ? 'border-foreground/40 bg-foreground/[0.06] text-foreground'
                      : 'border-border/40 text-muted-foreground hover:text-foreground hover:border-foreground/20'
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <TimerInput
            value={durationText}
            onValueChange={setDurationText}
            seconds={duration}
          />
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-border/30">
        <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">Esc</kbd>
          <span>cancel</span>
        </p>
        <Button
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="font-light rounded-xl px-5"
        >
          Start
        </Button>
      </div>
    </div>
  );
}
