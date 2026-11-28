import type { EngineFrameContext, QualityLevel } from '../engine/types';
import {
  DRAGON_MESH_INDICES,
  DRAGON_MESH_PACKED_VERTS,
  DRAGON_RIG_ANCHORS,
  DRAGON_RIG_META,
  type DragonRigAnchorKey,
} from './dragonRigData';

export {
  DRAGON_MESH_INDICES,
  DRAGON_MESH_PACKED_VERTS,
  DRAGON_RIG_ANCHORS,
  DRAGON_RIG_META,
};

const TWO_PI = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

function smoothBell(t: number, center: number, halfWidth: number): number {
  const d = Math.abs(t - center) / halfWidth;
  if (d >= 1) return 0;
  const x = 1 - d * d;
  return x * x;
}

/**
 * Deterministic periodic body-warp kernel adapted directly from tools/dragon-motion-reference.mjs.
 * Normalized art coords: u=0 head -> u=1 tail, dx fraction of art width, dy fraction of art height.
 * Guarantees exact rest pose and C-infinity loop seam at cycle = 0 and cycle = 1.
 */
export function dragonWarpOffset(
  u: number,
  weight: number,
  cycle: number,
  amplitude = 1,
): { dx: number; dy: number } {
  const s = clamp01(u);
  const w = clamp01(weight);
  const a = clamp01(amplitude);
  const t = Number.isFinite(cycle) ? ((cycle % 1) + 1) % 1 : 0;
  const phase = -TWO_PI * 1.2 * s;
  const wave = Math.sin(TWO_PI * 5 * t + phase) - Math.sin(phase);
  const envelope = (0.18 + 0.82 * Math.sin((s * Math.PI) / 2)) * w * a;
  return {
    dx: 0.004 * envelope * wave,
    dy: 0.026 * envelope * wave,
  };
}

/**
 * Deterministic periodic root flight pose (CSS px drift + tilt deg), separate from body warp.
 * Strictly bounded: |x| <= 12px, y in [-18px, 0], |rotationDeg| <= 1.2 deg; exact 0 at cycle 0 & 1.
 */
export function dragonRootPose(
  cycle: number,
  amplitude = 1,
): { x: number; y: number; rotationDeg: number } {
  const a = clamp01(amplitude);
  const t = Number.isFinite(cycle) ? ((cycle % 1) + 1) % 1 : 0;
  const k = TWO_PI * t;
  return {
    x: 12 * a * Math.sin(k),
    y: 9 * a * (Math.cos(k) - 1),
    rotationDeg: 1.2 * a * Math.sin(k),
  };
}

export interface DragonEntranceOverride {
  /** Blend factor 0 = pure ambient DRAGON-03, 1 = full entrance trajectory control. */
  blendWeight: number;
  /** Stage-space pixel offset override from neutral dragon center during ground-corridor climb. */
  rootOffsetX?: number;
  rootOffsetY?: number;
  /** Monotonic perspective scale multiplier (e.g. 0.22 at lower-left ground launch -> 1.0 in sky). */
  scaleMultiplier?: number;
  /** Restrained climb heading/bank offset in radians during ascent. */
  bankOffsetRad?: number;
  /** Body wave amplitude multiplier during climb. */
  warpAmplitudeMultiplier?: number;
  /** Soft emergence opacity [0..1] over the first ~0.55s out of low auspicious clouds. */
  opacityMultiplier?: number;
}

export interface DragonMotionFrame {
  /** True unless the dragon layer toggle itself is explicitly turned off. */
  isLayerVisible: boolean;
  /** True only when motion is enabled (not static, not reduced motion, dragon animation enabled). */
  isAnimationActive: boolean;
  /** Normalized 0..1 master cycle position (0 when static/reduced). */
  cycle: number;
  /** Effective deformation amplitude [0..1] after quality & phase envelopes. */
  warpAmplitude: number;
  /** Root flight translation in CSS px (clamped separately to safe layout bounds). */
  rootX: number;
  rootY: number;
  /** Root tilt in radians (|deg| <= 1.2 ambient, wider during one-shot entrance climb). */
  rootRotationRad: number;
  /** User/editor dragon scale multiplier [0.65..1.35] * optional entrance perspective scale. */
  scale: number;
  /** Master emergence opacity [0..1] (always 1.0 in ambient & static). */
  opacity: number;
  /** Active entrance blend [0..1] (0 in ambient). */
  entranceBlend: number;
  /** Optional subtle masked light sweep intensity [0..0.28], active ONLY during reunion/blessing. */
  lightSweepIntensity: number;
  /** Traveling head->tail normalized sweep center. */
  lightSweepPos: number;
  /** Subtle head gaze pitch in radians (0 when static/non-interactive). */
  targetHeadPitchRad: number;
}

const QUALITY_WARP_SCALE: Record<QualityLevel, number> = {
  high: 1.0,
  balanced: 0.88,
  low: 0.52,
  static: 0.0,
};

const QUALITY_ROOT_SCALE: Record<QualityLevel, number> = {
  high: 1.0,
  balanced: 0.82,
  low: 0.45,
  static: 0.0,
};

/**
 * Evaluates dragon visibility, motion amplitude, root flight path, and masked scale light sweep
 * from the canonical SeasonalExperienceEngine frame context (single timeline, zero extra clock).
 */
export function evaluateDragonMotionFrame(
  ctx: EngineFrameContext,
  entranceOverride?: DragonEntranceOverride | null,
): DragonMotionFrame {
  const { timeline, config, pointer, viewport, isReducedMotion } = ctx;

  // Separate art layer visibility from animation enable so dragon NEVER vanishes in static/reduced mode.
  const isLayerVisible = config.layers.dragon;
  const isAnimationActive =
    isLayerVisible &&
    !isReducedMotion &&
    config.enabled &&
    config.dragon.enabled &&
    config.quality !== 'static';

  const baseScale = clamp(config.dragon.scale, 0.65, 1.35);

  if (!isAnimationActive) {
    return {
      isLayerVisible,
      isAnimationActive: false,
      cycle: 0,
      warpAmplitude: 0,
      rootX: 0,
      rootY: 0,
      rootRotationRad: 0,
      scale: baseScale,
      opacity: 1,
      entranceBlend: 0,
      lightSweepIntensity: 0,
      lightSweepPos: -0.25,
      targetHeadPitchRad: 0,
    };
  }

  const cycle = clamp01(timeline.normalized);
  const cycleSec = timeline.cycleTime;
  const userAmp = clamp(config.dragon.bodyWaveAmplitude, 0, 1.4);

  // Continuous periodic phase emphasis aligned to TimelineController's 7 phases (C1 smooth, exact at 0 & 30s)
  const riseEmphasis = smoothBell(cycleSec, 6.0, 3.6);
  const reunion = clamp01(timeline.reunionIntensity);
  const blessing = clamp01(timeline.blessingIntensity);
  const phaseWaveGain = 1.0 + 0.06 * riseEmphasis + 0.1 * reunion + 0.06 * blessing;

  // Keep warpAmplitude strictly within [0, 1] so kernel bounds (dx<=0.8%, dy<=5.2%) are never exceeded
  let warpAmplitude = clamp01(userAmp * QUALITY_WARP_SCALE[config.quality] * phaseWaveGain);

  // Root flight path scaled to viewport & quality, preserving exact neutral pose at t=0 and t=30s
  const vpRootFactor = viewport.isMobile ? 0.35 : viewport.width < 1180 ? 0.72 : 1.0;
  const rootAmp = clamp01(userAmp * QUALITY_ROOT_SCALE[config.quality] * vpRootFactor);
  const baseRoot = dragonRootPose(cycle, rootAmp);

  // Subtle rise/reunion lift clamped strictly within |rootX|<=12px, rootY in [-18px, 4px], |rot|<=1.2deg
  const phaseLiftY = (-2.4 * riseEmphasis - 2.2 * reunion - 1.5 * blessing) * rootAmp;
  let rootX = clamp(baseRoot.x, -12, 12);
  let rootY = clamp(baseRoot.y + phaseLiftY, -18, 4);
  let rootRotationRad = clamp(baseRoot.rotationDeg, -1.2, 1.2) * DEG_TO_RAD;
  let scale = baseScale;
  let opacity = 1;
  let entranceBlend = 0;

  if (entranceOverride && entranceOverride.blendWeight > 0.001) {
    const bw = clamp01(entranceOverride.blendWeight);
    entranceBlend = bw;
    if (typeof entranceOverride.rootOffsetX === 'number') {
      rootX = rootX * (1 - bw) + entranceOverride.rootOffsetX * bw;
    }
    if (typeof entranceOverride.rootOffsetY === 'number') {
      rootY = rootY * (1 - bw) + entranceOverride.rootOffsetY * bw;
    }
    if (typeof entranceOverride.scaleMultiplier === 'number') {
      scale = baseScale * (1 + (clamp(entranceOverride.scaleMultiplier, 0.14, 1.35) - 1) * bw);
    }
    if (typeof entranceOverride.bankOffsetRad === 'number') {
      rootRotationRad += entranceOverride.bankOffsetRad * bw;
    }
    if (typeof entranceOverride.warpAmplitudeMultiplier === 'number') {
      warpAmplitude = clamp01(
        warpAmplitude * (1 + (clamp(entranceOverride.warpAmplitudeMultiplier, 0.4, 1.3) - 1) * bw),
      );
    }
    if (typeof entranceOverride.opacityMultiplier === 'number') {
      opacity = 1 + (clamp01(entranceOverride.opacityMultiplier) - 1) * bw;
    }
  }

  // Optional subtle head awareness when pointer is inside Hero decorative zone (<= +-1.4 deg)
  let targetHeadPitchRad = (-0.8 * reunion - 0.5 * blessing) * rootAmp * DEG_TO_RAD;
  if (config.dragon.interactive && pointer.isInsideHero && !viewport.isMobile && pointer.viewportX > 36) {
    targetHeadPitchRad += clamp(pointer.normalizedY * 0.022, -0.024, 0.024);
  }
  targetHeadPitchRad = clamp(targetHeadPitchRad, -0.032, 0.032);

  // Restrained golden scale light sweep active ONLY during reunion (17-22s) and blessing (22-25s)
  const fxEnabled =
    config.lighting.enabled &&
    config.layers.vfx &&
    config.quality !== 'low' &&
    (reunion > 0.01 || blessing > 0.01);
  const sweepStrength = fxEnabled
    ? clamp((reunion * 0.17 + blessing * 0.25) * (0.45 + config.lighting.bloomIntensity * 0.55), 0, 0.28)
    : 0;
  const sweepPos = ((cycle * 6.0) % 1.36) - 0.18;

  return {
    isLayerVisible,
    isAnimationActive: true,
    cycle,
    warpAmplitude,
    rootX,
    rootY,
    rootRotationRad,
    scale,
    opacity,
    entranceBlend,
    lightSweepIntensity: sweepStrength,
    lightSweepPos: sweepPos,
    targetHeadPitchRad,
  };
}

/**
 * Clamps the whole root offset as a single rigid unit so the dragon's entire bounding box
 * stays outside navbar and left headline/CTA safe zones across all desktop/mobile viewports.
 */
export function clampDragonRootOffset(
  rootX: number,
  rootY: number,
  baseLeft: number,
  baseTop: number,
  baseWidth: number,
  baseHeight: number,
  minLeftPx: number,
  minTopPx: number,
  maxRightPx: number,
  maxBottomPx: number,
): { x: number; y: number } {
  const minDx = minLeftPx - baseLeft;
  const maxDx = maxRightPx - (baseLeft + baseWidth);
  const minDy = minTopPx - baseTop;
  const maxDy = maxBottomPx - (baseTop + baseHeight);

  const clampedX = minDx <= maxDx ? clamp(rootX, minDx, maxDx) : 0;
  const clampedY = minDy <= maxDy ? clamp(rootY, minDy, maxDy) : 0;
  return { x: clampedX, y: clampedY };
}

interface JointTransform {
  px: number;
  py: number;
  dx: number;
  dy: number;
  cos: number;
  sin: number;
}

/**
 * Zero-allocation precomputed 2.5D mesh deformer shared by Desktop WebGL & Mobile Canvas2D.
 * Preserves rigid head/antlers/muzzle/claws while smoothly undulating neck, torso, mane, and tail.
 */
export class DragonMeshDeformer {
  public readonly vertexCount = DRAGON_RIG_META.vertexCount;
  public readonly triangleCount = DRAGON_RIG_META.triangleCount;
  private readonly aspectW = DRAGON_RIG_META.aspectWidth;
  private readonly aspectH = DRAGON_RIG_META.aspectHeight;

  private readonly xfHead: JointTransform = { px: 0, py: 0, dx: 0, dy: 0, cos: 1, sin: 0 };
  private readonly xfMane: JointTransform = { px: 0, py: 0, dx: 0, dy: 0, cos: 1, sin: 0 };
  private readonly xfFL: JointTransform = { px: 0, py: 0, dx: 0, dy: 0, cos: 1, sin: 0 };
  private readonly xfFR: JointTransform = { px: 0, py: 0, dx: 0, dy: 0, cos: 1, sin: 0 };
  private readonly xfHL: JointTransform = { px: 0, py: 0, dx: 0, dy: 0, cos: 1, sin: 0 };
  private readonly xfHR: JointTransform = { px: 0, py: 0, dx: 0, dy: 0, cos: 1, sin: 0 };

  /** Reusable normalized [0..1] deformed xy scratch buffer (vertexCount * 2). */
  public readonly deformedNormXY = new Float32Array(DRAGON_RIG_META.vertexCount * 2);

  private smoothedHeadPitchRad = 0;

  private computeAnchor(
    out: JointTransform,
    key: DragonRigAnchorKey,
    weightScale: number,
    rotDegAmp: number,
    phaseShift: number,
    t: number,
    a: number,
    extraRad = 0,
  ): void {
    const anc = DRAGON_RIG_ANCHORS[key];
    const off = dragonWarpOffset(anc.u, weightScale, t, a);
    const k5 = TWO_PI * 5 * t;
    const angRad = rotDegAmp * DEG_TO_RAD * a * (Math.sin(k5 + phaseShift) - Math.sin(phaseShift)) + extraRad;
    out.px = anc.x;
    out.py = anc.y;
    out.dx = off.dx;
    out.dy = off.dy;
    out.cos = Math.cos(angRad);
    out.sin = Math.sin(angRad);
  }

  /**
   * Computes normalized deformed coordinates in [0..1] art space (zero allocations).
   * Writes directly into this.deformedNormXY.
   */
  public evaluateNormalized(
    cycle: number,
    amplitude: number,
    targetHeadPitchRad = 0,
    dtSec = 0,
  ): Float32Array {
    const verts = DRAGON_MESH_PACKED_VERTS;
    const out = this.deformedNormXY;
    const stride = DRAGON_RIG_META.vertexStride;
    const count = this.vertexCount;
    const a = clamp01(amplitude);

    if (a <= 0.0001) {
      this.smoothedHeadPitchRad = 0;
      for (let i = 0; i < count; i++) {
        const base = i * stride;
        out[i * 2] = verts[base];
        out[i * 2 + 1] = verts[base + 1];
      }
      return out;
    }

    // Smoothly damp subtle cursor/reunion head gaze (or snap immediately on deterministic seek dtSec === 0)
    if (dtSec > 0) {
      const rate = 1 - Math.exp(-Math.min(0.05, dtSec) * 6.5);
      this.smoothedHeadPitchRad += (targetHeadPitchRad - this.smoothedHeadPitchRad) * rate;
    } else {
      this.smoothedHeadPitchRad = targetHeadPitchRad;
    }

    const t = Number.isFinite(cycle) ? ((cycle % 1) + 1) % 1 : 0;
    const wAsp = this.aspectW;
    const hAsp = this.aspectH;
    const invW = 1 / wAsp;
    const invH = 1 / hAsp;

    this.computeAnchor(this.xfHead, 'headCore', 0.22, -1.5, 0.15, t, a, this.smoothedHeadPitchRad);
    this.computeAnchor(this.xfMane, 'rearManeSoft', 0.4, 2.0, -0.45, t, a);
    this.computeAnchor(this.xfFL, 'frontLeftLimb', 0.68, 2.2, -1.25, t, a);
    this.computeAnchor(this.xfFR, 'frontRightLimb', 0.64, -1.9, -1.05, t, a);
    this.computeAnchor(this.xfHL, 'hindLeftLimb', 0.82, 2.4, -2.55, t, a);
    this.computeAnchor(this.xfHR, 'hindRightLimb', 0.72, 1.5, -1.85, t, a);

    const hHead = this.xfHead;
    const hMane = this.xfMane;
    const hFL = this.xfFL;
    const hFR = this.xfFR;
    const hHL = this.xfHL;
    const hHR = this.xfHR;

    for (let i = 0; i < count; i++) {
      const base = i * stride;
      const nx = verts[base];
      const ny = verts[base + 1];
      const uSpine = verts[base + 3];
      const wHead = verts[base + 5];
      const wMane = verts[base + 6];
      const wFL = verts[base + 7];
      const wFR = verts[base + 8];
      const wHL = verts[base + 9];
      const wHR = verts[base + 10];

      const specialSum = wHead + wMane + wFL + wFR + wHL + wHR;
      const wSp = specialSum < 1 ? 1 - specialSum : 0;

      let ox = 0;
      let oy = 0;

      if (wSp > 0) {
        const neckGain = 0.28 + 0.72 * Math.min(1, uSpine / 0.16);
        const sOff = dragonWarpOffset(uSpine, 1, t, a);
        ox += wSp * (nx + sOff.dx * neckGain);
        oy += wSp * (ny + sOff.dy * neckGain);
      }

      if (wHead > 0) {
        const rx = (nx - hHead.px) * wAsp;
        const ry = (ny - hHead.py) * hAsp;
        ox += wHead * (hHead.px + (rx * hHead.cos - ry * hHead.sin) * invW + hHead.dx);
        oy += wHead * (hHead.py + (rx * hHead.sin + ry * hHead.cos) * invH + hHead.dy);
      }
      if (wMane > 0) {
        const rx = (nx - hMane.px) * wAsp;
        const ry = (ny - hMane.py) * hAsp;
        ox += wMane * (hMane.px + (rx * hMane.cos - ry * hMane.sin) * invW + hMane.dx);
        oy += wMane * (hMane.py + (rx * hMane.sin + ry * hMane.cos) * invH + hMane.dy);
      }
      if (wFL > 0) {
        const rx = (nx - hFL.px) * wAsp;
        const ry = (ny - hFL.py) * hAsp;
        ox += wFL * (hFL.px + (rx * hFL.cos - ry * hFL.sin) * invW + hFL.dx);
        oy += wFL * (hFL.py + (rx * hFL.sin + ry * hFL.cos) * invH + hFL.dy);
      }
      if (wFR > 0) {
        const rx = (nx - hFR.px) * wAsp;
        const ry = (ny - hFR.py) * hAsp;
        ox += wFR * (hFR.px + (rx * hFR.cos - ry * hFR.sin) * invW + hFR.dx);
        oy += wFR * (hFR.py + (rx * hFR.sin + ry * hFR.cos) * invH + hFR.dy);
      }
      if (wHL > 0) {
        const rx = (nx - hHL.px) * wAsp;
        const ry = (ny - hHL.py) * hAsp;
        ox += wHL * (hHL.px + (rx * hHL.cos - ry * hHL.sin) * invW + hHL.dx);
        oy += wHL * (hHL.py + (rx * hHL.sin + ry * hHL.cos) * invH + hHL.dy);
      }
      if (wHR > 0) {
        const rx = (nx - hHR.px) * wAsp;
        const ry = (ny - hHR.py) * hAsp;
        ox += wHR * (hHR.px + (rx * hHR.cos - ry * hHR.sin) * invW + hHR.dx);
        oy += wHR * (hHR.py + (rx * hHR.sin + ry * hHR.cos) * invH + hHR.dy);
      }

      out[i * 2] = ox;
      out[i * 2 + 1] = oy;
    }

    return out;
  }

  /**
   * Projects normalized deformed vertices into Three.js orthographic pixel positions (Y-up canvas space).
   * Writes in-place into existing BufferAttribute position Float32Array (zero GC churn).
   */
  public writeOrthoPositions3D(
    outXYZ: Float32Array,
    stageHeightPx: number,
    leftPx: number,
    topPx: number,
    widthPx: number,
    heightPx: number,
    rootRotationRad: number,
  ): void {
    const norm = this.deformedNormXY;
    const count = this.vertexCount;
    const cx = leftPx + widthPx * 0.5;
    const cy = topPx + heightPx * 0.5;
    const cs = Math.cos(rootRotationRad);
    const sn = Math.sin(rootRotationRad);
    const hasRot = Math.abs(rootRotationRad) > 1e-5;

    for (let i = 0; i < count; i++) {
      let sx = leftPx + norm[i * 2] * widthPx;
      let sy = topPx + norm[i * 2 + 1] * heightPx;
      if (hasRot) {
        const dx = sx - cx;
        const dy = sy - cy;
        sx = cx + dx * cs - dy * sn;
        sy = cy + dx * sn + dy * cs;
      }
      const p3 = i * 3;
      outXYZ[p3] = sx;
      outXYZ[p3 + 1] = stageHeightPx - sy;
      outXYZ[p3 + 2] = 0;
    }
  }
}
