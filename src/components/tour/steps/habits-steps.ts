import type { TourStep } from '@/lib/tour/tour-types';

export const HABITS_STEPS: TourStep[] = [
  {
    targetId: 'habits.add-button',
    title: 'Add a habit',
    body: 'Three flavours: checkbox, number, or time. Templates make it quick — try one now.',
    advanceOn: 'click-target',
    awaitDialogClose: true,
    placement: 'left',
    route: '/habits',
  },
  {
    targetId: 'habits.first-row',
    title: 'Tap any cell to log',
    body: 'A 🔥 streak appears once you’ve logged two days in a row.',
    advanceOn: 'manual',
    placement: 'top',
    route: '/habits',
  },
  {
    targetId: 'habits.days-filter',
    title: 'Zoom in or out',
    body: 'See the last 7 days, or stretch back as far as 2 years.',
    advanceOn: 'manual',
    cta: 'Continue to Tasks →',
    placement: 'bottom',
    route: '/habits',
  },
];
