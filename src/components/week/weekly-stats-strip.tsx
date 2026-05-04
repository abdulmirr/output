'use client';

import { useMemo } from 'react';
import { TrendingUp, TrendingDown, Calendar } from 'lucide-react';
import type { DayStats, WeekDeltas } from '@/lib/stats';
import { formatDuration } from '@/lib/utils';
import { FOCUS_LABELS, FOCUS_BG_COLORS } from '@/lib/constants';
import { useTourTarget } from '@/components/tour/use-tour';

interface WeeklyStatsStripProps {
  weekDateStrings: string[];
  days: Record<string, DayStats>;
  deltas: WeekDeltas;
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const FOCUS_DOT_COLORS: Record<number, string> = {
  1: 'bg-red-500',
  2: 'bg-orange-400',
  3: 'bg-yellow-400',
  4: 'bg-[#8DC63F]',
  5: 'bg-[#1DB954]',
};

export function WeeklyStatsStrip({ weekDateStrings, days, deltas }: WeeklyStatsStripProps) {
  const tourRef = useTourTarget('week.stats-strip');

  const summary = useMemo(() => {
    let totalSeconds = 0;
    let bestDayIndex = -1;
    let bestSeconds = 0;
    const byFocus: Record<number, number> = {};
    for (let i = 0; i < weekDateStrings.length; i++) {
      const day = days[weekDateStrings[i]];
      if (!day) continue;
      totalSeconds += day.totalSeconds;
      if (day.totalSeconds > bestSeconds) {
        bestSeconds = day.totalSeconds;
        bestDayIndex = i;
      }
      for (const [scoreStr, secs] of Object.entries(day.byFocus)) {
        const score = Number(scoreStr);
        byFocus[score] = (byFocus[score] ?? 0) + secs;
      }
    }
    return { totalSeconds, bestDayIndex, bestSeconds, byFocus };
  }, [weekDateStrings, days]);

  const focusSegments = useMemo(() => {
    if (summary.totalSeconds === 0) return [];
    return [1, 2, 3, 4, 5]
      .filter((score) => summary.byFocus[score] && summary.byFocus[score] > 0)
      .map((score) => ({
        score,
        seconds: summary.byFocus[score],
        pct: (summary.byFocus[score] / summary.totalSeconds) * 100,
      }));
  }, [summary]);

  const hoursDelta = deltas.avgHoursDelta;
  const showDelta = deltas.hasPrevWeekData && hoursDelta !== null && Math.abs(hoursDelta) >= 0.05;

  return (
    <div ref={tourRef} className="space-y-5">
      {/* Top row: total + meta */}
      <div className="flex items-baseline justify-between gap-4 flex-wrap">
        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-light tracking-tight tabular-nums leading-none">
            {summary.totalSeconds > 0 ? formatDuration(summary.totalSeconds) : '0h'}
          </span>
          <span className="text-xs font-mono uppercase tracking-wider text-foreground/40">
            this week
          </span>
        </div>

        <div className="flex items-center gap-4 text-[11px] font-mono uppercase tracking-wider text-foreground/40">
          {showDelta && (
            <span
              className={`inline-flex items-center gap-1 ${
                hoursDelta! > 0 ? 'text-foreground/70' : 'text-foreground/40'
              }`}
              title="vs last week (avg hours/day)"
            >
              {hoursDelta! > 0 ? (
                <TrendingUp className="h-3 w-3" strokeWidth={1.5} />
              ) : (
                <TrendingDown className="h-3 w-3" strokeWidth={1.5} />
              )}
              <span className="tabular-nums">
                {hoursDelta! > 0 ? '+' : ''}
                {hoursDelta!.toFixed(1)}h/day
              </span>
            </span>
          )}
          {summary.bestDayIndex >= 0 && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" strokeWidth={1.5} />
              <span>
                Best: <span className="text-foreground/70">{DAY_NAMES[summary.bestDayIndex]}</span>
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Focus breakdown bar + legend */}
      {summary.totalSeconds > 0 && (
        <div className="space-y-3">
          <div className="flex h-2 w-full rounded-full overflow-hidden gap-0.5">
            {focusSegments.map((seg) => (
              <div
                key={seg.score}
                className={`${FOCUS_BG_COLORS[seg.score]} first:rounded-l-full last:rounded-r-full transition-all duration-300`}
                style={{ width: `${Math.max(seg.pct, 1.5)}%` }}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {focusSegments.map((seg) => (
              <div key={seg.score} className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${FOCUS_DOT_COLORS[seg.score]}`} />
                <span className="text-[11px] text-foreground/50">
                  {FOCUS_LABELS[seg.score]}{' '}
                  <span className="font-mono tabular-nums text-foreground/80">
                    {formatDuration(seg.seconds)}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
