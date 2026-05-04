'use client';

import { useRouter } from 'next/navigation';
import type { DayStats } from '@/lib/stats';
import { FOCUS_BG_COLORS } from '@/lib/constants';
import { formatDuration } from '@/lib/utils';

interface DayCardProps {
  date: Date;
  dateStr: string;
  dayLabel: string; // "MON"
  dayStats: DayStats | undefined;
  isToday: boolean;
  isFuture: boolean;
}

export function DayCard({ date, dateStr, dayLabel, dayStats, isToday, isFuture }: DayCardProps) {
  const router = useRouter();
  const hasData = dayStats && dayStats.totalSeconds > 0;

  const segments = hasData
    ? [1, 2, 3, 4, 5]
        .filter((score) => dayStats!.byFocus[score] && dayStats!.byFocus[score] > 0)
        .map((score) => ({
          score,
          pct: (dayStats!.byFocus[score] / dayStats!.totalSeconds) * 100,
        }))
    : [];

  const rating = dayStats?.dailyRating ?? null;

  const onClick = () => {
    if (isFuture) return;
    router.push(`/output?date=${dateStr}`);
  };

  return (
    <button
      onClick={onClick}
      disabled={isFuture}
      className={`group relative flex flex-col items-stretch gap-2 px-2 py-2.5 rounded-lg text-left transition-colors ${
        isFuture
          ? 'opacity-40 cursor-default'
          : 'hover:bg-foreground/[0.04] cursor-pointer'
      } ${isToday ? 'ring-1 ring-foreground/15 bg-foreground/[0.02]' : ''}`}
    >
      <div className="flex items-baseline justify-between">
        <span
          className={`text-[10px] font-mono uppercase tracking-wider ${
            isToday ? 'text-foreground' : 'text-foreground/40'
          }`}
        >
          {dayLabel}
        </span>
        <span
          className={`text-xs font-mono tabular-nums ${
            isToday ? 'text-foreground/70' : 'text-foreground/30'
          }`}
        >
          {date.getDate()}
        </span>
      </div>

      <div className="min-h-[24px] flex items-baseline">
        <span
          className={`text-sm font-light tracking-tight tabular-nums leading-none whitespace-nowrap ${
            hasData ? 'text-foreground' : 'text-foreground/25'
          }`}
        >
          {hasData ? formatDuration(dayStats!.totalSeconds) : '—'}
        </span>
      </div>

      <div className="h-1 rounded-full bg-foreground/[0.05] overflow-hidden flex">
        {segments.map((seg) => (
          <div
            key={seg.score}
            className={`${FOCUS_BG_COLORS[seg.score]} h-full`}
            style={{ width: `${seg.pct}%` }}
          />
        ))}
      </div>

      <div className="min-h-[14px] flex items-center">
        {rating !== null ? (
          <span className="text-[10px] font-mono tabular-nums text-foreground/50">
            ★ {rating}
          </span>
        ) : (
          <span className="text-[10px] font-mono text-foreground/15">·</span>
        )}
      </div>
    </button>
  );
}
