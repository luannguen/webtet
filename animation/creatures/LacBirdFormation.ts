import type { EngineFrameContext } from '../engine/types';

export interface LacBirdPose {
  id: string;
  x: number; // % (45..95)
  y: number; // % (8..30)
  scale: number;
  opacity: number;
  tiltDeg: number;
}

/**
 * Đông Sơn Lạc Bird Heritage Flock (§13):
 * 5-7 bronze-gold silhouettes drifting slowly in V/wave formation above the Bronze Drum.
 */
export class LacBirdFormation {
  public evaluate(ctx: EngineFrameContext): LacBirdPose[] {
    const { elapsedSec, config, isReducedMotion, timeline } = ctx;
    const count = config.birds.maxLacBirds;
    if (count <= 0) return [];

    const birds: LacBirdPose[] = [];
    for (let i = 0; i < count; i++) {
      const period = 34 + i * 3.5;
      const baseProgress = isReducedMotion
        ? 0.22 + (i / Math.max(1, count)) * 0.56
        : ((elapsedSec / period + i * 0.145) % 1);

      const x = 44 + baseProgress * 52; // 44% -> 96%
      const arcY = Math.sin(baseProgress * Math.PI) * -7.5;
      const laneY = 12 + (i % 3) * 5.2 + Math.sin(elapsedSec * 0.7 + i * 1.3) * (isReducedMotion ? 0 : 1.1);
      const edgeAlpha = Math.min(1, baseProgress / 0.14) * Math.min(1, (1 - baseProgress) / 0.14);
      const reunionGlow = 1 + timeline.reunionIntensity * 0.35;

      birds.push({
        id: `lac-bird-${i}`,
        x,
        y: laneY + arcY,
        scale: 0.72 + (i % 3) * 0.16,
        opacity: Math.min(0.4, (0.17 + (i % 3) * 0.05) * edgeAlpha * reunionGlow),
        tiltDeg: -6 + Math.cos(baseProgress * Math.PI) * 8,
      });
    }

    return birds;
  }
}
