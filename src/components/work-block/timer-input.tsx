'use client';

import { Input } from '@/components/ui/input';
import { formatDuration } from '@/lib/utils';

interface TimerInputProps {
  value: string;
  onValueChange: (text: string) => void;
  seconds: number | null;
}

export function TimerInput({ value, onValueChange, seconds }: TimerInputProps) {
  return (
    <div className="space-y-1">
      <Input
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        placeholder="ex 1h 20m, 45m"
        className="border-0 border-b border-border/40 rounded-none shadow-none focus-visible:ring-0 focus-visible:border-foreground/30 px-0 pb-2 text-base font-light bg-transparent dark:bg-transparent placeholder:text-muted-foreground/50 transition-colors h-auto"
        autoComplete="off"
      />
      {seconds !== null && (
        <p className="text-xs text-muted-foreground">
          Duration: {formatDuration(seconds)}
        </p>
      )}
    </div>
  );
}
