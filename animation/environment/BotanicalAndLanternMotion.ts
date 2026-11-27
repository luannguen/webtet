import type { EngineFrameContext } from '../engine/types';

export interface EnvironmentalRigPose {
  // Articulated Palace Lanterns (cord pivot + phase-lagged silk tassel + warm breathing light)
  leftLanternSwingDeg: number;
  leftTasselDelayDeg: number;
  leftLanternGlow: number;
  rightLanternSwingDeg: number;
  rightTasselDelayDeg: number;
  rightLanternGlow: number;

  // Hierarchical Multi-Part Blossom Sway (main branch -> secondary twig -> flower cluster lag)
  peachTopMainDeg: number;
  peachTopTwigDeg: number;
  peachTopClusterDeg: number;
  peachBottomMainDeg: number;
  peachBottomTwigDeg: number;

  apricotTopMainDeg: number;
  apricotTopTwigDeg: number;
  apricotTopClusterDeg: number;
  apricotBottomMainDeg: number;
  apricotBottomTwigDeg: number;

  // Atmospheric Clouds & Sun Sky Rays
  productCloudBobY: number;
  distantCloudDriftX: number;
  skyRayTiltDeg: number;
  skyRayOpacity: number;
  windStrength: number;
}

/**
 * Shared-Wind Hierarchical Botanical Sway + Top-Cord Pendulum Lanterns with Lagged Tassels
 * & Dynamic Light Breathing (LX-V2-04 / MOTION.md §04).
 */
export function evaluateBotanicalAndLanternPose(
  ctx: EngineFrameContext,
  windMultiplier = 1,
): EnvironmentalRigPose {
  const { elapsedSec, timeline, pointer, isReducedMotion } = ctx;
  if (isReducedMotion) {
    return {
      leftLanternSwingDeg: 0,
      leftTasselDelayDeg: 0,
      leftLanternGlow: 0.96,
      rightLanternSwingDeg: 0,
      rightTasselDelayDeg: 0,
      rightLanternGlow: 0.96,
      peachTopMainDeg: 0,
      peachTopTwigDeg: 0,
      peachTopClusterDeg: 0,
      peachBottomMainDeg: 0,
      peachBottomTwigDeg: 0,
      apricotTopMainDeg: 0,
      apricotTopTwigDeg: 0,
      apricotTopClusterDeg: 0,
      apricotBottomMainDeg: 0,
      apricotBottomTwigDeg: 0,
      productCloudBobY: 0,
      distantCloudDriftX: 0,
      skyRayTiltDeg: 0,
      skyRayOpacity: 0.06,
      windStrength: 0,
    };
  }

  // Periodic natural spring breeze gust (every ~18-24s) coupled to timeline.windGust + subtle pointer breeze
  const periodicGust = Math.pow(0.5 + 0.5 * Math.sin(elapsedSec * 0.31 - 0.7), 3) * 0.45;
  const pointerWind = pointer.isInsideHero ? Math.min(0.32, Math.hypot(pointer.velocityX, pointer.velocityY) * 0.025) : 0;
  const windStrength = Math.min(1.6, (0.35 + timeline.windGust * 0.65 + periodicGust + pointerWind) * windMultiplier);
  const gustScale = 0.78 + windStrength * 0.58;

  // Pendulum lanterns: 6.4s & 7.6s periods, out of phase, tassels delayed ~240ms
  const omegaL = (Math.PI * 2) / 6.4;
  const omegaR = (Math.PI * 2) / 7.6;
  const leftLanternSwingDeg = Math.sin(elapsedSec * omegaL) * 3.4 * gustScale + Math.sin(elapsedSec * 0.7) * 0.55;
  const leftTasselDelayDeg = Math.sin((elapsedSec - 0.24) * omegaL) * 5.8 * gustScale;
  const rightLanternSwingDeg = Math.sin(elapsedSec * omegaR + 1.55) * 3.1 * gustScale + Math.cos(elapsedSec * 0.65) * 0.45;
  const rightTasselDelayDeg = Math.sin((elapsedSec - 0.28) * omegaR + 1.55) * 5.4 * gustScale;

  // Warm inner candle breathing (0.92..1.05 over 5.8s & 7.1s)
  const leftLanternGlow = 0.96 + Math.sin((elapsedSec / 5.8) * Math.PI * 2) * 0.065 + timeline.blessingIntensity * 0.08;
  const rightLanternGlow = 0.96 + Math.sin((elapsedSec / 7.1) * Math.PI * 2 + 1.8) * 0.065 + timeline.blessingIntensity * 0.08;

  // Hierarchical multi-part branches:
  // Main branch: ±0.9–1.2° (9.5s) -> Secondary twig: ±2.2° (6.2s, lag 160ms) -> Flower cluster: ±3.6° (4.4s, lag 260ms)
  const peachTopMainDeg = Math.sin((elapsedSec / 9.4) * Math.PI * 2) * 1.05 * gustScale;
  const peachTopTwigDeg = Math.sin(((elapsedSec - 0.16) / 6.2) * Math.PI * 2 + 0.35) * 2.15 * gustScale;
  const peachTopClusterDeg = Math.sin(((elapsedSec - 0.26) / 4.4) * Math.PI * 2 + 0.8) * 3.4 * gustScale;
  const peachBottomMainDeg = Math.sin((elapsedSec / 10.6) * Math.PI * 2 + 1.2) * 0.95 * gustScale;
  const peachBottomTwigDeg = Math.sin(((elapsedSec - 0.18) / 6.8) * Math.PI * 2 + 1.5) * 2.0 * gustScale;

  const apricotTopMainDeg = Math.sin((elapsedSec / 10.0) * Math.PI * 2 + 2.1) * 1.05 * gustScale;
  const apricotTopTwigDeg = Math.sin(((elapsedSec - 0.17) / 6.5) * Math.PI * 2 + 2.4) * 2.2 * gustScale;
  const apricotTopClusterDeg = Math.sin(((elapsedSec - 0.28) / 4.7) * Math.PI * 2 + 2.9) * 3.5 * gustScale;
  const apricotBottomMainDeg = Math.sin((elapsedSec / 11.2) * Math.PI * 2 + 0.65) * 0.92 * gustScale;
  const apricotBottomTwigDeg = Math.sin(((elapsedSec - 0.19) / 7.0) * Math.PI * 2 + 1.0) * 1.95 * gustScale;

  return {
    leftLanternSwingDeg,
    leftTasselDelayDeg,
    leftLanternGlow,
    rightLanternSwingDeg,
    rightTasselDelayDeg,
    rightLanternGlow,
    peachTopMainDeg,
    peachTopTwigDeg,
    peachTopClusterDeg,
    peachBottomMainDeg,
    peachBottomTwigDeg,
    apricotTopMainDeg,
    apricotTopTwigDeg,
    apricotTopClusterDeg,
    apricotBottomMainDeg,
    apricotBottomTwigDeg,
    productCloudBobY: Math.sin((elapsedSec / 7.8) * Math.PI * 2) * 6.5,
    distantCloudDriftX: Math.sin((elapsedSec / 46) * Math.PI * 2) * 24,
    skyRayTiltDeg: Math.sin((elapsedSec / 19) * Math.PI * 2) * 2.8,
    skyRayOpacity: 0.055 + Math.sin((elapsedSec / 15) * Math.PI * 2) * 0.025 + timeline.blessingIntensity * 0.04,
    windStrength,
  };
}
