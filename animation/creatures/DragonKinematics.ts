import { MotionPathController } from '../engine/MotionPathController';
import type { DragonState, EngineFrameContext, Vec2 } from '../engine/types';

/**
 * Reference normalized Dragon trajectory from Master Prompt §8.3 (0..100 viewport coords).
 * Stays strictly outside the left Content Safe Zone (11..43%) and above/around the Bronze Drum.
 */
const DRAGON_PATH_POINTS: readonly Vec2[] = [
  { x: 48, y: 40 },
  { x: 46, y: 29 },
  { x: 49, y: 18 },
  { x: 56, y: 12 },
  { x: 64, y: 17 },
  { x: 66, y: 25 },
  { x: 60, y: 33 },
  { x: 52, y: 35 },
];

export interface DragonSegmentPose {
  x: number;
  y: number;
  angleRad: number;
  radius: number;
  scaleShimmer: number; // 0..1 wave traveling head -> tail
  cloudOpacity: number; // 0..1 smooth dip when diving behind cloud
}

export interface DragonFramePose {
  state: DragonState;
  head: DragonSegmentPose;
  segments: DragonSegmentPose[];
  whiskerPhase: number;
  maneSwayDeg: number;
  tailCurlDeg: number;
  auraIntensity: number;
  lightTrailPoints: Vec2[];
  isDivingCloud: boolean;
}

/**
 * 20-segment spline-kinematic Vietnamese Lý–Trần Dragon animation engine.
 * - Head follows continuous arc-length Catmull-Rom flight path.
 * - Body segments follow historical path coordinates + phase-shifted transverse serpentine wave.
 * - Preserves unbroken spine continuity (zero detached chunks).
 * - Clamps full bounding box out of the left Content Safe Zone (x >= 44%).
 */
export class DragonKinematics {
  private readonly path = new MotionPathController(DRAGON_PATH_POINTS, true, 28);
  private headTiltSmoothed = 0;
  private shimmerWavePos = -0.5;
  private hoverEnergy = 0;
  private readonly trail: Vec2[] = [];

  public evaluate(ctx: EngineFrameContext, isHovered: boolean): DragonFramePose {
    const { elapsedSec, dtSec, timeline, pointer, heroExitProgress, config, isReducedMotion } = ctx;
    const segCount = Math.max(10, Math.min(24, config.dragon.segmentCount));

    // Advance smooth hover energy without jarring restart
    const targetHover = isHovered && config.dragon.interactive ? 1 : 0;
    const hoverRate = 1 - Math.exp(-Math.max(0.016, dtSec) * 4.5);
    this.hoverEnergy += (targetHover - this.hoverEnergy) * hoverRate;

    // Head shimmer pulse runs head -> tail during hover, Reunion, or Blessing
    if (!isReducedMotion) {
      if (this.hoverEnergy > 0.25 || timeline.reunionIntensity > 0.3 || timeline.blessingIntensity > 0.3) {
        this.shimmerWavePos += dtSec * 0.9;
        if (this.shimmerWavePos > 1.5) this.shimmerWavePos = -0.35;
      } else {
        this.shimmerWavePos = (elapsedSec * 0.22) % 1.8 - 0.3;
      }
    }

    // Master choreography path progress: gentle glide along closed spline
    // In static / reduced motion, pose gracefully at the iconic reference position (u = 0.42)
    const baseU = isReducedMotion ? 0.42 : (timeline.normalized + 0.42) % 1;

    // Reunion & Blessing lift head gracefully toward the Phoenix on the right
    const reunionPullX = timeline.reunionIntensity * 2.8 + timeline.blessingIntensity * 1.4;
    const reunionPullY = -timeline.reunionIntensity * 2.2 - timeline.blessingIntensity * 2.8;

    // Hero exit transition (§19): 40-70% Dragon rises gracefully into upper clouds
    const exitT = Math.min(1, Math.max(0, (heroExitProgress - 0.38) / 0.38));
    const exitShiftY = -exitT * 18;
    const exitShiftX = -exitT * 5;

    const waveAmp = isReducedMotion ? 0 : 1.35 * config.dragon.bodyWaveAmplitude;
    const waveFreq = 2.85;
    const phaseOffset = 0.46;

    // Evaluate head + trailing 12..20 segments along exact spline history
    const segments: DragonSegmentPose[] = [];
    const totalArcSpan = 0.27; // fraction of full closed spline occupied by dragon body

    for (let i = 0; i < segCount; i++) {
      const frac = i / (segCount - 1); // 0 = neck/head anchor, 1 = tail tip
      const sampleU = (baseU - frac * totalArcSpan + 1) % 1;
      const sample = this.path.sampleAt(sampleU);

      // Normal vector perpendicular to flight tangent
      const nx = -sample.ty;
      const ny = sample.tx;

      // Transverse serpentine wave increases smoothly from neck to mid-body then tapers
      const envelope = Math.sin(frac * Math.PI * 0.85 + 0.15);
      const wave = waveAmp * envelope * Math.sin(elapsedSec * waveFreq - i * phaseOffset);

      // Subtle hover lift near the front half
      const hoverLiftY = -this.hoverEnergy * 1.6 * (1 - frac * 0.7);

      // Combine & clamp safely away from left Content Safe Zone (keep x >= 44.5)
      const rawX = sample.x + nx * wave + reunionPullX * (1 - frac * 0.5) + exitShiftX;
      const rawY = sample.y + ny * wave + reunionPullY * (1 - frac * 0.45) + exitShiftY + hoverLiftY;
      const clampedX = Math.max(44.5, Math.min(73, rawX));
      const clampedY = Math.max(6, Math.min(48, rawY));

      // Radius taper: thick chest/torso -> slender sinuous Lý-Trần tail
      const radius =
        frac < 0.15
          ? 2.15 + frac * 3.0
          : Math.max(0.45, 2.6 * Math.pow(1 - (frac - 0.15) / 0.85, 0.82));

      // Scale shimmer intensity traveling down spine
      const distShimmer = Math.abs(frac - this.shimmerWavePos);
      const scaleShimmer = Math.max(0, 1 - distShimmer * 4.5);

      // Cloud diving: tail / lower-left segments smoothly dip into cloud mist around (46..51, 30..42)
      const cloudDist = Math.hypot(clampedX - 48.5, clampedY - 35.5);
      const cloudOpacity = Math.min(1, Math.max(0.32, (cloudDist - 2.5) / 8.5));

      segments.push({
        x: clampedX,
        y: clampedY,
        angleRad: sample.angleRad,
        radius,
        scaleShimmer,
        cloudOpacity,
      });
    }

    // Recompute exact inter-segment tangent angles so scales align seamlessly along deformed spine
    for (let i = 0; i < segments.length; i++) {
      const prev = segments[Math.max(0, i - 1)];
      const next = segments[Math.min(segments.length - 1, i + 1)];
      segments[i].angleRad = Math.atan2(prev.y - next.y, prev.x - next.x);
    }

    // Head subtle pointer awareness ONLY when pointer is in decorative right-half zone
    let targetHeadTilt = 0;
    if (config.dragon.interactive && pointer.isInsideHero && pointer.viewportX > 42 && !isReducedMotion) {
      const dx = pointer.viewportX - segments[0].x;
      const dy = pointer.viewportY - segments[0].y;
      const dist = Math.hypot(dx, dy);
      if (dist < 38) {
        const angleToCursor = Math.atan2(dy, Math.max(8, dx));
        targetHeadTilt = Math.max(-0.24, Math.min(0.24, angleToCursor * 0.45));
      }
    }
    // During Reunion, dragon head gazes warmly toward Phoenix on upper-right
    targetHeadTilt += timeline.reunionIntensity * -0.12 - this.hoverEnergy * 0.14;
    this.headTiltSmoothed += (targetHeadTilt - this.headTiltSmoothed) * (1 - Math.exp(-Math.max(0.016, dtSec) * 5));

    const head: DragonSegmentPose = {
      ...segments[0],
      angleRad: Math.max(-0.42, Math.min(0.38, segments[0].angleRad * 0.35 + this.headTiltSmoothed)),
    };

    // Bounded light trail behind dragon crest
    if (!isReducedMotion && config.quality !== 'low') {
      this.trail.unshift({ x: head.x - 1.5, y: head.y + 0.8 });
      if (this.trail.length > 14) this.trail.pop();
    }

    const isDivingCloud = segments.some((s) => s.cloudOpacity < 0.65);

    return {
      state: isDivingCloud && timeline.phase === 'return' ? 'DivingIntoCloud' : timeline.dragonState,
      head,
      segments,
      whiskerPhase: elapsedSec * 2.6 + timeline.windGust * 1.4,
      maneSwayDeg: isReducedMotion ? 0 : Math.sin(elapsedSec * 3.1) * 4.5 + timeline.windGust * 3,
      tailCurlDeg: isReducedMotion ? 0 : Math.sin(elapsedSec * 2.2 - 2.4) * 14,
      auraIntensity: Math.min(1, 0.25 + this.hoverEnergy * 0.45 + timeline.reunionIntensity * 0.4 + timeline.blessingIntensity * 0.5),
      lightTrailPoints: this.trail.slice(),
      isDivingCloud,
    };
  }
}
