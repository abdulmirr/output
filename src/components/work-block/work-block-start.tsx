'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TimerInput } from './timer-input';
import { useState, useEffect } from 'react';
import { WorkBlockType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Timer, Clock } from 'lucide-react';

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

export function WorkBlockStart({ onStart, onCancel }: WorkBlockStartProps) {
  const [title, setTitle] = useState('');
  const [blockType, setBlockType] = useState<WorkBlockType>('stopwatch');
  const [duration, setDuration] = useState<number | null>(null);

  const handleSubmit = () => {
    if (!title.trim()) return;
    if (blockType === 'timer' && !duration) return;
    onStart(title.trim(), blockType, blockType === 'timer' ? duration : null);
  };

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
    <div className="space-y-6 mt-2">
      <div className="space-y-2">
        <h2 className="text-xl font-light">Start work block</h2>
        <p className="text-sm text-muted-foreground">What are you working on?</p>
      </div>

      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSubmit();
        }}
        placeholder={placeholderText}
        className="border-0 border-b border-border/40 rounded-none shadow-none focus-visible:ring-0 focus-visible:border-foreground/30 px-0 pb-2 text-base font-light bg-transparent dark:bg-transparent placeholder:text-muted-foreground/50 transition-colors h-auto"
        autoComplete="off"
        autoFocus
      />

      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Mode</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setBlockType('stopwatch')}
            className={cn(
              'flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-light transition-colors border',
              blockType === 'stopwatch'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-muted-foreground border-border/60 hover:border-foreground/30 hover:text-foreground'
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            Stopwatch
          </button>
          <button
            onClick={() => setBlockType('timer')}
            className={cn(
              'flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-light transition-colors border',
              blockType === 'timer'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-muted-foreground border-border/60 hover:border-foreground/30 hover:text-foreground'
            )}
          >
            <Timer className="h-3.5 w-3.5" />
            Timer
          </button>
        </div>
      </div>

      {blockType === 'timer' && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Duration</p>
          <TimerInput onDurationChange={setDuration} />
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button variant="outline" onClick={onCancel} className="font-light rounded-xl px-6">
            Cancel
          </Button>
        )}
        <Button
          onClick={handleSubmit}
          disabled={!title.trim() || (blockType === 'timer' && !duration)}
          className="font-light rounded-xl px-6"
        >
          Start
        </Button>
      </div>
    </div>
  );
}
