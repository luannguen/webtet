import type { EngineFrameContext } from '../engine/types';
import { sampleFrameWind } from './WindField';

export interface EnvironmentalRigPose {
  // Articulated Palace Lanterns (cord pivot 3-5deg / 5-8s period + phase-lagged silk tassel + warm breathing light)
  leftLanternSwingDeg: number;
  leftTasselDelayDeg: number;
  leftLanternGlow: number;
  /** Physical pendulum displacement vector (px) for localized receiving-surface light spill on backdrop & blossoms. */
  leftLightShiftPx: { x: number; y: number };
  rightLanternSwingDeg: number;
  rightTasselDelayDeg: number;
  rightLanternGlow: number;
  rightLightShiftPx: { x: number; y: number };

  // Hierarchical Multi-Part Blossom Sway (rooted corner pivot 1-3deg -> lagged secondary twig -> flower cluster)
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
  leftWindVx: number;
  rightWindVx: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Shared-Wind Hierarchical Botanical Sway + Top-Cord Pendulum Lanterns with Lagged Tassels
 * & Coordinate-Tracked Localized Receiving-Surface Light Spill (LX-V2-WIND-01 / BLOSSOM-01 / LANTERN-01).
 *
 * All consumers sample the SINGLE deterministic spatial/time `sampleFrameWind(...)` field at their
 * true stage coordinates so gusts propagate left-to-right organically across peach blossoms, left lantern,
 * valley clouds/petals, right lantern, and apricot blossoms with zero separate rAF loop or global store.
 */
export function evaluateBotanicalAndLanternPose(
  ctx: EngineFrameContext,
  windMultiplier = 1,
): EnvironmentalRigPose {
  const { elapsedSec, timeline, isReducedMotion } = ctx;
  const effectiveReduced = isReducedMotion || !ctx.config.enabled || ctx.config.quality === 'static';

  if (effectiveReduced) {
    return {
      leftLanternSwingDeg: 0,
      leftTasselDelayDeg: 0,
      leftLanternGlow: 0.94,
      leftLightShiftPx: { x: 0, y: 0 },
      rightLanternSwingDeg: 0,
      rightTasselDelayDeg: 0,
      rightLanternGlow: 0.94,
      rightLightShiftPx: { x: 0, y: 0 },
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
      leftWindVx: 0,
      rightWindVx: 0,
    };
  }

  // Sample shared deterministic spatial/time wind at each anchored botanical & lantern coordinate
  const wPeachTop = sampleFrameWind(ctx, 0.06, 0.14, 0, windMultiplier);
  const wPeachTopLag1 = sampleFrameWind(ctx, 0.09, 0.17, -0.22, windMultiplier);
  const wPeachTopLag2 = sampleFrameWind(ctx, 0.12, 0.2, -0.36, windMultiplier);
  const wPeachBot = sampleFrameWind(ctx, 0.06, 0.88, 0, windMultiplier);
  const wPeachBotLag = sampleFrameWind(ctx, 0.09, 0.84, -0.24, windMultiplier);

  const wApricotTop = sampleFrameWind(ctx, 0.94, 0.14, 0, windMultiplier);
  const wApricotTopLag1 = sampleFrameWind(ctx, 0.91, 0.17, -0.22, windMultiplier);
  const wApricotTopLag2 = sampleFrameWind(ctx, 0.88, 0.2, -0.36, windMultiplier);
  const wApricotBot = sampleFrameWind(ctx, 0.94, 0.88, 0, windMultiplier);
  const wApricotBotLag = sampleFrameWind(ctx, 0.91, 0.84, -0.24, windMultiplier);

  const wLanternL = sampleFrameWind(ctx, 0.045, 0.24, 0, windMultiplier);
  const wLanternLLag = sampleFrameWind(ctx, 0.045, 0.24, -0.26, windMultiplier);
  const wLanternR = sampleFrameWind(ctx, 0.955, 0.22, 0, windMultiplier);
  const wLanternRLag = sampleFrameWind(ctx, 0.955, 0.22, -0.28, windMultiplier);
  const wCenter = sampleFrameWind(ctx, 0.55, 0.55, 0, windMultiplier);

  // 1. Palace Lanterns: true top-cord pendulum (3-5deg amplitude, 6.2s & 7.4s period) + lagged silk tassel
  const omegaL = (Math.PI * 2) / 6.2;
  const omegaR = (Math.PI * 2) / 7.4;
  const ampL = 0.72 + wLanternL.strength * 0.52;
  const ampR = 0.72 + wLanternR.strength * 0.52;

  const leftLanternSwingDeg = clamp(
    Math.sin(elapsedSec * omegaL) * 3.15 * ampL + wLanternL.vx * 1.15,
    -5.0,
    5.0,
  );
  const leftTasselDelayDeg = clamp(
    Math.sin((elapsedSec - 0.26) * omegaL) * 4.6 * (0.72 + wLanternLLag.strength * 0.54) + wLanternLLag.vx * 1.55,
    -7.8,
    7.8,
  );

  const rightLanternSwingDeg = clamp(
    Math.sin(elapsedSec * omegaR + 1.48) * 3.05 * ampR + wLanternR.vx * 1.1,
    -5.0,
    5.0,
  );
  const rightTasselDelayDeg = clamp(
    Math.sin((elapsedSec - 0.28) * omegaR + 1.48) * 4.4 * (0.72 + wLanternRLag.strength * 0.54) + wLanternRLag.vx * 1.45,
    -7.6,
    7.6,
  );

  // Exact pendulum arc displacement for receiving-surface light spill on backdrop + nearby blossoms
  const cordLenPx = 148;
  const radL = (leftLanternSwingDeg * Math.PI) / 180;
  const radR = (rightLanternSwingDeg * Math.PI) / 180;
  const leftLightShiftPx = {
    x: Number((-Math.sin(radL) * cordLenPx).toFixed(2)),
    y: Number(((1 - Math.cos(radL)) * cordLenPx).toFixed(2)),
  };
  const rightLightShiftPx = {
    x: Number((-Math.sin(radR) * cordLenPx).toFixed(2)),
    y: Number(((1 - Math.cos(radR)) * cordLenPx).toFixed(2)),
  };

  // Warm inner candle core breathing (subtle 0.90..1.06)
  const leftLanternGlow = clamp(
    0.95 + Math.sin((elapsedSec / 5.8) * Math.PI * 2) * 0.055 + wLanternL.gust * 0.04 + timeline.blessingIntensity * 0.06,
    0.86,
    1.12,
  );
  const rightLanternGlow = clamp(
    0.95 + Math.sin((elapsedSec / 7.1) * Math.PI * 2 + 1.8) * 0.055 + wLanternR.gust * 0.04 + timeline.blessingIntensity * 0.06,
    0.86,
    1.12,
  );

  // 2. Rooted Corner Blossom Branches: strict 1-3deg main root pivot + delayed secondary twig & flower cluster
  const peachTopMainDeg = clamp(
    Math.sin((elapsedSec / 9.2) * Math.PI * 2) * 1.15 * (0.75 + wPeachTop.strength * 0.48) + wPeachTop.vx * 0.72,
    -2.8,
    2.8,
  );
  const peachTopTwigDeg = clamp(
    Math.sin(((elapsedSec - 0.22) / 6.0) * Math.PI * 2 + 0.35) * 1.75 * (0.75 + wPeachTopLag1.strength * 0.52) + wPeachTopLag1.vx * 0.85,
    -3.8,
    3.8,
  );
  const peachTopClusterDeg = clamp(
    Math.sin(((elapsedSec - 0.36) / 4.4) * Math.PI * 2 + 0.8) * 2.35 * (0.75 + wPeachTopLag2.strength * 0.56) + wPeachTopLag2.vx * 1.05,
    -4.8,
    4.8,
  );
  const peachBottomMainDeg = clamp(
    Math.sin((elapsedSec / 10.4) * Math.PI * 2 + 1.15) * 1.05 * (0.75 + wPeachBot.strength * 0.45) + wPeachBot.vx * 0.65,
    -2.6,
    2.6,
  );
  const peachBottomTwigDeg = clamp(
    Math.sin(((elapsedSec - 0.24) / 6.6) * Math.PI * 2 + 1.45) * 1.65 * (0.75 + wPeachBotLag.strength * 0.5) + wPeachBotLag.vx * 0.8,
    -3.6,
    3.6,
  );

  const apricotTopMainDeg = clamp(
    Math.sin((elapsedSec / 9.8) * Math.PI * 2 + 2.0) * 1.15 * (0.75 + wApricotTop.strength * 0.48) + wApricotTop.vx * 0.72,
    -2.8,
    2.8,
  );
  const apricotTopTwigDeg = clamp(
    Math.sin(((elapsedSec - 0.22) / 6.3) * Math.PI * 2 + 2.35) * 1.75 * (0.75 + wApricotTopLag1.strength * 0.52) + wApricotTopLag1.vx * 0.85,
    -3.8,
    3.8,
  );
  const apricotTopClusterDeg = clamp(
    Math.sin(((elapsedSec - 0.36) / 4.6) * Math.PI * 2 + 2.85) * 2.35 * (0.75 + wApricotTopLag2.strength * 0.56) + wApricotTopLag2.vx * 1.05,
    -4.8,
    4.8,
  );
  const apricotBottomMainDeg = clamp(
    Math.sin((elapsedSec / 10.9) * Math.PI * 2 + 0.65) * 1.02 * (0.75 + wApricotBot.strength * 0.45) + wApricotBot.vx * 0.65,
    -2.6,
    2.6,
  );
  const apricotBottomTwigDeg = clamp(
    Math.sin(((elapsedSec - 0.24) / 6.9) * Math.PI * 2 + 1.0) * 1.6 * (0.75 + wApricotBotLag.strength * 0.5) + wApricotBotLag.vx * 0.8,
    -3.6,
    3.6,
  );

  return {
    leftLanternSwingDeg,
    leftTasselDelayDeg,
    leftLanternGlow,
    leftLightShiftPx,
    rightLanternSwingDeg,
    rightTasselDelayDeg,
    rightLanternGlow,
    rightLightShiftPx,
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
    productCloudBobY: Math.sin((elapsedSec / 7.8) * Math.PI * 2) * 5.2 + wCenter.vy * 8.0,
    distantCloudDriftX: Math.sin((elapsedSec / 46) * Math.PI * 2) * 20 + wCenter.vx * 14,
    skyRayTiltDeg: Math.sin((elapsedSec / 19) * Math.PI * 2) * 2.4 + wCenter.vx * 1.1,
    skyRayOpacity: 0.055 + Math.sin((elapsedSec / 15) * Math.PI * 2) * 0.022 + timeline.blessingIntensity * 0.035,
    windStrength: wCenter.strength,
    leftWindVx: wLanternL.vx,
    rightWindVx: wLanternR.vx,
  };
}
