'use client';

import { useEffect, useRef, useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { updateDailyThoughts } from '@/app/(app)/output/actions';

interface DailyNotesProps {
  initialNotes: string;
  date: string;
}

/**
 * Sidebar Notes section. A simple text box that debounce-saves to
 * `daily_logs.daily_thoughts` (via the existing `updateDailyThoughts`
 * server action), so notes are scoped to a specific date and reload
 * when navigating between days.
 *
 * The parent page-client keys the whole tree by `date`, so this
 * component remounts on day-change — no need to sync state on
 * `initialNotes` changes.
 */
export function DailyNotes({ initialNotes, date }: DailyNotesProps) {
  const [notes, setNotes] = useState(initialNotes);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = (value: string) => {
    setNotes(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      updateDailyThoughts(date, value);
    }, 500);
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-normal uppercase tracking-wider text-foreground/70">
        Notes
      </h3>
      <Textarea
        value={notes}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="jot down your thoughts..."
        className="min-h-[140px] resize-none text-sm font-light leading-relaxed border-0 shadow-none focus-visible:ring-0 px-0 bg-transparent dark:bg-transparent placeholder:text-foreground/30"
      />
    </div>
  );
}
