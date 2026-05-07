import type { TourStep } from '@/lib/tour/tour-types';

export const OUTPUT_STEPS: TourStep[] = [
  {
    targetId: 'nav.tabs',
    title: 'This is your home base',
    body: 'Today, Week, Habits, Tasks — your four views. We’ll walk through each one.',
    advanceOn: 'manual',
    placement: 'bottom',
    route: '/output',
  },
  {
    targetId: 'output.start-block-cta',
    title: 'Start a work block',
    body: 'A timed, intentional focus session. Name it, hit go, and rate your focus when you’re done — we’ll wait.',
    kbd: ['⌘', '⇧', 'O'],
    advanceOn: 'click-target',
    awaitDialogClose: true,
    placement: 'bottom',
    route: '/output',
  },
  {
    targetId: 'output.manual-add-button',
    title: 'Logged it after the fact?',
    body: 'Hit + Add to slide out a quick form. Drop a title, type a time range like “9am → 11am” (or tap a quick-duration chip), set the focus, save.',
    advanceOn: 'manual',
    placement: 'bottom',
    route: '/output',
  },
  {
    targetId: 'output.today-sidebar',
    title: 'Your day at a glance',
    body: 'Daily to-dos, today’s habits, and a notes scratchpad live in this collapsible sidebar.',
    advanceOn: 'manual',
    placement: 'right',
    route: '/output',
  },
  {
    targetId: 'output.log-off',
    title: 'End your day',
    body: 'Wrap up with a focus rating, a short reflection, and three things for tomorrow.',
    advanceOn: 'manual',
    cta: 'Continue to Week →',
    placement: 'top',
    route: '/output',
  },
];
