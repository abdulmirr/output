'use client';

import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { useState } from 'react';
import { FOCUS_LABELS, FOCUS_TEXT_COLORS } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface FocusRatingProps {
  onSubmit: (focusScore: number, thoughts: string | null) => void;
  submitting?: boolean;
}

export function FocusRating({ onSubmit, submitting }: FocusRatingProps) {
  const [score, setScore] = useState(3);

  return (
    <div className="space-y-2 mt-2">
      <div className="space-y-2">
        <h2 className="text-xl font-light">How focused were you?</h2>
        <p className="text-sm text-muted-foreground">Rate this work block from 1 to 5.</p>
      </div>

      <div className="space-y-6 py-6">
        <div className="flex items-baseline justify-between">
          <span className="text-5xl font-light tabular-nums">{score}</span>
          <span className={cn('text-sm font-light transition-colors', FOCUS_TEXT_COLORS[score])}>
            {FOCUS_LABELS[score]}
          </span>
        </div>
        <Slider
          value={[score]}
          onValueChange={(v) => setScore(Array.isArray(v) ? v[0] : v)}
          min={1}
          max={5}
          step={1}
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>1</span>
          <span>5</span>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button
          onClick={() => onSubmit(score, null)}
          disabled={submitting}
          className="font-light rounded-xl px-6"
        >
          {submitting ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </div>
  );
}
