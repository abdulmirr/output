'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { HABIT_PRESETS } from '@/lib/habits/presets';
import { HabitIcon } from '@/lib/habits/icons';
import { saveStarterHabits } from '@/app/onboarding/actions';

interface StarterHabitStepProps {
  onNext: () => void;
  onBack: () => void;
}

const SUGGESTED = [
  'Gym',
  'Wake up',
  'Cold shower',
  'Meditation',
  'Reading',
  'Journal',
  'Sunlight',
  'No phone in bed',
];

export function StarterHabitStep({ onNext, onBack }: StarterHabitStepProps) {
  const presets = HABIT_PRESETS.filter((p) => SUGGESTED.includes(p.name));
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();

  const toggle = (name: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const finish = (skip: boolean) => {
    const names = skip ? [] : Array.from(picked);
    startTransition(async () => {
      if (names.length > 0) {
        await saveStarterHabits(names);
      }
      onNext();
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-2xl font-semibold tracking-tight">Pick a few habits to track</h2>
        <p className="text-sm text-muted-foreground">
          A small daily ritual you want to stay honest about. You can add more anytime.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {presets.map((preset) => {
          const isPicked = picked.has(preset.name);
          return (
            <button
              key={preset.name}
              type="button"
              onClick={() => toggle(preset.name)}
              className={cn(
                'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all',
                isPicked
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-border bg-card hover:border-foreground/30 hover:bg-foreground/[0.02]'
              )}
            >
              <HabitIcon
                name={preset.icon}
                strokeWidth={1.5}
                className={cn(
                  'h-[18px] w-[18px] shrink-0',
                  isPicked ? 'text-background' : 'text-foreground/60'
                )}
              />
              <span className="text-sm font-light truncate">{preset.name}</span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground text-center">
        {picked.size === 0
          ? 'Pick any that resonate, or skip — you can add habits anytime.'
          : `${picked.size} selected.`}
      </p>

      <div className="flex items-center gap-4 pt-2">
        <Button
          onClick={() => finish(false)}
          disabled={isPending || picked.size === 0}
          className="min-w-[120px]"
        >
          {isPending ? 'Saving…' : 'Continue'}
        </Button>
        <button
          onClick={() => finish(true)}
          disabled={isPending}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Skip
        </button>
        <button
          onClick={onBack}
          disabled={isPending}
          className="ml-auto text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Back
        </button>
      </div>
    </div>
  );
}
