import { useMemo } from 'react';

export interface CinematicModeSelection {
  readonly isCinematic266: boolean;
  readonly initialSeekSec: number | null;
  readonly startPaused: boolean;
}

const DEFAULT_SELECTION: CinematicModeSelection = {
  isCinematic266: false,
  initialSeekSec: null,
  startPaused: false,
};

/**
 * Pure URL selector for ART-14R Hero candidate evaluation (`/?cinematic=266`).
 * Default `/` keeps the existing production runtime untouched for fallback and A/B review.
 */
export function resolveCinematicModeFromSearch(search: string): CinematicModeSelection {
  if (!search) return DEFAULT_SELECTION;
  const params = new URLSearchParams(search);
  const cinematicParam = params.get('cinematic');
  if (cinematicParam !== '266') return DEFAULT_SELECTION;

  let initialSeekSec: number | null = null;
  const rawTime = params.get('t');
  if (rawTime !== null && rawTime.trim() !== '') {
    const parsed = Number(rawTime);
    if (Number.isFinite(parsed)) {
      initialSeekSec = Math.max(0, Math.min(24, parsed));
    }
  }

  const startPaused = params.get('paused') === '1' || initialSeekSec !== null;
  return {
    isCinematic266: true,
    initialSeekSec,
    startPaused,
  };
}

export function useCinematicMode(): CinematicModeSelection {
  return useMemo(() => {
    if (typeof window === 'undefined') return DEFAULT_SELECTION;
    return resolveCinematicModeFromSearch(window.location.search);
  }, []);
}
