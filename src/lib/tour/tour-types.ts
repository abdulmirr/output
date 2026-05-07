import type { TourStage } from '@/lib/types';

/**
 * Bump when the tour content changes meaningfully so existing users see it once.
 * Compared against `profiles.tour_version`; when the user's stored version is
 * lower, the tour-provider auto-restarts the tour and writes the new value.
 */
export const CURRENT_TOUR_VERSION = 2;

export type AdvanceTrigger = 'click-target' | 'action' | 'manual';

export type CardPlacement = 'top' | 'bottom' | 'left' | 'right' | 'auto';

export interface TourStep {
  /** target id registered via useTourTarget */
  targetId: string;
  title: string;
  body: string;
  kbd?: string[];
  advanceOn: AdvanceTrigger;
  placement?: CardPlacement;
  /** route this step is shown on — used for cross-page resume banner */
  route: string;
  /** custom label for the card primary button when advanceOn is 'manual' */
  cta?: string;
  /** optional radius override for spotlight hole */
  padding?: number;
  /** mark the final step (no next arrow, different CTA) */
  isFinale?: boolean;
  /**
   * Only applies to `advanceOn: 'click-target'`. When true, clicking the target
   * does not advance immediately — instead the tour hides itself and waits for
   * any modal/overlay the click spawned to close before advancing. Use for
   * steps whose target opens a centered modal (e.g. the work-block overlay)
   * where the *next* step's target lives outside the modal and would otherwise
   * be hidden behind it.
   */
  awaitDialogClose?: boolean;
}

export interface TourStageDef {
  stage: TourStage;
  steps: TourStep[];
}

export interface ResolvedStep extends TourStep {
  stage: TourStage;
  index: number;
  total: number;
}
