import React, { lazy } from 'react';

export interface RetryableLazyHandle<P> {
  /**
   * Returns a React.lazy component tied to a specific retry attempt.
   * When an earlier dynamic import fails, incrementing `attempt` creates a fresh
   * React.lazy wrapper so the rejected internal payload is bypassed and `factory()`
   * executes again cleanly.
   */
  getComponent: (attempt: number) => React.LazyExoticComponent<React.ComponentType<P>>;
  /** Clear cached attempt wrappers (useful in tests or unmount cleanup). */
  reset: () => void;
}

export function createRetryableLazy<P>(
  factory: () => Promise<{ default: React.ComponentType<P> }>,
): RetryableLazyHandle<P> {
  let cachedAttempt = -1;
  let cachedComp: React.LazyExoticComponent<React.ComponentType<P>> | null = null;

  return {
    getComponent(attempt: number) {
      if (cachedComp && cachedAttempt === attempt) {
        return cachedComp;
      }
      cachedAttempt = attempt;
      cachedComp = lazy(factory);
      return cachedComp;
    },
    reset() {
      cachedAttempt = -1;
      cachedComp = null;
    },
  };
}
