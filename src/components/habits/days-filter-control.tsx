'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check } from 'lucide-react';
import { useState } from 'react';

interface Props {
  days: number;
  onChange: (days: number) => void;
}

const PRESETS = [7, 14, 30];

export function DaysFilterControl({ days, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const handlePreset = (n: number) => {
    onChange(n);
    setOpen(false);
  };

  const handleCustom = () => {
    const n = Math.round(Number(customInput));
    if (Number.isFinite(n) && n >= 1 && n <= 730) {
      onChange(n);
      setCustomInput('');
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button className="rounded-md px-2 py-1.5 text-xs text-foreground/70 hover:text-foreground hover:bg-foreground/[0.04] transition-colors">
            Last {days} days
          </button>
        }
      />
      <PopoverContent className="w-44 p-1" align="start">
        {PRESETS.map((n) => {
          const active = n === days;
          return (
            <button
              key={n}
              type="button"
              onClick={() => handlePreset(n)}
              className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs transition-colors ${
                active
                  ? 'bg-foreground/[0.06] text-foreground'
                  : 'hover:bg-foreground/[0.04] text-foreground/80'
              }`}
            >
              <span>Last {n} days</span>
              {active && <Check className="h-3 w-3" />}
            </button>
          );
        })}
        <div className="h-px bg-border/50 my-1" />
        <div className="px-2 pt-1 pb-1">
          <input
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCustom();
              }
            }}
            inputMode="numeric"
            placeholder="Custom (1–730)"
            className="w-full text-xs bg-transparent outline-none border-b border-border/40 focus:border-border pb-1 placeholder:text-muted-foreground/50"
            autoComplete="off"
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
