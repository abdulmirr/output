import type { TourStage } from '@/lib/types';
import type { TourStep } from '@/lib/tour/tour-types';
import { OUTPUT_STEPS } from './output-steps';
import { WEEK_STEPS } from './week-steps';
import { HABITS_STEPS } from './habits-steps';
import { TASKS_STEPS } from './tasks-steps';

export { OUTPUT_STEPS, WEEK_STEPS, HABITS_STEPS, TASKS_STEPS };

export const STAGES_BY_NAME: Record<Exclude<TourStage, 'done'>, TourStep[]> = {
  output: OUTPUT_STEPS,
  week: WEEK_STEPS,
  habits: HABITS_STEPS,
  tasks: TASKS_STEPS,
};

export const STAGE_ORDER: Array<Exclude<TourStage, 'done'>> = [
  'output',
  'week',
  'habits',
  'tasks',
];

export function getStageSteps(stage: TourStage): TourStep[] | null {
  if (stage === 'done') return null;
  return STAGES_BY_NAME[stage] ?? null;
}

export function nextStageOf(stage: TourStage): Exclude<TourStage, 'done'> | null {
  if (stage === 'done') return null;
  const i = STAGE_ORDER.indexOf(stage);
  if (i === -1) return null;
  return STAGE_ORDER[i + 1] ?? null;
}

export function prevStageOf(stage: TourStage): Exclude<TourStage, 'done'> | null {
  if (stage === 'done') return null;
  const i = STAGE_ORDER.indexOf(stage);
  if (i <= 0) return null;
  return STAGE_ORDER[i - 1];
}
