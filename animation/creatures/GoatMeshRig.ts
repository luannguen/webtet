import type { EngineFrameContext, QualityLevel } from '../engine/types';
import { GOAT_LEFT_CALIBRATION } from '../environment/HeroSceneAnchors';
import {
  GOAT_MESH_INDICES,
  GOAT_MESH_META,
  GOAT_MESH_PACKED_VERTS,
} from './GoatMeshData';

export {
  GOAT_MESH_INDICES,
  GOAT_MESH_META,
  GOAT_MESH_PACKED_VERTS,
};

const TWO_PI = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;

export const GOAT_PITCH_LIMITS_DEG = {
  min: -6,
  max: 22,
} as const;

export type GoatGazeMode = 'neutral' | 'dragon' | 'phoenix' | 'reunion' | 'manual';

/**
 * Reusable gaze contract shared between Stage D (`ZODIAC-01` ambient & QA checks)
 * and Stage E (`ENTRANCE-01` live Dragon/Phoenix ascent tracking).
 */
export interface GoatGazeOverride {
  /** Target point in normalized Hero stage coordinates [0..1]. */
  targetNormX: number;
  targetNormY: number;
  /** Blend factor 0 = pure ambient calm, 1 = full gaze tracking toward target. */
  blendWeight: number;
  /** Semantic label for telemetry & visual QA verification. */
  mode?: GoatGazeMode;
  /** Optional explicit ear alertness multiplier [0..1.5]. */
  earAlertness?: number;
}

export interface GoatMotionFrame {
  isLayerVisible: boolean;
  isAnimationActive: boolean;
  facing: 'screen-left';
  /** Target anatomical head pitch in degrees (clamped [-6, +22]; + lifts screen-left snout UPWARD). */
  targetHeadPitchDeg: number;
  targetHeadPitchRad: number;
  /** Subtle delayed ear flick target in radians. */
  targetEarFlickRad: number;
  /** Gentle 5.0s breathing phase [0..1) synchronized to the 30s master loop (exact 6 cycles). */
  breathPhase: number;
  /** Effective breathing displacement amplitude [0..1]. */
  breathAmplitude: number;
  /** Subtle calm eye blink closure [0..1] (0 = open, 1 = closed). */
  blinkAmount: number;
  gazeMode: GoatGazeMode;
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function smoothBell(t: number, center: number, halfWidth: number): number {
  const d = Math.abs(t - center) / halfWidth;
  if (d >= 1) return 0;
  const x = 1 - d * d;
  return x * x;
}

/**
 * Computes anatomical head-upward pitch angle (degrees) for a `facing=screen-left` mascot
 * looking from its eye position toward a live stage target (Dragon, Phoenix, or sky reunion).
 *
 * Sign convention in screen Y-down space:
 *   - Positive pitch (+deg) rotates the screen-left snout UPWARD toward the sky.
 *   - Clamped strictly within [-6°, +22°] so the mascot never twists backward or stretches its neck.
 */
export function computeGoatGazePitchDeg(
  eyeCssX: number,
  eyeCssY: number,
  targetCssX: number,
  targetCssY: number,
): number {
  const dx = targetCssX - eyeCssX;
  const dy = targetCssY - eyeCssY;
  // Screen-left forward projection: keep a natural minimum forward run even when Phoenix is nearly overhead.
  const leftDist = Math.max(0, -dx);
  const overheadBias = dx > 0 ? dx * 0.35 : 0;
  const effectiveRun = Math.max(150, leftDist * 0.86 + overheadBias + 125);
  const elevation = -dy; // positive when target is ABOVE goat eye

  const elevAngleDeg = Math.atan2(elevation, effectiveRun) * (180 / Math.PI);
  // Source art already has ~5.5° proud chin lift, so subtract subtle baseline and scale into natural gaze span.
  const pitchDeg = (elevAngleDeg - 6.0) * 0.44;
  return clamp(pitchDeg, GOAT_PITCH_LIMITS_DEG.min, GOAT_PITCH_LIMITS_DEG.max);
}

const QUALITY_BREATH_SCALE: Record<QualityLevel, number> = {
  high: 1.0,
  balanced: 0.85,
  low: 0.5,
  static: 0.0,
};

/**
 * Evaluates calm Đinh Mùi goat idle breathing, gentle eye blinks, subtle ear responsiveness,
 * and reactive upward sky gaze from the single SeasonalExperienceEngine frame context.
 */
export function evaluateGoatMotionFrame(
  ctx: EngineFrameContext,
  eyeCssX: number,
  eyeCssY: number,
  stageW: number,
  stageH: number,
  gazeOverride?: GoatGazeOverride | null,
): GoatMotionFrame {
  const { timeline, config, isReducedMotion } = ctx;
  const isLayerVisible = config.layers.landscape;
  const isAnimationActive =
    isLayerVisible &&
    !isReducedMotion &&
    config.enabled &&
    config.quality !== 'static';

  if (!isAnimationActive) {
    return {
      isLayerVisible,
      isAnimationActive: false,
      facing: 'screen-left',
      targetHeadPitchDeg: 0,
      targetHeadPitchRad: 0,
      targetEarFlickRad: 0,
      breathPhase: 0,
      breathAmplitude: 0,
      blinkAmount: 0,
      gazeMode: 'neutral',
    };
  }

  const cycle = clamp01(timeline.normalized);
  const cycleSec = timeline.cycleTime;
  const breathScale = QUALITY_BREATH_SCALE[config.quality];

  // 6 exact breathing cycles per 30s master timeline -> seamless 0s === 30s wrap!
  const breathPhase = (cycle * 6) % 1;

  // Calm ambient sky awareness synchronized with the 30s master cycle (zero frantic nodding)
  const dragonGlance = smoothBell(cycleSec, 6.2, 3.8);
  const phoenixGlance = smoothBell(cycleSec, 12.2, 3.6);
  const reunionGlance = clamp01(timeline.reunionIntensity);
  const ambientPitchDeg =
    1.2 * Math.sin(TWO_PI * breathPhase) * breathScale +
    (dragonGlance * 7.5 + phoenixGlance * 11.0 + reunionGlance * 10.5) * breathScale;

  let targetHeadPitchDeg = clamp(ambientPitchDeg, GOAT_PITCH_LIMITS_DEG.min, GOAT_PITCH_LIMITS_DEG.max);
  let gazeMode: GoatGazeMode =
    reunionGlance > 0.25
      ? 'reunion'
      : phoenixGlance > 0.28
        ? 'phoenix'
        : dragonGlance > 0.28
          ? 'dragon'
          : 'neutral';
  let earAlertness = 0.65 + 0.45 * Math.max(dragonGlance, phoenixGlance, reunionGlance);

  if (gazeOverride && gazeOverride.blendWeight > 0.001) {
    const bw = clamp01(gazeOverride.blendWeight);
    const overrideDeg = computeGoatGazePitchDeg(
      eyeCssX,
      eyeCssY,
      gazeOverride.targetNormX * stageW,
      gazeOverride.targetNormY * stageH,
    );
    targetHeadPitchDeg = clamp(
      targetHeadPitchDeg * (1 - bw) + overrideDeg * bw,
      GOAT_PITCH_LIMITS_DEG.min,
      GOAT_PITCH_LIMITS_DEG.max,
    );
    if (gazeOverride.mode) {
      gazeMode = gazeOverride.mode;
    }
    if (typeof gazeOverride.earAlertness === 'number') {
      earAlertness = clamp(gazeOverride.earAlertness, 0, 1.5);
    }
  }

  // Gentle organic ear micro-flick synchronized smoothly without jitter
  const earWave =
    Math.sin(TWO_PI * cycle * 5 - 0.5) * 1.4 +
    Math.sin(TWO_PI * cycle * 11 + 0.8) * 0.7;
  const targetEarFlickDeg = clamp(earWave * earAlertness * breathScale, -4.2, 4.2);

  // Natural brief blink (~0.18s) every ~5.0s (6 calm blinks per 30s loop)
  const blinkLocal = (cycleSec % 5.0);
  const blinkAmount =
    config.quality !== 'low' && blinkLocal >= 4.2 && blinkLocal <= 4.38
      ? Math.sin(((blinkLocal - 4.2) / 0.18) * Math.PI)
      : 0;

  return {
    isLayerVisible,
    isAnimationActive: true,
    facing: 'screen-left',
    targetHeadPitchDeg,
    targetHeadPitchRad: targetHeadPitchDeg * DEG_TO_RAD,
    targetEarFlickRad: targetEarFlickDeg * DEG_TO_RAD,
    breathPhase,
    breathAmplitude: breathScale,
    blinkAmount,
    gazeMode,
  };
}

/**
 * Zero-allocation 2.5D Goat Mesh Deformer built on the finalized `facing=screen-left` mesh (`410 verts, 692 tris`).
 *
 * Guarantees:
 *   1. All 4 legs and all 4 hooves (`ny >= 0.635`, all weights === 0.000) have EXACT `0.000 px` displacement.
 *   2. Rigid head, golden curled horns, snout, eye, and beard (`wHead === 1`) undergo pure Euclidean rotation
 *      around `neckPivot` -> `< 0.001%` geometric distortion!
 *   3. Smooth neck fur blend (`wNeck`) links rigid head cleanly to grounded shoulders without mesh tearing.
 *   4. Independent delayed ear flick (`wEar`) pivots cleanly on the transformed ear base.
 *   5. Gentle flank breathing (`wBreath`) adds life without shifting hooves or ground contact.
 */
export class GoatMeshDeformer {
  public readonly vertexCount = GOAT_MESH_META.vertexCount;
  public readonly triangleCount = GOAT_MESH_META.triangleCount;
  public readonly facing = GOAT_MESH_META.facing;
  private readonly aspectW = GOAT_MESH_META.aspectWidth;
  private readonly aspectH = GOAT_MESH_META.aspectHeight;

  /** Reusable normalized [0..1] deformed xy buffer (vertexCount * 2). */
  public readonly deformedNormXY = new Float32Array(GOAT_MESH_META.vertexCount * 2);

  private currentPitchRad = 0;
  private currentEarRad = 0;
  private prevPitchRad = 0;

  public getCurrentPitchDeg(): number {
    return this.currentPitchRad / DEG_TO_RAD;
  }

  public getCurrentEarDeg(): number {
    return this.currentEarRad / DEG_TO_RAD;
  }

  public resetSmoothing(pitchRad = 0, earRad = 0): void {
    this.currentPitchRad = pitchRad;
    this.prevPitchRad = pitchRad;
    this.currentEarRad = earRad;
  }

  /**
   * Computes deformed normalized [0..1] coordinates in-place (zero GC allocations).
   * Pass `dtSec === 0` for deterministic seek / unit test snap; positive `dtSec` applies ~240ms natural gaze lag.
   */
  public evaluateNormalized(
    targetHeadPitchRad: number,
    targetEarFlickRad: number,
    breathPhase: number,
    breathAmplitude: number,
    dtSec = 0,
  ): Float32Array {
    const verts = GOAT_MESH_PACKED_VERTS;
    const out = this.deformedNormXY;
    const stride = GOAT_MESH_META.vertexStride;
    const count = this.vertexCount;

    const clampedTargetPitch = clamp(
      targetHeadPitchRad,
      GOAT_PITCH_LIMITS_DEG.min * DEG_TO_RAD,
      GOAT_PITCH_LIMITS_DEG.max * DEG_TO_RAD,
    );
    const clampedTargetEar = clamp(targetEarFlickRad, -5.0 * DEG_TO_RAD, 5.0 * DEG_TO_RAD);

    if (dtSec > 0) {
      const dt = Math.min(0.05, dtSec);
      // Natural ~240ms damped gaze response (tau = 0.24s -> k = 4.15)
      const headAlpha = 1 - Math.exp(-dt * 4.15);
      this.prevPitchRad = this.currentPitchRad;
      this.currentPitchRad += (clampedTargetPitch - this.currentPitchRad) * headAlpha;

      // Subtle aerodynamic/muscular ear follow-through reacting to head velocity
      const pitchVel = (this.currentPitchRad - this.prevPitchRad) / Math.max(0.004, dt);
      const earWithLag = clamp(clampedTargetEar - pitchVel * 0.08, -5.0 * DEG_TO_RAD, 5.0 * DEG_TO_RAD);
      const earAlpha = 1 - Math.exp(-dt * 6.5);
      this.currentEarRad += (earWithLag - this.currentEarRad) * earAlpha;
    } else {
      this.currentPitchRad = clampedTargetPitch;
      this.prevPitchRad = clampedTargetPitch;
      this.currentEarRad = clampedTargetEar;
    }

    const pitchRad = this.currentPitchRad;
    const earRad = this.currentEarRad;
    const bAmp = clamp01(breathAmplitude);

    if (Math.abs(pitchRad) < 1e-6 && Math.abs(earRad) < 1e-6 && bAmp <= 1e-4) {
      for (let i = 0; i < count; i++) {
        const base = i * stride;
        out[i * 2] = verts[base];
        out[i * 2 + 1] = verts[base + 1];
      }
      return out;
    }

    const wAsp = this.aspectW;
    const hAsp = this.aspectH;
    const invW = 1 / wAsp;
    const invH = 1 / hAsp;

    const neckPxX = GOAT_LEFT_CALIBRATION.neckPivot.x * wAsp;
    const neckPxY = GOAT_LEFT_CALIBRATION.neckPivot.y * hAsp;
    const lowerPxX = GOAT_LEFT_CALIBRATION.lowerNeckPivot.x * wAsp;
    const lowerPxY = GOAT_LEFT_CALIBRATION.lowerNeckPivot.y * hAsp;
    const earBasePxX = GOAT_LEFT_CALIBRATION.earPivot.x * wAsp;
    const earBasePxY = GOAT_LEFT_CALIBRATION.earPivot.y * hAsp;

    // Gentle upward chin/neck stretch proportional to upward gaze (keeps throat silhouette smooth)
    const pitchNorm = pitchRad / (20 * DEG_TO_RAD);
    const neckLiftX = pitchNorm * 2.2;
    const neckLiftY = -pitchNorm * 3.8;

    const hCos = Math.cos(pitchRad);
    const hSin = Math.sin(pitchRad);

    // Transformed ear pivot after rigid head rotation around neckPivot
    const eRelX = earBasePxX - neckPxX;
    const eRelY = earBasePxY - neckPxY;
    const earPivotX = neckPxX + (eRelX * hCos - eRelY * hSin) + neckLiftX;
    const earPivotY = neckPxY + (eRelX * hSin + eRelY * hCos) + neckLiftY;
    const eCos = Math.cos(earRad);
    const eSin = Math.sin(earRad);

    // Breathing scalar in pixel-aspect space (~1.8px subtle chest/ribcage rise & expansion)
    const breathWave = Math.sin(TWO_PI * breathPhase) * bAmp;
    const breathExpandX = breathWave * 2.6;
    const breathExpandY = breathWave * 3.4;

    for (let i = 0; i < count; i++) {
      const base = i * stride;
      const nx = verts[base];
      const ny = verts[base + 1];
      const wHead = verts[base + 2];
      const wNeck = verts[base + 3];
      const wEar = verts[base + 4];
      const wBreath = verts[base + 5];
      const uNeck = verts[base + 6];

      // Fast path: all legs, hooves, lower belly & fixed tail base stay EXACTLY 0.000px displaced!
      if (wHead <= 0 && wNeck <= 0 && wEar <= 0 && wBreath <= 0) {
        out[i * 2] = nx;
        out[i * 2 + 1] = ny;
        continue;
      }

      const px = nx * wAsp;
      const py = ny * hAsp;

      const movingSum = wHead + wNeck + wEar;
      const wFixed = movingSum < 1 ? 1 - movingSum : 0;

      let oxPx = wFixed * px;
      let oyPx = wFixed * py;

      if (wHead > 0) {
        const rx = px - neckPxX;
        const ry = py - neckPxY;
        const hx = neckPxX + (rx * hCos - ry * hSin) + neckLiftX;
        const hy = neckPxY + (rx * hSin + ry * hCos) + neckLiftY;
        oxPx += wHead * hx;
        oyPx += wHead * hy;
      }

      if (wNeck > 0) {
        const tBend = smoothstep(0.05, 0.98, uNeck);
        const nAng = pitchRad * tBend * 0.78;
        const nc = Math.cos(nAng);
        const ns = Math.sin(nAng);
        const pivotX = lowerPxX + (neckPxX - lowerPxX) * tBend;
        const pivotY = lowerPxY + (neckPxY - lowerPxY) * tBend;
        const rx = px - pivotX;
        const ry = py - pivotY;
        const tx = pivotX + (rx * nc - ry * ns) + neckLiftX * tBend * 0.8;
        const ty = pivotY + (rx * ns + ry * nc) + neckLiftY * tBend * 0.8;
        oxPx += wNeck * tx;
        oyPx += wNeck * ty;
      }

      if (wEar > 0) {
        // First ride with rigid head rotation, then apply independent ear flick around earPivot!
        const rx = px - neckPxX;
        const ry = py - neckPxY;
        const hx = neckPxX + (rx * hCos - ry * hSin) + neckLiftX;
        const hy = neckPxY + (rx * hSin + ry * hCos) + neckLiftY;
        const ex = hx - earPivotX;
        const ey = hy - earPivotY;
        const fx = earPivotX + (ex * eCos - ey * eSin);
        const fy = earPivotY + (ex * eSin + ey * eCos);
        oxPx += wEar * fx;
        oyPx += wEar * fy;
      }

      if (wBreath > 0) {
        // Soft radial chest/ribcage breathing around torso core (0.55, 0.50)
        const bx = (nx - 0.55) * 1.4;
        const by = (ny - 0.50) * 1.6 - 0.35;
        oxPx += wBreath * bx * breathExpandX;
        oyPx += wBreath * by * breathExpandY;
      }

      out[i * 2] = oxPx * invW;
      out[i * 2 + 1] = oyPx * invH;
    }

    return out;
  }

  /**
   * Projects normalized deformed goat vertices into Three.js orthographic pixel positions (Y-up).
   * Writes in-place into existing BufferAttribute Float32Array (zero allocations).
   */
  public writeOrthoPositions3D(
    outXYZ: Float32Array,
    stageHeightPx: number,
    leftPx: number,
    topPx: number,
    widthPx: number,
    heightPx: number,
  ): void {
    const norm = this.deformedNormXY;
    const count = this.vertexCount;
    for (let i = 0; i < count; i++) {
      const sx = leftPx + norm[i * 2] * widthPx;
      const sy = topPx + norm[i * 2 + 1] * heightPx;
      const p3 = i * 3;
      outXYZ[p3] = sx;
      outXYZ[p3 + 1] = stageHeightPx - sy;
      outXYZ[p3 + 2] = 0;
    }
  }
}
