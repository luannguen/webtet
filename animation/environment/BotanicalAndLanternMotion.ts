import type { EngineFrameContext } from '../engine/types';

export interface EnvironmentalRigPose {
  leftLanternSwingDeg: number;
  leftTasselDelayDeg: number;
  rightLanternSwingDeg: number;
  rightTasselDelayDeg: number;
  peachTopSwayDeg: number;
  peachBottomSwayDeg: number;
  apricotTopSwayDeg: number;
  apricotBottomSwayDeg: number;
  productCloudBobY: number;
  distantCloudDriftX: number;
}

/**
 * Root-pivoted Botanical Sway (§28) + Top-Cord Pendulum Lanterns (§29) + Auspicious Cloud Drift (§27).
 */
export function evaluateBotanicalAndLanternPose(ctx: EngineFrameContext): EnvironmentalRigPose {
  const { elapsedSec, timeline, isReducedMotion } = ctx;
  if (isReducedMotion) {
    return {
      leftLanternSwingDeg: 0,
      leftTasselDelayDeg: 0,
      rightLanternSwingDeg: 0,
      rightTasselDelayDeg: 0,
      peachTopSwayDeg: 0,
      peachBottomSwayDeg: 0,
      apricotTopSwayDeg: 0,
      apricotBottomSwayDeg: 0,
      productCloudBobY: 0,
      distantCloudDriftX: 0,
    };
  }

  const gust = 1 + timeline.windGust * 0.45;
  const omegaL = (Math.PI * 2) / 6.4;
  const omegaR = (Math.PI * 2) / 7.2;

  return {
    leftLanternSwingDeg: Math.sin(elapsedSec * omegaL) * 3.6 * gust,
    leftTasselDelayDeg: Math.sin(elapsedSec * omegaL - 0.85) * 5.2 * gust,
    rightLanternSwingDeg: Math.sin(elapsedSec * omegaR + 1.4) * 3.2 * gust,
    rightTasselDelayDeg: Math.sin(elapsedSec * omegaR + 0.55) * 4.8 * gust,
    peachTopSwayDeg: Math.sin((elapsedSec / 7.5) * Math.PI * 2) * 1.6 * gust,
    peachBottomSwayDeg: Math.sin((elapsedSec / 8.8) * Math.PI * 2 + 1.1) * 1.4 * gust,
    apricotTopSwayDeg: Math.sin((elapsedSec / 8.0) * Math.PI * 2 + 2.2) * 1.6 * gust,
    apricotBottomSwayDeg: Math.sin((elapsedSec / 9.2) * Math.PI * 2 + 0.6) * 1.3 * gust,
    productCloudBobY: Math.sin((elapsedSec / 7.8) * Math.PI * 2) * 5.5,
    distantCloudDriftX: Math.sin((elapsedSec / 44) * Math.PI * 2) * 18,
  };
}
