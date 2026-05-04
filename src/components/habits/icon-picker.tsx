'use client';

import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { HABIT_ICONS, HabitIcon } from '@/lib/habits/icons';
import { Search } from 'lucide-react';

interface IconPickerProps {
  value: string;
  onChange: (name: string) => void;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? HABIT_ICONS.filter((n) => n.toLowerCase().includes(query.trim().toLowerCase()))
    : HABIT_ICONS;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-border hover:bg-foreground/[0.04] transition-colors"
            title="Pick icon"
          >
            <HabitIcon name={value} strokeWidth={1.5} className="h-5 w-5" />
          </button>
        }
      />
      <PopoverContent className="w-72 p-2" align="start">
        <div className="flex items-center gap-2 border-b border-border/50 pb-2 mb-2 px-1">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search icons…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
            autoFocus
          />
        </div>
        <div className="grid grid-cols-7 gap-1 max-h-[240px] overflow-y-auto">
          {filtered.map((name) => {
            const isSelected = name === value;
            return (
              <button
                key={name}
                type="button"
                onClick={() => {
                  onChange(name);
                  setOpen(false);
                }}
                className={`flex h-8 w-8 items-center justify-center rounded transition-colors ${
                  isSelected
                    ? 'bg-foreground/[0.08] text-foreground'
                    : 'text-foreground/60 hover:bg-foreground/[0.04] hover:text-foreground'
                }`}
                title={name}
              >
                <HabitIcon name={name} strokeWidth={1.5} className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
