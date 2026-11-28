import type { EngineFrameContext, PointerState } from '../engine/types';

export interface WindSample {
  /** Horizontal spring breeze velocity in normalized units (~ -0.6 .. +1.6). Positive = left-to-right across valley. */
  vx: number;
  /** Subtle vertical thermal / gust component (~ -0.35 .. +0.35). */
  vy: number;
  /** Localized gust envelope [0..1] propagating spatially across the scene. */
  gust: number;
  /** Combined scalar wind strength [0..1.6]. */
  strength: number;
}

export interface WindSampleOptions {
  /** 30s master timeline gust factor [0..1]. */
  timelineGust?: number;
  /** Config wind multiplier [0..2]. */
  windMultiplier?: number;
  /** Optional active pointer state for gentle localized breeze disturbance. */
  pointer?: PointerState;
  /** Reduced-motion / static rest guard -> returns deterministic zero wind. */
  isReducedMotion?: boolean;
  /** Deterministic seed offset (default 2027 for Đinh Mùi). */
  seed?: number;
}

const ZERO_WIND: WindSample = Object.freeze({ vx: 0, vy: 0, gust: 0, strength: 0 });

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Deterministic spatial/time spring breeze sampler (LX-V2-WIND-01 / 2.5.9).
 *
 * Guarantees:
 * - Identical output for identical `(timeSec, normX, normY, options)` — zero Math.random().
 * - Travelling slow gusts (~18.5s primary + ~26.2s harmonic) propagate smoothly left-to-right
 *   across the valley (`spatialLag = normX * 2.15 + normY * 0.45`), producing physically coherent
 *   phase lag across left blossoms -> left lantern -> valley clouds/petals -> right lantern -> right blossoms.
 * - Disabled / reduced motion returns exact zero rest (`{ vx: 0, vy: 0, gust: 0, strength: 0 }`)
 *   without affecting visual visibility.
 */
export function sampleWindField(
  timeSec: number,
  normX: number,
  normY: number,
  options: WindSampleOptions = {},
): WindSample {
  const mult = clamp(options.windMultiplier ?? 1, 0, 2.0);
  if (options.isReducedMotion || mult <= 0.0001) {
    return ZERO_WIND;
  }

  const t = Number.isFinite(timeSec) ? timeSec : 0;
  const nx = clamp(normX, 0, 1);
  const ny = clamp(normY, 0, 1);
  const seedPhase = ((options.seed ?? 2027) % 97) * 0.064;

  // Travelling wave front: positive X lags behind left edge so gusts sweep organically across the Hero
  const travelPhase1 = t * ((Math.PI * 2) / 18.5) - nx * 2.15 - ny * 0.45 + seedPhase;
  const travelPhase2 = t * ((Math.PI * 2) / 26.2) - nx * 1.48 + ny * 0.32 + seedPhase * 1.7;
  const microRipple = t * ((Math.PI * 2) / 7.4) - nx * 3.1 - ny * 0.9;

  // Shaped gentle spring gust pulses (most of the time calm breeze, periodic soft swelling gusts)
  const rawGust1 = Math.pow(0.5 + 0.5 * Math.sin(travelPhase1), 2.4);
  const rawGust2 = Math.pow(0.5 + 0.5 * Math.sin(travelPhase2 + 1.25), 2.0);
  const timelineGust = clamp(options.timelineGust ?? 0, 0, 1);

  const gust = clamp(rawGust1 * 0.58 + rawGust2 * 0.28 + timelineGust * 0.34, 0, 1);

  // Subtle localized pointer wake near cursor when moving inside Hero
  let ptrVx = 0;
  let ptrVy = 0;
  const ptr = options.pointer;
  if (ptr && ptr.isInsideHero) {
    const px = clamp(ptr.viewportX / 100, 0, 1);
    const py = clamp(ptr.viewportY / 100, 0, 1);
    const distSq = (nx - px) * (nx - px) + (ny - py) * (ny - py);
    const falloff = Math.exp(-distSq * 14.0);
    ptrVx = clamp(ptr.velocityX * 0.032, -0.38, 0.38) * falloff;
    ptrVy = clamp(ptr.velocityY * 0.024, -0.25, 0.25) * falloff;
  }

  const baseBreeze = 0.24 + 0.14 * Math.sin(t * 0.42 - nx * 1.1 + seedPhase);
  const gustPush = gust * 0.68 + Math.sin(microRipple) * (0.06 + gust * 0.09);

  const vx = clamp((baseBreeze + gustPush + ptrVx) * mult, -0.65, 1.65);
  const vy = clamp(
    (Math.cos(travelPhase1 * 0.85 + 0.6) * (0.08 + gust * 0.12) + Math.sin(microRipple * 1.2) * 0.04 + ptrVy) * mult,
    -0.4,
    0.4,
  );
  const strength = clamp(Math.hypot(vx, vy) * 0.92 + gust * 0.22 * mult, 0, 1.6);

  return { vx, vy, gust: clamp(gust * Math.min(1.25, mult), 0, 1), strength };
}

/**
 * Convenience sampler bound to an EngineFrameContext (used by blossoms, lanterns, petals, clouds).
 */
export function sampleFrameWind(
  ctx: EngineFrameContext,
  normX: number,
  normY: number,
  timeOffsetSec = 0,
  windMultiplierOverride?: number,
): WindSample {
  return sampleWindField(ctx.elapsedSec + timeOffsetSec, normX, normY, {
    timelineGust: ctx.timeline.windGust,
    windMultiplier: windMultiplierOverride ?? ctx.config.lighting.windMultiplier,
    pointer: ctx.pointer,
    isReducedMotion: ctx.isReducedMotion || !ctx.config.enabled || ctx.config.quality === 'static',
  });
}
