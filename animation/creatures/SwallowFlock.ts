import { MotionPathController } from '../engine/MotionPathController';
import type { EngineFrameContext, SwallowFlightState, Vec2 } from '../engine/types';

interface SwallowBlueprint {
  id: string;
  points: readonly Vec2[];
  durationSec: number;
  phaseOffset: number;
  /** Depth stratum: 0 = distant sky, 1 = near foreground corridor. Drives size, opacity & altitude arc. */
  depth: number;
  baseScale: number;
  baseFlapHz: number;
}

/**
 * LX-V2-SWALLOW-01 (2.5.5) Bounded spring sky corridors:
 * - Natural Barn Swallows (Chim Én) sweeping gracefully across sky & river corridor between Dragon, Phoenix & Gift Box.
 * - Strictly clear of desktop headline/CTA safe zone (x < 43%, y 14..80%).
 * - Distinct depth strata (near / mid / far) give authentic 3D spatial scale variation and altitude arcs.
 */
const SWALLOW_BLUEPRINTS: readonly SwallowBlueprint[] = [
  {
    id: 'swallow-near-left',
    points: [
      { x: 43, y: 72 },
      { x: 49, y: 58 },
      { x: 56, y: 46 },
      { x: 64, y: 36 },
      { x: 74, y: 31 },
    ],
    durationSec: 11.8,
    phaseOffset: 0.08,
    depth: 0.95,
    baseScale: 1.08,
    baseFlapHz: 2.35,
  },
  {
    id: 'swallow-mid-pair',
    points: [
      { x: 45, y: 80 },
      { x: 52, y: 67 },
      { x: 60, y: 55 },
      { x: 69, y: 47 },
      { x: 78, y: 42 },
    ],
    durationSec: 13.4,
    phaseOffset: 0.36,
    depth: 0.72,
    baseScale: 0.88,
    baseFlapHz: 2.6,
  },
  {
    id: 'swallow-right-arc',
    points: [
      { x: 96, y: 60 },
      { x: 89, y: 48 },
      { x: 82, y: 36 },
      { x: 73, y: 27 },
      { x: 63, y: 22 },
    ],
    durationSec: 10.6,
    phaseOffset: 0.62,
    depth: 0.82,
    baseScale: 0.94,
    baseFlapHz: 2.5,
  },
  {
    id: 'swallow-high-sky',
    points: [
      { x: 56, y: 12 },
      { x: 67, y: 17 },
      { x: 78, y: 22 },
      { x: 88, y: 19 },
      { x: 95, y: 14 },
    ],
    durationSec: 12.2,
    phaseOffset: 0.82,
    depth: 0.38,
    baseScale: 0.68,
    baseFlapHz: 2.85,
  },
];

export interface SwallowPose {
  id: string;
  x: number; // %
  y: number; // %
  angleDeg: number;
  scale: number;
  /** Depth stratum [0..1] for perspective sorting (far drawn before near). */
  depth: number;
  /** Normalized 0..1 continuous wingbeat phase driving torso-registered 6-frame flap cycle. */
  flapPhase01: number;
  wingFlapDeg: number;
  opacity: number;
  flipX: boolean;
  isBanking: boolean;
  state: SwallowFlightState;
}

export class SwallowFlock {
  private readonly paths: MotionPathController[];
  private readonly dodgeOffsets: Vec2[];

  constructor() {
    this.paths = SWALLOW_BLUEPRINTS.map((bp) => new MotionPathController(bp.points, false, 24));
    this.dodgeOffsets = SWALLOW_BLUEPRINTS.map(() => ({ x: 0, y: 0 }));
  }

  public evaluate(ctx: EngineFrameContext): SwallowPose[] {
    const { elapsedSec, dtSec, pointer, heroExitProgress, config, isReducedMotion } = ctx;
    const maxSwallows = isReducedMotion ? Math.min(2, SWALLOW_BLUEPRINTS.length) : config.birds.maxSwallows;
    const count = Math.min(SWALLOW_BLUEPRINTS.length, Math.max(0, maxSwallows));
    const out: SwallowPose[] = [];

    const exitAscent = Math.min(1, Math.max(0, (heroExitProgress - 0.45) / 0.4)) * 22;

    for (let i = 0; i < count; i++) {
      const bp = SWALLOW_BLUEPRINTS[i];
      const path = this.paths[i];

      const u = isReducedMotion
        ? 0.36 + i * 0.24
        : ((elapsedSec / bp.durationSec + bp.phaseOffset) % 1);
      const sample = path.sampleAt(u);

      // Gentle entrance/exit opacity ramp + slight perspective scale modulation along arc (depth breathing!)
      const edgeFade = isReducedMotion
        ? 1
        : Math.min(1, u / 0.14) * Math.min(1, (1 - u) / 0.16);
      const depthPerspective = 0.88 + Math.sin(u * Math.PI) * 0.22;
      const effectiveDepth = Math.max(0.15, Math.min(1.0, bp.depth * depthPerspective));

      // Subtle pointer avoidance ONLY inside decorative area (never chasing cursor)
      let targetDodgeX = 0;
      let targetDodgeY = 0;
      if (pointer.isInsideHero && pointer.viewportX > 42 && !isReducedMotion) {
        const dx = sample.x - pointer.viewportX;
        const dy = sample.y - pointer.viewportY;
        const dist = Math.hypot(dx, dy);
        if (dist < 14 && dist > 0.5) {
          const push = ((14 - dist) / 14) * 3.6;
          targetDodgeX = (dx / dist) * push;
          targetDodgeY = (dy / dist) * push;
        }
      }
      const lerp = 1 - Math.exp(-Math.max(0.016, dtSec) * 4.2);
      this.dodgeOffsets[i].x += (targetDodgeX - this.dodgeOffsets[i].x) * lerp;
      this.dodgeOffsets[i].y += (targetDodgeY - this.dodgeOffsets[i].y) * lerp;

      // Dynamic swallow burst-and-glide rhythm (real Barn Swallows alternate 3-4 rapid flaps with sleek glides!)
      const glideCycle = Math.sin(elapsedSec * 0.85 + i * 2.15);
      const isGliding = isReducedMotion || glideCycle > 0.48;
      const climbBoost = sample.ty < -0.18 ? 1.18 : 0.94;
      const flapPhase01 = isReducedMotion
        ? 0.33
        : (((elapsedSec * bp.baseFlapHz * climbBoost + i * 0.37) % 1) + 1) % 1;
      const wingFlapDeg = isGliding
        ? -6 + (isReducedMotion ? 0 : Math.sin(elapsedSec * 2 + i) * 3)
        : Math.sin(flapPhase01 * Math.PI * 2) * 34;

      const flipX = sample.tx < 0;
      const rawDeg = (sample.angleRad * 180) / Math.PI;
      const signedTilt = flipX ? (rawDeg > 0 ? rawDeg - 180 : rawDeg + 180) : rawDeg;
      const clampedAngle = Math.max(-34, Math.min(34, signedTilt * 0.58));
      const isBanking = !isReducedMotion && !isGliding && Math.abs(clampedAngle) > 21;

      // Subtle vertical buoyancy synchronized to wing downstroke
      const flapBobY = isReducedMotion || isGliding ? 0 : -Math.sin(flapPhase01 * Math.PI * 2) * 0.35 * bp.depth;

      const state: SwallowFlightState =
        heroExitProgress > 0.5
          ? 'LeavingScene'
          : isGliding
            ? 'Gliding'
            : sample.ty < -0.15
              ? 'Ascending'
              : 'Flapping';

      // Distant swallows get subtle atmospheric softness (0.76..0.98)
      const depthAlpha = 0.74 + effectiveDepth * 0.26;

      out.push({
        id: bp.id,
        x: sample.x + this.dodgeOffsets[i].x,
        y: sample.y + this.dodgeOffsets[i].y + flapBobY - exitAscent,
        angleDeg: clampedAngle,
        scale: bp.baseScale * depthPerspective,
        depth: effectiveDepth,
        flapPhase01,
        wingFlapDeg,
        opacity: edgeFade * depthAlpha,
        flipX,
        isBanking,
        state,
      });
    }

    // Painter's order: render distant swallows first, closer swallows in front
    out.sort((a, b) => a.depth - b.depth);
    return out;
  }
}
