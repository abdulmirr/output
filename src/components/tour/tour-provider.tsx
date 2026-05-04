'use client';

import { useEffect } from 'react';
import { useTourStore } from '@/stores/tour-store';
import { TourOverlay } from './tour-overlay';
import { useTourProgressSync } from './use-tour';
import { bumpTourVersion } from '@/app/onboarding/actions';
import { CURRENT_TOUR_VERSION } from '@/lib/tour/tour-types';
import type { TourProgress } from '@/lib/types';

interface TourProviderProps {
  initial: TourProgress;
  tourVersion: number;
  onboardingCompleted: boolean;
}

/**
 * Hydrates the tour store from server-fetched profile data and renders the overlay.
 * Mount once in the app layout.
 *
 * Auto-replay: if the user has finished onboarding but their tour_version is
 * behind CURRENT_TOUR_VERSION, restart the tour at the first stage and bump
 * the stored version so it doesn't fire again.
 */
export function TourProvider({ initial, tourVersion, onboardingCompleted }: TourProviderProps) {
  const setProgress = useTourStore((s) => s.setProgress);
  const hydrated = useTourStore((s) => s.hydrated);

  useEffect(() => {
    if (useTourStore.getState().hydrated) return;

    const shouldReplay = onboardingCompleted && tourVersion < CURRENT_TOUR_VERSION;
    if (shouldReplay) {
      setProgress({ stage: 'output', step: 0, skipped: false });
      bumpTourVersion();
    } else {
      setProgress(initial);
    }
  }, [initial, tourVersion, onboardingCompleted, setProgress]);

  useTourProgressSync();

  const stage = useTourStore((s) => s.stage);
  const skipped = useTourStore((s) => s.skipped);
  const sessionDismissed = useTourStore((s) => s.sessionDismissed);

  if (!hydrated) return null;
  if (stage === 'done' || skipped || sessionDismissed) return null;

  return <TourOverlay />;
}
