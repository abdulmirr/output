import type { TourStep } from '@/lib/tour/tour-types';

export const TASKS_STEPS: TourStep[] = [
  {
    targetId: 'tasks.tab-bar',
    title: 'Folders group your work',
    body: 'Inbox is your default catch-all. You can drag tasks between folders or create new ones.',
    advanceOn: 'manual',
    placement: 'bottom',
    route: '/tasks',
  },
  {
    targetId: 'tasks.add-button',
    title: 'Add a task',
    body: 'Try it now — we’ll wait.',
    kbd: ['⌘', '⇧', 'N'],
    advanceOn: 'click-target',
    placement: 'left',
    route: '/tasks',
  },
  {
    targetId: 'tasks.detail-fields',
    title: 'Title is all you need',
    body: 'Notes, a duration estimate, and a due date help you plan — but they’re optional.',
    advanceOn: 'action',
    placement: 'right',
    route: '/tasks',
  },
  {
    targetId: 'tasks.first-row',
    title: 'Edit, reorder, complete',
    body: 'Click the title to edit. Drag to reorder. Check the box when you’re done.',
    advanceOn: 'action',
    placement: 'right',
    route: '/tasks',
  },
  {
    targetId: 'tasks.finale',
    title: 'You’re all set.',
    body: 'Today is your home; Week shows the shape of your work; Habits keep you honest; Tasks is your inbox. Come back tomorrow and do it again.',
    advanceOn: 'manual',
    cta: 'Done',
    placement: 'auto',
    route: '/tasks',
    isFinale: true,
  },
];
