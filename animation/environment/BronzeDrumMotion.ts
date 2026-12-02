import type { EngineFrameContext } from '../engine/types';

/**
 * Canonical anchor & geometric contract for the Đông Sơn Bronze Drum Gift Pedestal (LX-V2-BRONZE-01 / 2.5.5).
 * Consumed by HeroScene today and prepared directly for LANDSCAPE-01 terrain/bank seating & ENTRANCE-01 alignment.
 */
export interface BronzePlinthAnchorContract {
  /** Normalized Hero stage placement matching Concept 16 (x right, y down). */
  readonly stageNormalizedCenter: { readonly x: number; readonly y: number };
  /** Pedestal width relative to the seated Gift Box container width. */
  readonly widthToGiftRatio: number;
  /** Fraction down from pedestal top edge where the Gift Box base contacts the drum tympanum. */
  readonly giftSeatTopOffsetFrac: number;
  /** Real 3D GLB dimensions in meters (asset/models/dong-son-bronze-plinth.glb, groundZ === 0). */
  readonly modelMetricsM: { readonly height: number; readonly maxRadius: number; readonly groundZ: number };
}

export const BRONZE_PLINTH_ANCHOR: BronzePlinthAnchorContract = {
  // Single authoritative Concept 16 normalized center (x: .475-.765 => 0.620, y: .69-.88 => 0.785; zero downstream -0.05/+0.04 drift)
  stageNormalizedCenter: { x: 0.62, y: 0.785 },
  widthToGiftRatio: 1.52,
  giftSeatTopOffsetFrac: 0.16,
  modelMetricsM: { height: 0.752, maxRadius: 1.044, groundZ: 0.0 },
} as const;

export interface BronzeDrumPose {
  /** Kept at 0 for stationary plinth presentation (gift box never rotates with pedestal!). */
  outerRingDeg: number;
  lacRingDeg: number;
  /** Horizontal light sweep travel (-40% .. +140%) across engraved bronze relief. */
  lightSweepOffsetPct: number;
  metallicSweepDeg: number;
  rimSweepDeg: number;
  ambientPulse: number; // 0.90..1.08
  illumination: number; // 0..1 boosted by Reunion, Blessing, Hover, Unboxing
  pointerLightX: number; // 0..100%
  pointerLightY: number; // 0..100%
  scrollOpacity: number;
  scrollScale: number;
}

/**
 * Đông Sơn Bronze Drum Gift Plinth Motion (LX-V2-BRONZE-01 / 2.5.5):
 * - Stationary grounded antique bronze pedestal (ZERO whole-plinth rotation so the seated Gift Box stays rock-steady!).
 * - Subtle localized metallic specular light sweep (14s cycle) + warm rim illumination reacting to Reunion / Unboxing / Hover.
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

    const sweepCycle = isReducedMotion || !config.drum.lightSweepEnabled ? 0.35 : ((elapsedSec / 14) % 1);
    const lightSweepOffsetPct = -35 + sweepCycle * 170;

    const metallicSweepDeg = isReducedMotion || !config.drum.lightSweepEnabled
      ? 24
      : ((elapsedSec / 14) * 360) % 360;

    const rimSweepDeg = isReducedMotion || !config.drum.lightSweepEnabled
      ? 120
      : ((elapsedSec / 16) * 360) % 360;

    const ambientPulse = isReducedMotion
      ? 1
      : 0.96 + Math.sin((elapsedSec / 8) * Math.PI * 2) * 0.05;

    const illumination = Math.min(
      1,
      0.22 +
        this.hoverSmoothed * 0.28 +
        timeline.reunionIntensity * 0.26 +
        timeline.blessingIntensity * 0.42 +
        unboxingIntensity * 0.34,
    );

    const pointerLightX = pointer.isInsideHero ? 50 + pointer.normalizedX * 18 : 50;
    const pointerLightY = pointer.isInsideHero ? 42 + pointer.normalizedY * 14 : 38;

    return {
      outerRingDeg: 0,
      lacRingDeg: 0,
      lightSweepOffsetPct,
      metallicSweepDeg,
      rimSweepDeg,
      ambientPulse,
      illumination,
      pointerLightX,
      pointerLightY,
      scrollOpacity: Math.max(0.45, 1 - heroExitProgress * 0.48),
      scrollScale: 1 - heroExitProgress * 0.03,
    };
  }
}
