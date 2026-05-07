'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { InsightsDrawer } from './insights-drawer';
import type { StatsData } from '@/lib/stats';

interface WeekHeaderProps {
  weekStart: Date;
  isCurrentWeek: boolean;
  weeksFromCurrent: number; // negative = past, 0 = current, positive = future
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  insightsData: StatsData;
}

function formatWeekLabel(monday: Date): string {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const mStart = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const mEnd = sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${mStart} – ${mEnd}`;
}

function formatRelativeWeek(weeksFromCurrent: number): string {
  if (weeksFromCurrent === 0) return 'This week';
  if (weeksFromCurrent === -1) return 'Last week';
  if (weeksFromCurrent === 1) return 'Next week';
  if (weeksFromCurrent < 0) return `${Math.abs(weeksFromCurrent)} weeks ago`;
  return `In ${weeksFromCurrent} weeks`;
}

export function WeekHeader({
  weekStart,
  isCurrentWeek,
  weeksFromCurrent,
  onPrev,
  onNext,
  onToday,
  insightsData,
}: WeekHeaderProps) {
  return (
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-[23px] md:text-[27.5px] font-[350] tracking-tight">
          {formatWeekLabel(weekStart)}
        </h1>
        <p className="text-xs font-mono uppercase tracking-wider text-foreground/40 mt-1">
          {formatRelativeWeek(weeksFromCurrent)}
        </p>
      </div>
      <div className="flex items-center gap-0.5">
        {!isCurrentWeek && (
          <button
            onClick={onToday}
            className="text-[11px] font-mono uppercase tracking-wider text-foreground/40 hover:text-foreground px-2.5 py-1 rounded-md hover:bg-foreground/[0.04] transition-colors mr-1"
          >
            Today
          </button>
        )}
        <button
          onClick={onPrev}
          className="p-1 rounded-md text-foreground/40 hover:text-foreground hover:bg-foreground/[0.04] transition-colors"
          aria-label="Previous week"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.25} />
        </button>
        <button
          onClick={onNext}
          className="p-1 rounded-md text-foreground/40 hover:text-foreground hover:bg-foreground/[0.04] transition-colors"
          aria-label="Next week"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.25} />
        </button>
        <span className="mx-1 h-4 w-px bg-foreground/10" aria-hidden />
        <InsightsDrawer data={insightsData} />
      </div>
    </div>
  );
}
