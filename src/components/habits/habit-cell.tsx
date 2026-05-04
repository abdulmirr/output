'use client';

import { Checkbox } from '@/components/ui/checkbox';
import type { Habit, HabitValue } from '@/lib/types';
import { useEffect, useRef, useState, useTransition } from 'react';
import { upsertHabitEntry, deleteHabitEntry } from '@/app/(app)/habits/actions';
import { parseTimeInput, toDisplayLabel } from '@/components/output/time-picker-dropdown';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface HabitCellProps {
  habit: Habit;
  date: string;
  value: HabitValue | null;
  size?: 'sm' | 'md';
}

export function HabitCell({ habit, date, value, size = 'sm' }: HabitCellProps) {
  if (habit.type === 'checkbox') {
    return <CheckboxCell habit={habit} date={date} value={value} size={size} />;
  }
  if (habit.type === 'number') {
    return <NumberCell habit={habit} date={date} value={value} size={size} />;
  }
  return <TimeCell habit={habit} date={date} value={value} size={size} />;
}

function CheckboxCell({ habit, date, value, size = 'sm' }: HabitCellProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useState<boolean | null>(null);

  const checked = optimistic !== null
    ? optimistic
    : (value && 'b' in value ? value.b : false);

  const handleToggle = () => {
    const next = !checked;
    setOptimistic(next);
    startTransition(async () => {
      const result = await upsertHabitEntry(habit.id, date, { b: next });
      if (result?.error) {
        toast.error(result.error);
        setOptimistic(null);
      }
      router.refresh();
    });
  };

  const boxSize = size === 'md' ? 'h-[18px] w-[18px]' : 'h-3.5 w-3.5';

  return (
    <div className="flex items-center justify-center">
      <Checkbox
        checked={checked}
        onCheckedChange={handleToggle}
        className={`${boxSize} rounded-[3px] border-foreground/30 not-data-checked:group-hover/row:border-foreground/55 transition-colors`}
      />
    </div>
  );
}

function NumberCell({ habit, date, value, size = 'sm' }: HabitCellProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState('');
  const [optimisticValue, setOptimisticValue] = useState<number | null | undefined>(undefined);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = optimisticValue !== undefined
    ? optimisticValue
    : (value && 'n' in value ? value.n : null);

  useEffect(() => {
    if (!editing) return;
    setInput(current !== null ? String(current) : '');
    setTimeout(() => inputRef.current?.focus(), 0);
    inputRef.current?.select?.();
  }, [editing, current]);

  useEffect(() => {
    if (!editing) return;
    const handler = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) handleSave();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, input]);

  const handleSave = () => {
    const trimmed = input.trim();
    setEditing(false);
    if (trimmed === '') {
      if (current !== null) {
        setOptimisticValue(null);
        startTransition(async () => {
          const result = await deleteHabitEntry(habit.id, date);
          if (result?.error) {
            toast.error(result.error);
            setOptimisticValue(undefined);
          }
          router.refresh();
        });
      }
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      toast.error('Enter a number');
      return;
    }
    setOptimisticValue(parsed);
    startTransition(async () => {
      const result = await upsertHabitEntry(habit.id, date, { n: parsed });
      if (result?.error) {
        toast.error(result.error);
        setOptimisticValue(undefined);
      }
      router.refresh();
    });
  };

  const unit = habit.config.unit;
  const textSize = size === 'md' ? 'text-sm' : 'text-[11px]';

  if (editing) {
    return (
      <div ref={wrapRef} className="w-full">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              setEditing(false);
              setInput('');
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSave();
            }
          }}
          inputMode="decimal"
          placeholder="0"
          className={`w-full text-center ${textSize} font-light bg-transparent outline-none border-b border-border/60 focus:border-foreground/80 pb-px placeholder:text-muted-foreground/40`}
          autoComplete="off"
        />
      </div>
    );
  }

  if (current !== null) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`${textSize} font-light select-none hover:text-foreground transition-colors cursor-pointer w-full text-center whitespace-nowrap`}
      >
        {current}
        {unit && (
          <span
            className={`${size === 'md' ? 'text-[10px]' : 'text-[9px]'} text-muted-foreground/60 ml-0.5`}
          >
            {unit}
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className={`${textSize} font-light text-foreground/[0.08] group-hover/row:text-foreground/25 hover:!text-foreground/60 transition-colors cursor-pointer select-none w-full h-full py-1`}
      title="Add value"
    >
      ·
    </button>
  );
}

function TimeCell({ habit, date, value, size = 'sm' }: HabitCellProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState('');
  const [optimisticValue, setOptimisticValue] = useState<string | null | undefined>(undefined);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = optimisticValue !== undefined
    ? optimisticValue
    : (value && 't' in value ? value.t : null);

  useEffect(() => {
    if (!editing) return;
    setInput(current ? toDisplayLabel(current) : '');
    setTimeout(() => inputRef.current?.focus(), 0);
    inputRef.current?.select?.();
  }, [editing, current]);

  useEffect(() => {
    if (!editing) return;
    const handler = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) handleSave();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, input]);

  const handleSave = () => {
    const trimmed = input.trim();
    setEditing(false);
    if (trimmed === '') {
      if (current !== null) {
        setOptimisticValue(null);
        startTransition(async () => {
          const result = await deleteHabitEntry(habit.id, date);
          if (result?.error) {
            toast.error(result.error);
            setOptimisticValue(undefined);
          }
          router.refresh();
        });
      }
      return;
    }
    const parsed = parseTimeInput(trimmed);
    if (!parsed) {
      toast.error('Try: 9am, 7:30pm, 22:30');
      return;
    }
    setOptimisticValue(parsed);
    startTransition(async () => {
      const result = await upsertHabitEntry(habit.id, date, { t: parsed });
      if (result?.error) {
        toast.error(result.error);
        setOptimisticValue(undefined);
      }
      router.refresh();
    });
  };

  const textSize = size === 'md' ? 'text-sm' : 'text-[11px]';

  if (editing) {
    return (
      <div ref={wrapRef} className="w-full">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              setEditing(false);
              setInput('');
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSave();
            }
          }}
          placeholder="9am"
          className={`w-full text-center ${textSize} font-light bg-transparent outline-none border-b border-border/60 focus:border-foreground/80 pb-px placeholder:text-muted-foreground/40`}
          autoComplete="off"
        />
      </div>
    );
  }

  if (current !== null) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`${textSize} font-light select-none hover:text-foreground transition-colors cursor-pointer w-full text-center whitespace-nowrap`}
      >
        {toDisplayLabel(current)}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className={`${textSize} font-light text-foreground/[0.08] group-hover/row:text-foreground/25 hover:!text-foreground/60 transition-colors cursor-pointer select-none w-full h-full py-1`}
      title="Add time"
    >
      ·
    </button>
  );
}
