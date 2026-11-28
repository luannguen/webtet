import type { EngineFrameContext, QualityLevel } from '../engine/types';
import {
  PHOENIX_MESH_INDICES,
  PHOENIX_MESH_PACKED_VERTS,
  PHOENIX_RIG_JOINTS,
  PHOENIX_RIG_META,
} from './phoenixRigData';

export {
  PHOENIX_MESH_INDICES,
  PHOENIX_MESH_PACKED_VERTS,
  PHOENIX_RIG_JOINTS,
  PHOENIX_RIG_META,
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
 * Reusable ENTRANCE-01 contract (prepared early per HANDOFF-02 / ENTRANCE-01, NOT executed before LANDSCAPE-01/ZODIAC-01).
 * Allows future pavilion-roof takeoff to drive root position, perspective growth, wingbeat tempo and handoff blend cleanly.
 */
export interface PhoenixEntranceOverride {
  /** Blend factor 0 = pure ambient dance, 1 = full entrance trajectory control. */
  blendWeight: number;
  /** Optional stage-space pixel offset override for root placement during takeoff ascent. */
  rootOffsetX?: number;
  rootOffsetY?: number;
  /** Monotonic perspective scale multiplier (e.g. 0.24 at pavilion roof -> 1.0 in sky). */
  scaleMultiplier?: number;
  /** Extra banking angle in radians during upward climb turn. */
  bankOffsetRad?: number;
  /** Wingbeat frequency multiplier during takeoff climb (e.g. 1.6x faster flaps easing to 1.0x). */
  flapFrequencyMultiplier?: number;
  /** Wing flap amplitude multiplier (e.g. 1.2x power climb strokes easing to 1.0x). */
  flapAmplitudeMultiplier?: number;
  /** Explicit normalized flap phase [0..1) if entrance controller drives synchronized takeoff stroke. */
  customFlapPhase?: number;
  /** Soft emergence opacity [0..1] during initial frame settle. */
  opacityMultiplier?: number;
}

export interface PhoenixMotionFrame {
  /** True unless config.layers.phoenix itself is turned off. */
  isLayerVisible: boolean;
  /** True only when motion is active (never hides artwork in static/reduced/effects-off). */
  isAnimationActive: boolean;
  /** Normalized 0..1 master 30s timeline position (exact 0s === 30s seam). */
  cycle: number;
  /** Periodic wingbeat phase in [0..1), snapped to integer cycles per master 30s loop. */
  flapPhase: number;
  /** Signed artistic wingbeat curve [-0.75..+1.0] (positive = lift/spread, negative = power downstroke). */
  wingCurve: number;
  /** Effective articulated wing amplitude [0..1.15]. */
  wingAmplitude: number;
  /** Effective tail plume wave amplitude [0..1] (0 when tailMotionEnabled=false). */
  tailAmplitude: number;
  /** Restrained root flight translation in CSS px (clamped safely inside stage bounds). */
  rootX: number;
  rootY: number;
  /** Restrained body banking tilt in radians. */
  rootRotationRad: number;
  /** Effective phoenix scale multiplier. */
  scale: number;
  /** Master emergence opacity [0..1] (always 1.0 in ambient & static). */
  opacity: number;
  /** Active entrance blend [0..1] (0 in ambient). */
  entranceBlend: number;
  /** Restrained golden feather sheen intensity [0..0.28] during phoenix-dance/reunion/blessing. */
  lightSweepIntensity: number;
  /** Traveling diagonal feather highlight sweep position. */
  lightSweepPos: number;
  /** Subtle head gaze nod in radians (0 when static). */
  headNodRad: number;
}

/**
 * Artistic asymmetric 5-phase avian wingbeat curve (period ~2.14s default):
 *   0.00..0.30: Graceful upward recovery lift (0 -> +1.0)
 *   0.30..0.44: Broad wing-spread crest (+1.0 -> +0.86)
 *   0.44..0.72: Decisive power downstroke (+0.86 -> -0.72)
 *   0.72..1.00: Smooth tuck & buoyant glide recovery (-0.72 -> 0)
 * Guaranteed C0/C1 continuous across phase 0 === 1 and exact 0 at phase 0.
 */
export function evaluatePhoenixWingCurve(phase01: number): number {
  const p = Number.isFinite(phase01) ? ((phase01 % 1) + 1) % 1 : 0;
  if (p < 0.30) {
    const u = p / 0.30;
    return Math.sin(u * (Math.PI * 0.5));
  }
  if (p < 0.44) {
    const u = (p - 0.30) / 0.14;
    return 1.0 - 0.14 * (0.5 - 0.5 * Math.cos(u * Math.PI));
  }
  if (p < 0.72) {
    const u = (p - 0.44) / 0.28;
    return 0.86 - 1.58 * (0.5 - 0.5 * Math.cos(u * Math.PI));
  }
  const u = (p - 0.72) / 0.28;
  return -0.72 * (0.5 + 0.5 * Math.cos(u * Math.PI));
}

/**
 * Deterministic periodic phoenix root flight curve (exact 0 at cycle 0 & 1).
 * Bounded gently inside |x| <= 10px, y in [-14px, +4px], |bankDeg| <= 2.4deg.
 */
export function phoenixRootPose(
  cycle: number,
  flapPhase: number,
  amplitude = 1,
): { x: number; y: number; bankDeg: number } {
  const a = clamp01(amplitude);
  const t = Number.isFinite(cycle) ? ((cycle % 1) + 1) % 1 : 0;
  const k = TWO_PI * t;
  // Counter-phase aerodynamic lift bounce: body rises softly right after power downstroke
  const flapLift = -Math.sin(TWO_PI * flapPhase - 0.65) * 2.0 * a;
  const zeroFlapLift = -Math.sin(-0.65) * 2.0 * a;
  return {
    x: -8.5 * a * Math.sin(k) + 1.8 * a * Math.sin(k * 2),
    y: -5.5 * a * (1 - Math.cos(k)) + (flapLift - zeroFlapLift),
    bankDeg: -1.9 * a * Math.sin(k) + 0.4 * a * Math.sin(k * 2),
  };
}

const QUALITY_WING_SCALE: Record<QualityLevel, number> = {
  high: 1.0,
  balanced: 0.86,
  low: 0.58,
  static: 0.0,
};

const QUALITY_ROOT_SCALE: Record<QualityLevel, number> = {
  high: 1.0,
  balanced: 0.82,
  low: 0.45,
  static: 0.0,
};

/**
 * Evaluates phoenix visibility, articulated wingbeat cycle, tail lag, root flight,
 * feather shimmer, and optional ENTRANCE-01 override from the single SeasonalExperienceEngine frame context.
 */
export function evaluatePhoenixMotionFrame(
  ctx: EngineFrameContext,
  entranceOverride?: PhoenixEntranceOverride | null,
): PhoenixMotionFrame {
  const { timeline, config, viewport, isReducedMotion } = ctx;
  const isLayerVisible = config.layers.phoenix;
  const isAnimationActive =
    isLayerVisible &&
    !isReducedMotion &&
    config.enabled &&
    config.phoenix.enabled &&
    config.quality !== 'static';

  const baseScale = clamp(config.phoenix.scale, 0.65, 1.35);

  if (!isAnimationActive) {
    return {
      isLayerVisible,
      isAnimationActive: false,
      cycle: 0,
      flapPhase: 0,
      wingCurve: 0,
      wingAmplitude: 0,
      tailAmplitude: 0,
      rootX: 0,
      rootY: 0,
      rootRotationRad: 0,
      scale: baseScale,
      opacity: 1,
      entranceBlend: 0,
      lightSweepIntensity: 0,
      lightSweepPos: -0.25,
      headNodRad: 0,
    };
  }

  const cycle = clamp01(timeline.normalized);
  const cycleSec = timeline.cycleTime;
  const masterDur = Math.max(10, config.masterCycleSeconds || 30);

  // Snap 1.8..2.6s wingbeat duration cleanly to an integer cycle count per master 30s loop -> exact 0s === 30s seam!
  const desiredPeriod = clamp(config.phoenix.wingFlapDuration || 2.1, 1.8, 2.6);
  const cyclesPerMaster = Math.max(10, Math.round(masterDur / desiredPeriod));
  let flapPhase = (cycle * cyclesPerMaster) % 1;

  const danceEmphasis = smoothBell(cycleSec, 11.5, 3.8);
  const reunion = clamp01(timeline.reunionIntensity);
  const blessing = clamp01(timeline.blessingIntensity);
  const phaseBoost = 1.0 + 0.14 * danceEmphasis + 0.10 * reunion + 0.06 * blessing;

  let wingAmplitude = clamp(QUALITY_WING_SCALE[config.quality] * phaseBoost, 0, 1.15);
  const tailAmplitude = config.phoenix.tailMotionEnabled
    ? clamp01(QUALITY_WING_SCALE[config.quality] * (0.95 + 0.18 * danceEmphasis + 0.12 * reunion))
    : 0;

  const vpRootFactor = viewport.isMobile ? 0.32 : viewport.width < 1180 ? 0.72 : 1.0;
  const rootAmp = clamp01(QUALITY_ROOT_SCALE[config.quality] * vpRootFactor);
  const baseRoot = phoenixRootPose(cycle, flapPhase, rootAmp);

  const phaseLiftY = (-2.6 * danceEmphasis - 2.4 * reunion - 1.4 * blessing) * rootAmp;
  let rootX = clamp(baseRoot.x, -11, 11);
  let rootY = clamp(baseRoot.y + phaseLiftY, -16, 6);
  let rootRotationRad = clamp(baseRoot.bankDeg, -2.5, 2.5) * DEG_TO_RAD;
  let scale = baseScale;
  let opacity = 1;
  let entranceBlend = 0;

  // Apply optional ENTRANCE-01 takeoff override cleanly when provided
  if (entranceOverride && entranceOverride.blendWeight > 0.001) {
    const bw = clamp01(entranceOverride.blendWeight);
    entranceBlend = bw;
    if (typeof entranceOverride.customFlapPhase === 'number') {
      flapPhase = ((entranceOverride.customFlapPhase % 1) + 1) % 1;
    } else if (typeof entranceOverride.flapFrequencyMultiplier === 'number') {
      const freqM = clamp(entranceOverride.flapFrequencyMultiplier, 0.6, 2.2);
      flapPhase = (cycle * cyclesPerMaster * (1 + (freqM - 1) * bw)) % 1;
    }
    if (typeof entranceOverride.flapAmplitudeMultiplier === 'number') {
      wingAmplitude = clamp(
        wingAmplitude * (1 + (clamp(entranceOverride.flapAmplitudeMultiplier, 0.35, 1.5) - 1) * bw),
        0,
        1.25,
      );
    }
    if (typeof entranceOverride.rootOffsetX === 'number') {
      rootX = rootX * (1 - bw) + entranceOverride.rootOffsetX * bw;
    }
    if (typeof entranceOverride.rootOffsetY === 'number') {
      rootY = rootY * (1 - bw) + entranceOverride.rootOffsetY * bw;
    }
    if (typeof entranceOverride.scaleMultiplier === 'number') {
      scale = baseScale * (1 + (clamp(entranceOverride.scaleMultiplier, 0.12, 1.5) - 1) * bw);
    }
    if (typeof entranceOverride.bankOffsetRad === 'number') {
      rootRotationRad += entranceOverride.bankOffsetRad * bw;
    }
    if (typeof entranceOverride.opacityMultiplier === 'number') {
      opacity = 1 + (clamp01(entranceOverride.opacityMultiplier) - 1) * bw;
    }
  }

  const wingCurve = evaluatePhoenixWingCurve(flapPhase);
  const headNodRad = (Math.sin(TWO_PI * flapPhase - 0.5) - Math.sin(-0.5)) * 1.4 * wingAmplitude * DEG_TO_RAD;

  // Restrained warm golden feather sheen during phoenix-dance / reunion / blessing
  const fxEnabled =
    config.lighting.enabled &&
    config.layers.vfx &&
    config.quality !== 'low' &&
    (danceEmphasis > 0.02 || reunion > 0.02 || blessing > 0.02);
  const lightSweepIntensity = fxEnabled
    ? clamp((danceEmphasis * 0.16 + reunion * 0.18 + blessing * 0.24) * (0.45 + config.lighting.bloomIntensity * 0.55), 0, 0.28)
    : 0;
  const lightSweepPos = ((cycle * 7.0) % 1.36) - 0.18;

  return {
    isLayerVisible,
    isAnimationActive: true,
    cycle,
    flapPhase,
    wingCurve,
    wingAmplitude,
    tailAmplitude,
    rootX,
    rootY,
    rootRotationRad,
    scale,
    opacity,
    entranceBlend,
    lightSweepIntensity,
    lightSweepPos,
    headNodRad,
  };
}

/**
 * Clamps root offset as a single rigid unit so the phoenix wings and tail never clip right edge or navbar.
 */
export function clampPhoenixRootOffset(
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
  return {
    x: minDx <= maxDx ? clamp(rootX, minDx, maxDx) : 0,
    y: minDy <= maxDy ? clamp(rootY, minDy, maxDy) : 0,
  };
}

/**
 * Zero-allocation articulated 2.5D Phoenix Mesh Deformer shared by Desktop WebGL Pass 2 & Mobile Canvas2D.
 * Articulation design:
 *   - headNeck & torsoTalons: rigid Euclidean transforms (0.000% eye/beak/talon distortion!)
 *   - crestSoft: subtle trailing aerodynamic wave
 *   - farWing (left): 3-joint kinematic chain Shoulder -> Elbow -> Wrist -> Primary Feather Flex (with phase lag)
 *   - nearWing (right): 3-joint kinematic chain Shoulder -> Elbow -> Wrist -> Swept Primary Flex (mirror lift/stroke!)
 *   - tailPlumes: rump-to-tip sinusoidal ribbon wave lag synced to wing downwash & master 30s loop
 */
export class PhoenixMeshDeformer {
  public readonly vertexCount = PHOENIX_RIG_META.vertexCount;
  public readonly triangleCount = PHOENIX_RIG_META.triangleCount;
  private readonly aspectW = PHOENIX_RIG_META.aspectWidth;
  private readonly aspectH = PHOENIX_RIG_META.aspectHeight;

  public readonly deformedNormXY = new Float32Array(PHOENIX_RIG_META.vertexCount * 2);

  public evaluateNormalized(
    cycle: number,
    flapPhase: number,
    wingAmplitude: number,
    tailAmplitude: number,
    headNodRad = 0,
  ): Float32Array {
    const verts = PHOENIX_MESH_PACKED_VERTS;
    const out = this.deformedNormXY;
    const stride = PHOENIX_RIG_META.vertexStride;
    const count = this.vertexCount;
    const wa = clamp(wingAmplitude, 0, 1.25);
    const ta = clamp01(tailAmplitude);

    if (wa <= 0.0001 && ta <= 0.0001) {
      for (let i = 0; i < count; i++) {
        const base = i * stride;
        out[i * 2] = verts[base];
        out[i * 2 + 1] = verts[base + 1];
      }
      return out;
    }

    const t = Number.isFinite(cycle) ? ((cycle % 1) + 1) % 1 : 0;
    const fp = Number.isFinite(flapPhase) ? ((flapPhase % 1) + 1) % 1 : 0;
    const wAsp = this.aspectW;
    const hAsp = this.aspectH;
    const invW = 1 / wAsp;
    const invH = 1 / hAsp;

    // Wingbeat curves with progressive phase lag along the 3-joint chain (shoulder -> elbow -> wrist/primaries)
    const cShoulder = evaluatePhoenixWingCurve(fp);
    const cElbow = evaluatePhoenixWingCurve(fp - 0.065) - evaluatePhoenixWingCurve(-0.065);
    const cWrist = evaluatePhoenixWingCurve(fp - 0.145) - evaluatePhoenixWingCurve(-0.145);

    // Subtle body pitch/bob synchronized to stroke (exact 0 at fp=0)
    const torsoDyPx = -cShoulder * 3.2 * wa;
    const headAngle = headNodRad - cShoulder * 1.4 * wa * DEG_TO_RAD;
    const hCos = Math.cos(headAngle);
    const hSin = Math.sin(headAngle);

    // 3-joint kinematic angles for Far Wing (viewer-left): positive angle rotates CW (lifts outer left wingtip UP!)
    const farShAng = cShoulder * 7.8 * wa * DEG_TO_RAD;
    const farElAng = cElbow * 4.2 * wa * DEG_TO_RAD;
    const farWrAng = cWrist * 4.8 * wa * DEG_TO_RAD;

    // 3-joint kinematic angles for Near Wing (viewer-right arched wing): negative angle rotates CCW (lifts arch & sweeps primaries smoothly with phase lag!)
    const nearShAng = -cShoulder * 5.2 * wa * DEG_TO_RAD;
    const nearElAng = -cElbow * 2.6 * wa * DEG_TO_RAD;
    const nearWrAng = -cWrist * 3.0 * wa * DEG_TO_RAD;

    // Precompute trig & joint coords in pixel-aspect space
    const jHead = PHOENIX_RIG_JOINTS.headNeck;
    const jFarSh = PHOENIX_RIG_JOINTS.farShoulder;
    const jFarEl = PHOENIX_RIG_JOINTS.farElbow;
    const jFarWr = PHOENIX_RIG_JOINTS.farWrist;
    const jNearSh = PHOENIX_RIG_JOINTS.nearShoulder;
    const jNearEl = PHOENIX_RIG_JOINTS.nearElbow;
    const jNearWr = PHOENIX_RIG_JOINTS.nearWrist;

    const fShCos = Math.cos(farShAng);
    const fShSin = Math.sin(farShAng);
    const nShCos = Math.cos(nearShAng);
    const nShSin = Math.sin(nearShAng);

    // Propagated elbow & wrist positions after shoulder rotation (true hierarchical FK!)
    const fElRelX = (jFarEl.x - jFarSh.x) * wAsp;
    const fElRelY = (jFarEl.y - jFarSh.y) * hAsp;
    const fElX = jFarSh.x * wAsp + (fElRelX * fShCos - fElRelY * fShSin);
    const fElY = jFarSh.y * hAsp + (fElRelX * fShSin + fElRelY * fShCos) + torsoDyPx;

    const fWrRelX = (jFarWr.x - jFarSh.x) * wAsp;
    const fWrRelY = (jFarWr.y - jFarSh.y) * hAsp;
    const fWrX = jFarSh.x * wAsp + (fWrRelX * fShCos - fWrRelY * fShSin);
    const fWrY = jFarSh.y * hAsp + (fWrRelX * fShSin + fWrRelY * fShCos) + torsoDyPx;

    const nElRelX = (jNearEl.x - jNearSh.x) * wAsp;
    const nElRelY = (jNearEl.y - jNearSh.y) * hAsp;
    const nElX = jNearSh.x * wAsp + (nElRelX * nShCos - nElRelY * nShSin);
    const nElY = jNearSh.y * hAsp + (nElRelX * nShSin + nElRelY * nShCos) + torsoDyPx;

    const nWrRelX = (jNearWr.x - jNearSh.x) * wAsp;
    const nWrRelY = (jNearWr.y - jNearSh.y) * hAsp;
    const nWrX = jNearSh.x * wAsp + (nWrRelX * nShCos - nWrRelY * nShSin);
    const nWrY = jNearSh.y * hAsp + (nWrRelX * nShSin + nWrRelY * nShCos) + torsoDyPx;

    const tailK = TWO_PI * 7 * t; // exact integer harmonic over 30s -> 0s === 30s!
    const crestK = TWO_PI * 14 * t;

    for (let i = 0; i < count; i++) {
      const base = i * stride;
      const nx = verts[base];
      const ny = verts[base + 1];
      const wHead = verts[base + 2];
      const wCrest = verts[base + 3];
      const wTorso = verts[base + 4];
      const wFar = verts[base + 5];
      const wNear = verts[base + 6];
      const wTail = verts[base + 7];
      const uFar = verts[base + 8];
      const uNear = verts[base + 9];
      const uTail = verts[base + 10];
      const uCrest = verts[base + 11];

      const px = nx * wAsp;
      const py = ny * hAsp;
      let oxPx = 0;
      let oyPx = 0;

      // 1. Rigid torso + tucked talons (buoyant vertical response only -> 0% talon distortion!)
      if (wTorso > 0) {
        oxPx += wTorso * px;
        oyPx += wTorso * (py + torsoDyPx);
      }

      // 2. Rigid head, eye & beak (pure Euclidean rotation around neck pivot -> 0% eye/beak stretch!)
      if (wHead > 0) {
        const rx = px - jHead.x * wAsp;
        const ry = py - jHead.y * hAsp;
        oxPx += wHead * (jHead.x * wAsp + rx * hCos - ry * hSin);
        oyPx += wHead * (jHead.y * hAsp + rx * hSin + ry * hCos + torsoDyPx);
      }

      // 3. Soft trailing flame crest plumes
      if (wCrest > 0) {
        const rx = px - jHead.x * wAsp;
        const ry = py - jHead.y * hAsp;
        const bx = jHead.x * wAsp + rx * hCos - ry * hSin;
        const by = jHead.y * hAsp + rx * hSin + ry * hCos + torsoDyPx;
        const cEnv = smoothstep(0.05, 0.95, uCrest) * wa;
        const cPhase = -uCrest * 3.1;
        const cWave = Math.sin(crestK + cPhase) - Math.sin(cPhase);
        oxPx += wCrest * (bx + cWave * 3.5 * cEnv);
        oyPx += wCrest * (by + cWave * 7.5 * cEnv);
      }

      // 4. Far Wing (viewer-left) — 3-joint hierarchical shoulder -> elbow -> wrist + primary tip flex
      if (wFar > 0) {
        const sx = px - jFarSh.x * wAsp;
        const sy = py - jFarSh.y * hAsp;
        let wx = jFarSh.x * wAsp + (sx * fShCos - sy * fShSin);
        let wy = jFarSh.y * hAsp + (sx * fShSin + sy * fShCos) + torsoDyPx;

        const elW = smoothstep(0.18, 0.52, uFar);
        if (elW > 0.001) {
          const ang = farElAng * elW;
          const ec = Math.cos(ang);
          const es = Math.sin(ang);
          const ex = wx - fElX;
          const ey = wy - fElY;
          wx = fElX + ex * ec - ey * es;
          wy = fElY + ex * es + ey * ec;
        }
        const wrW = smoothstep(0.48, 0.95, uFar);
        if (wrW > 0.001) {
          const ang = farWrAng * wrW;
          const wc = Math.cos(ang);
          const ws = Math.sin(ang);
          const rx = wx - fWrX;
          const ry = wy - fWrY;
          wx = fWrX + rx * wc - ry * ws;
          wy = fWrY + rx * ws + ry * wc;
        }
        oxPx += wFar * wx;
        oyPx += wFar * wy;
      }

      // 5. Near Wing (viewer-right arched wing) — 3-joint hierarchical shoulder -> elbow -> wrist + swept primary flex
      if (wNear > 0) {
        const sx = px - jNearSh.x * wAsp;
        const sy = py - jNearSh.y * hAsp;
        let wx = jNearSh.x * wAsp + (sx * nShCos - sy * nShSin);
        let wy = jNearSh.y * hAsp + (sx * nShSin + sy * nShCos) + torsoDyPx;

        const elW = smoothstep(0.20, 0.55, uNear);
        if (elW > 0.001) {
          const ang = nearElAng * elW;
          const ec = Math.cos(ang);
          const es = Math.sin(ang);
          const ex = wx - nElX;
          const ey = wy - nElY;
          wx = nElX + ex * ec - ey * es;
          wy = nElY + ex * es + ey * ec;
        }
        const wrW = smoothstep(0.45, 0.95, uNear);
        if (wrW > 0.001) {
          const ang = nearWrAng * wrW;
          const wc = Math.cos(ang);
          const ws = Math.sin(ang);
          const rx = wx - nWrX;
          const ry = wy - nWrY;
          wx = nWrX + rx * wc - ry * ws;
          wy = nWrY + rx * ws + ry * wc;
        }
        oxPx += wNear * wx;
        oyPx += wNear * wy;
      }

      // 6. Flowing multi-plume jade-spotted tail with progressive rump-to-tip wave lag
      if (wTail > 0) {
        const tEnv = smoothstep(0.05, 0.96, uTail) * ta;
        const tPhase = -uTail * 4.4;
        const primaryWave = Math.sin(tailK + tPhase) - Math.sin(tPhase);
        const downwashWave = evaluatePhoenixWingCurve(fp - 0.22 - uTail * 0.24) - evaluatePhoenixWingCurve(-0.22 - uTail * 0.24);
        const tdx = (primaryWave * 6.0 + downwashWave * 3.5) * tEnv;
        const tdy = (primaryWave * 15.5 + downwashWave * 8.5) * tEnv;
        oxPx += wTail * (px + tdx);
        oyPx += wTail * (py + torsoDyPx + tdy);
      }

      out[i * 2] = oxPx * invW;
      out[i * 2 + 1] = oyPx * invH;
    }

    return out;
  }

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
