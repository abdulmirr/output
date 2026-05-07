'use client';

import type { DayStats } from '@/lib/stats';
import { DayCard } from './day-card';
import { useTourTarget } from '@/components/tour/use-tour';
import { TooltipProvider } from '@/components/ui/tooltip';

interface DayCardRowProps {
  weekDates: Date[];
  weekDateStrings: string[];
  days: Record<string, DayStats>;
  todayStr: string;
}

const SHORT_DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function DayCardRow({ weekDates, weekDateStrings, days, todayStr }: DayCardRowProps) {
  const tourRef = useTourTarget('week.day-cards');

  return (
    <TooltipProvider delay={120}>
      <div ref={tourRef} className="grid grid-cols-2 sm:grid-cols-7 gap-1.5 sm:gap-1">
        {weekDates.map((date, i) => {
          const dateStr = weekDateStrings[i];
          const isToday = dateStr === todayStr;
          const isFuture = dateStr > todayStr;
          return (
            <DayCard
              key={dateStr}
              date={date}
              dateStr={dateStr}
              dayLabel={SHORT_DAY_NAMES[i]}
              dayStats={days[dateStr]}
              isToday={isToday}
              isFuture={isFuture}
            />
          );
        })}
      </div>
    </TooltipProvider>
  );
}
