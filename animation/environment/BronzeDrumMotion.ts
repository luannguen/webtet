import type { EngineFrameContext } from '../engine/types';

export interface BronzeDrumPose {
  outerRingDeg: number;
  lacRingDeg: number;
  metallicSweepDeg: number;
  rimSweepDeg: number;
  ambientPulse: number;     // 0.85..1.12
  illumination: number;     // 0..1 boosted by Reunion, Blessing, Hover, Unboxing
  pointerLightX: number;    // 0..100%
  pointerLightY: number;    // 0..100%
  scrollOpacity: number;
  scrollScale: number;
}

/**
 * Đông Sơn Bronze Drum Interactive Artifact Motion (§11):
 * - Outer decorative ring rotates very slowly (120s/rev); central sun star stays firmly anchored.
 * - Metallic reflection (14s), Golden rim sweep (16s), Ambient pulse (8s).
 * - Hover / Reunion / Unboxing boosts golden rim illumination.
 * - Scroll exit gently turns +15deg and softens opacity smoothly.
 */
export class BronzeDrumMotion {
  private hoverSmoothed = 0;

  public evaluate(
    ctx: EngineFrameContext,
    isHovered: boolean,
    unboxingIntensity: number,
  ): BronzeDrumPose {
    const { elapsedSec, dtSec, timeline, pointer, heroExitProgress, config, isReducedMotion } = ctx;

    const targetHover = isHovered ? 1 : 0;
    this.hoverSmoothed += (targetHover - this.hoverSmoothed) * (1 - Math.exp(-Math.max(0.016, dtSec) * 5));

    const rotPeriod = Math.max(90, config.drum.rotationDuration);
    const scrollTurnDeg = heroExitProgress * 16; // §11: +10-20 deg on scroll exit
    const outerRingDeg = isReducedMotion
      ? scrollTurnDeg
      : ((elapsedSec / rotPeriod) * 360) % 360 + scrollTurnDeg;

    // Counter-drift very gently on inner Lạc bird ring for living relief depth
    const lacRingDeg = isReducedMotion
      ? 0
      : -(((elapsedSec / (rotPeriod * 1.5)) * 360) % 360);

    const metallicSweepDeg = isReducedMotion || !config.drum.lightSweepEnabled
      ? 35
      : ((elapsedSec / 14) * 360) % 360;

    const rimSweepDeg = isReducedMotion || !config.drum.lightSweepEnabled
      ? 120
      : ((elapsedSec / 16) * 360) % 360;

    const ambientPulse = isReducedMotion
      ? 1
      : 0.94 + Math.sin((elapsedSec / 8) * Math.PI * 2) * 0.08;

    const illumination = Math.min(
      1,
      0.24 +
        this.hoverSmoothed * 0.34 +
        timeline.reunionIntensity * 0.28 +
        timeline.blessingIntensity * 0.45 +
        unboxingIntensity * 0.38,
    );

    const pointerLightX = pointer.isInsideHero ? 50 + pointer.normalizedX * 22 : 50;
    const pointerLightY = pointer.isInsideHero ? 50 + pointer.normalizedY * 22 : 42;

    return {
      outerRingDeg,
      lacRingDeg,
      metallicSweepDeg,
      rimSweepDeg,
      ambientPulse,
      illumination,
      pointerLightX,
      pointerLightY,
      scrollOpacity: Math.max(0.28, 1 - heroExitProgress * 0.65),
      scrollScale: 1 - heroExitProgress * 0.05,
    };
  }
}
