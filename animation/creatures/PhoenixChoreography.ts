import { MotionPathController } from '../engine/MotionPathController';
import type { EngineFrameContext, PhoenixState, Vec2 } from '../engine/types';

/**
 * Reference normalized Phoenix trajectory from Master Prompt §9.3 (0..100 viewport coords).
 */
const PHOENIX_PATH_POINTS: readonly Vec2[] = [
  { x: 89, y: 43 },
  { x: 92, y: 34 },
  { x: 91, y: 22 },
  { x: 85, y: 16 },
  { x: 81, y: 22 },
  { x: 84, y: 33 },
  { x: 89, y: 43 },
];

export interface TailPlumePose {
  index: number;
  spreadDeg: number;
  waveDeg: number;
  scaleY: number;
  opacity: number;
}

export interface PhoenixFramePose {
  state: PhoenixState;
  x: number; // viewport %
  y: number; // viewport %
  bodyBankDeg: number;
  headNodDeg: number;
  wingRightAngleDeg: number; // pivoted at shoulder root!
  wingLeftAngleDeg: number;  // pivoted at shoulder root!
  wingSpreadScale: number;
  tailFanDeg: number;
  tailPlumes: TailPlumePose[];
  emberEmitter: Vec2;
  auraIntensity: number;
}

/**
 * Multi-layer articulated Vietnamese Phoenix Dance Choreography (§9):
 * - Wing flap rotates cleanly around shoulder anchor (never spinning the full sprite).
 * - 5-phase artistic cycle (2.1s default): Lift -> Spread -> Downstroke -> Tuck -> Glide.
 * - 5 silk-like tail plume channels fan gracefully with phase-delayed wave during FeatherDance & Reunion.
 * - Hover blooms wings smoothly with hysteresis (no jarring restart on pointer jitter).
 */
export class PhoenixChoreography {
  private readonly path = new MotionPathController(PHOENIX_PATH_POINTS, true, 24);
  private hoverEnergy = 0;

  public evaluate(ctx: EngineFrameContext, isHovered: boolean): PhoenixFramePose {
    const { elapsedSec, dtSec, timeline, heroExitProgress, config, isReducedMotion } = ctx;

    // Smooth hover energy avoids restarting animation when cursor crosses boundary
    const targetHover = isHovered ? 1 : 0;
    this.hoverEnergy += (targetHover - this.hoverEnergy) * (1 - Math.exp(-Math.max(0.016, dtSec) * 3.8));

    // Iconic resting pose in static mode (upper-right gazing toward Dragon)
    const u = isReducedMotion ? 0.48 : (timeline.normalized * 0.85 + 0.48) % 1;
    const sample = this.path.sampleAt(u);

    const danceBoost =
      timeline.phase === 'phoenix-dance'
        ? Math.sin(timeline.phaseProgress * Math.PI)
        : 0;
    const reunionLift = timeline.reunionIntensity;
    const blessingLift = timeline.blessingIntensity;

    // Hero exit transition (§19): 45-75% Phoenix sweeps gracefully upward
    const exitT = Math.min(1, Math.max(0, (heroExitProgress - 0.44) / 0.34));
    const exitShiftY = -exitT * 20;
    const exitShiftX = exitT * 6;

    // Artistic slow wing flap cycle (1.8 - 2.6s) with asymmetric upstroke/downstroke glide
    const flapPeriod = Math.max(1.8, config.phoenix.wingFlapDuration);
    const flapPhase = isReducedMotion ? 0.25 : ((elapsedSec / flapPeriod) % 1);

    // Shaped wing curve: lift (0..0.28), spread peak (0.28..0.44), smooth downstroke (0.44..0.72), glide hold (0.72..1.0)
    let wingCycle = 0;
    if (flapPhase < 0.28) {
      wingCycle = Math.sin((flapPhase / 0.28) * (Math.PI / 2)); // 0 -> +1
    } else if (flapPhase < 0.44) {
      wingCycle = 1 - 0.12 * ((flapPhase - 0.28) / 0.16); // broad spread peak
    } else if (flapPhase < 0.74) {
      const p = (flapPhase - 0.44) / 0.3;
      wingCycle = 0.88 - 1.58 * (0.5 - 0.5 * Math.cos(p * Math.PI)); // +0.88 -> -0.7
    } else {
      const p = (flapPhase - 0.74) / 0.26;
      wingCycle = -0.7 * (1 - p); // graceful glide recover -> 0
    }

    const extraOpen = (danceBoost * 0.45 + reunionLift * 0.5 + this.hoverEnergy * 0.65);
    const wingRightAngleDeg = isReducedMotion ? -8 : -(wingCycle * 16 + extraOpen * 10);
    const wingLeftAngleDeg = isReducedMotion ? 10 : wingCycle * 14 + extraOpen * 9;
    const wingSpreadScale = 1 + extraOpen * 0.11 + (isReducedMotion ? 0 : Math.max(0, wingCycle) * 0.04);

    // Gentle body buoyancy synchronized half-phase behind downstroke
    const bodyBobY = isReducedMotion ? 0 : -Math.sin(flapPhase * Math.PI * 2 - 0.8) * 1.15;
    const bodyLift = -(danceBoost * 2.0 + reunionLift * 2.4 + this.hoverEnergy * 1.4);

    // Banking into flight curve
    const bodyBankDeg = isReducedMotion
      ? -3
      : Math.max(-10, Math.min(10, sample.tx * 7.5 - reunionLift * 4));
    const headNodDeg = isReducedMotion
      ? 0
      : Math.sin(elapsedSec * 1.8) * 3.5 - reunionLift * 6 - this.hoverEnergy * 4;

    // Flowing silk tail plumes (5 phase-shifted ribbons fanning open during Dance / Reunion / Hover)
    const tailFanDeg = 8 + danceBoost * 16 + reunionLift * 14 + this.hoverEnergy * 12;
    const tailPlumes: TailPlumePose[] = [];
    for (let i = 0; i < 5; i++) {
      const offset = i - 2; // -2..+2
      const phaseDelay = i * 0.55;
      const wave =
        !config.phoenix.tailMotionEnabled || isReducedMotion
          ? 0
          : Math.sin(elapsedSec * 2.1 - phaseDelay) * (5.5 + timeline.windGust * 4.5);
      tailPlumes.push({
        index: i,
        spreadDeg: offset * (tailFanDeg * 0.28),
        waveDeg: wave,
        scaleY: 1 + danceBoost * 0.06 + this.hoverEnergy * 0.05,
        opacity: 0.72 + (1 - Math.abs(offset) * 0.12) * 0.28,
      });
    }

    const x = Math.max(76, Math.min(94, sample.x - reunionLift * 2.5 + exitShiftX));
    const y = Math.max(10, Math.min(48, sample.y + bodyBobY + bodyLift + exitShiftY));

    return {
      state: timeline.phoenixState,
      x,
      y,
      bodyBankDeg,
      headNodDeg,
      wingRightAngleDeg,
      wingLeftAngleDeg,
      wingSpreadScale,
      tailFanDeg,
      tailPlumes,
      emberEmitter: { x: x + 2.5, y: y + 14 },
      auraIntensity: Math.min(1, 0.25 + danceBoost * 0.35 + reunionLift * 0.45 + blessingLift * 0.4 + this.hoverEnergy * 0.4),
    };
  }
}
