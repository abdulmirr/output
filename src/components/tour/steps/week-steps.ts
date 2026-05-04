import type { TourStep } from '@/lib/tour/tour-types';

export const WEEK_STEPS: TourStep[] = [
  {
    targetId: 'week.stats-strip',
    title: 'Your week at a glance',
    body: 'Hours, focus breakdown, and how this week compares to last.',
    advanceOn: 'manual',
    placement: 'bottom',
    route: '/week',
  },
  {
    targetId: 'week.day-cards',
    title: 'Click any day to drill in',
    body: 'Each card jumps to that day’s Output.',
    advanceOn: 'manual',
    placement: 'top',
    route: '/week',
  },
  {
    targetId: 'week.todos',
    title: 'Plan your week',
    body: 'Weekly deliverables sit alongside daily to-dos for broader goals.',
    advanceOn: 'manual',
    cta: 'Continue to Habits →',
    placement: 'right',
    route: '/week',
  },
];
