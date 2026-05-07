import type { TourStep } from '@/lib/tour/tour-types';

// Order matches the page's scroll order so the spotlight & arrow walk
// top → bottom rather than jumping back up: todos → stats → day-cards → habits.
export const WEEK_STEPS: TourStep[] = [
  {
    targetId: 'week.todos',
    title: 'Plan your week',
    body: 'Weekly deliverables sit at the top — broader goals that span more than one day.',
    advanceOn: 'manual',
    placement: 'right',
    route: '/week',
  },
  {
    targetId: 'week.stats-strip',
    title: 'Your week at a glance',
    body: 'Hours so far, focus breakdown, your best day, and how this week compares to last.',
    advanceOn: 'manual',
    placement: 'bottom',
    route: '/week',
  },
  {
    targetId: 'week.day-cards',
    title: 'Click any day to drill in',
    body: 'Each card shows the day’s focus mix. Click to jump back to that day’s Output.',
    advanceOn: 'manual',
    placement: 'top',
    route: '/week',
  },
  {
    targetId: 'week.weekly-habits',
    title: 'Habits, week view',
    body: 'A 7-day strip of every habit so you can see the rhythm without leaving Week.',
    advanceOn: 'manual',
    cta: 'Continue to Habits →',
    placement: 'top',
    route: '/week',
  },
];
