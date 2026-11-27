import { MotionPathController } from '../engine/MotionPathController';
import type { EngineFrameContext, SwallowFlightState, Vec2 } from '../engine/types';

interface SwallowBlueprint {
  id: string;
  points: readonly Vec2[];
  durationSec: number;
  phaseOffset: number;
  scale: number;
  baseFlapHz: number;
}

/**
 * Exact normalized swallow trajectories matching Master Prompt §12.
 * Stays within decorative sky & between content and gift box without blocking CTAs.
 */
const SWALLOW_BLUEPRINTS: readonly SwallowBlueprint[] = [
  {
    id: 'swallow-a',
    points: [
      { x: 43, y: 74 },
      { x: 48, y: 61 },
      { x: 54, y: 50 },
      { x: 63, y: 42 },
    ],
    durationSec: 11.5,
    phaseOffset: 0.05,
    scale: 1.0,
    baseFlapHz: 3.8,
  },
  {
    id: 'swallow-b',
    points: [
      { x: 44, y: 82 },
      { x: 49, y: 69 },
      { x: 56, y: 59 },
      { x: 63, y: 49 },
    ],
    durationSec: 13.0,
    phaseOffset: 0.34,
    scale: 0.86,
    baseFlapHz: 4.2,
  },
  {
    id: 'swallow-c',
    points: [
      { x: 96, y: 64 },
      { x: 90, y: 50 },
      { x: 84, y: 38 },
      { x: 77, y: 29 },
    ],
    durationSec: 10.2,
    phaseOffset: 0.62,
    scale: 0.78,
    baseFlapHz: 4.5,
  },
  {
    id: 'swallow-d',
    points: [
      { x: 62, y: 11 },
      { x: 73, y: 15 },
      { x: 84, y: 21 },
      { x: 93, y: 25 },
    ],
    durationSec: 9.4,
    phaseOffset: 0.81,
    scale: 0.72,
    baseFlapHz: 3.6,
  },
];

export interface SwallowPose {
  id: string;
  x: number; // %
  y: number; // %
  angleDeg: number;
  scale: number;
  wingFlapDeg: number;
  opacity: number;
  flipX: boolean;
  state: SwallowFlightState;
}

export class SwallowFlock {
  private readonly paths: MotionPathController[];
  private readonly dodgeOffsets: Vec2[];

  constructor() {
    this.paths = SWALLOW_BLUEPRINTS.map((bp) => new MotionPathController(bp.points, false, 20));
    this.dodgeOffsets = SWALLOW_BLUEPRINTS.map(() => ({ x: 0, y: 0 }));
  }

  public evaluate(ctx: EngineFrameContext): SwallowPose[] {
    const { elapsedSec, dtSec, pointer, heroExitProgress, config, isReducedMotion } = ctx;
    const count = Math.min(SWALLOW_BLUEPRINTS.length, config.birds.maxSwallows);
    const out: SwallowPose[] = [];

    // Scroll exit ascent (§12 & §19): 50-85% flock rises smoothly with transition
    const exitAscent = Math.min(1, Math.max(0, (heroExitProgress - 0.45) / 0.4)) * 22;

    for (let i = 0; i < count; i++) {
      const bp = SWALLOW_BLUEPRINTS[i];
      const path = this.paths[i];

      const u = isReducedMotion
        ? 0.42 + i * 0.08
        : ((elapsedSec / bp.durationSec + bp.phaseOffset) % 1);
      const sample = path.sampleAt(u);

      // Gentle fade at start/end of open flight trajectory so zero pop-in/out
      const edgeFade = isReducedMotion
        ? 1
        : Math.min(1, u / 0.14) * Math.min(1, (1 - u) / 0.16);

      // Subtle pointer avoidance ONLY inside decorative area (never chasing cursor)
      let targetDodgeX = 0;
      let targetDodgeY = 0;
      if (pointer.isInsideHero && pointer.viewportX > 40 && !isReducedMotion) {
        const dx = sample.x - pointer.viewportX;
        const dy = sample.y - pointer.viewportY;
        const dist = Math.hypot(dx, dy);
        if (dist < 14 && dist > 0.5) {
          const push = ((14 - dist) / 14) * 3.8;
          targetDodgeX = (dx / dist) * push;
          targetDodgeY = (dy / dist) * push;
        }
      }
      const lerp = 1 - Math.exp(-Math.max(0.016, dtSec) * 4.2);
      this.dodgeOffsets[i].x += (targetDodgeX - this.dodgeOffsets[i].x) * lerp;
      this.dodgeOffsets[i].y += (targetDodgeY - this.dodgeOffsets[i].y) * lerp;

      // Dynamic glide vs flap cycles: faster flapping when ascending, brief wing-hold when gliding
      const glideMod = Math.sin(elapsedSec * 0.9 + i * 2.1);
      const isGliding = glideMod > 0.58;
      const climbBoost = sample.ty < -0.2 ? 1.25 : 0.95;
      const wingFlapDeg = isReducedMotion
        ? -12
        : isGliding
          ? -8 + Math.sin(elapsedSec * 2 + i) * 3
          : Math.sin(elapsedSec * bp.baseFlapHz * climbBoost * Math.PI * 2 + i * 1.7) * 34;

      const flipX = sample.tx < 0;
      const rawDeg = (sample.angleRad * 180) / Math.PI;
      const angleDeg = flipX ? rawDeg - 180 : rawDeg;

      const state: SwallowFlightState =
        heroExitProgress > 0.5
          ? 'LeavingScene'
          : isGliding
            ? 'Gliding'
            : sample.ty < -0.15
              ? 'Ascending'
              : 'Flapping';

      out.push({
        id: bp.id,
        x: sample.x + this.dodgeOffsets[i].x,
        y: sample.y + this.dodgeOffsets[i].y - exitAscent,
        angleDeg: Math.max(-38, Math.min(38, angleDeg * 0.65)),
        scale: bp.scale,
        wingFlapDeg,
        opacity: edgeFade,
        flipX,
        state,
      });
    }

    return out;
  }
}
