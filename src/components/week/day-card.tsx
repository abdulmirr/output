'use client';

import { useRouter } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { Star } from '@phosphor-icons/react';
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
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
  const notes = dayStats?.notes ?? null;
  const hasNotes = !!notes && notes.trim().length > 0;

  const goToDay = () => {
    if (isFuture) return;
    router.push(`/output?date=${dateStr}`);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isFuture) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      goToDay();
    }
  };

  return (
    <div
      role="button"
      tabIndex={isFuture ? -1 : 0}
      aria-disabled={isFuture}
      onClick={goToDay}
      onKeyDown={onKeyDown}
      className={`group relative flex flex-col items-stretch gap-2 px-2 py-2.5 rounded-lg text-left transition-colors outline-hidden focus-visible:ring-1 focus-visible:ring-foreground/30 ${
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

      <div className="min-h-[14px] flex items-center justify-between gap-1">
        {rating !== null ? (
          <span className="inline-flex items-center gap-0.5 text-[11px] font-mono tabular-nums text-foreground/60 leading-none">
            <Star
              weight="fill"
              className="h-2.5 w-2.5 shrink-0 text-foreground/55"
              aria-hidden
            />
            {rating}
          </span>
        ) : (
          <span className="text-[10px] font-mono text-foreground/15 leading-none">·</span>
        )}

        {hasNotes && !isFuture && (
          <TooltipPrimitive.Root>
            <TooltipPrimitive.Trigger
              render={
                <span
                  role="img"
                  aria-label="Notes"
                  className="inline-flex items-center justify-center leading-none text-foreground/35 group-hover:text-foreground/70 hover:!text-foreground transition-colors cursor-default"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                />
              }
            >
              <MessageCircle className="h-[11px] w-[11px]" strokeWidth={1.5} aria-hidden />
            </TooltipPrimitive.Trigger>
            <TooltipPrimitive.Portal>
              <TooltipPrimitive.Positioner
                side="right"
                sideOffset={8}
                positionMethod="fixed"
                sticky
                className="isolate z-50"
              >
                <TooltipPrimitive.Popup
                  className="z-50 max-h-[240px] max-w-[280px] origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-lg border border-foreground/10 bg-popover px-3 py-2 text-left text-xs font-light leading-relaxed text-popover-foreground shadow-md whitespace-pre-wrap break-words data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
                >
                  {notes}
                </TooltipPrimitive.Popup>
              </TooltipPrimitive.Positioner>
            </TooltipPrimitive.Portal>
          </TooltipPrimitive.Root>
        )}
      </div>
    </div>
  );
}
