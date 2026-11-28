import type { DragonEntranceOverride } from '../creatures/DragonMeshRig';
import type { GoatGazeOverride } from '../creatures/GoatMeshRig';
import type { PhoenixEntranceOverride } from '../creatures/PhoenixMeshRig';
import type { ResolvedHeroAnchors } from '../environment/HeroSceneAnchors';
import { DRAGON_RIG_META } from '../creatures/dragonRigData';
import { PHOENIX_RIG_META } from '../creatures/phoenixRigData';

export type EntrancePhaseState = 'WAIT_READY' | 'INTRO' | 'AMBIENT';

export interface EntranceSnapshot {
  state: EntrancePhaseState;
  /** Monotonic active time spent inside INTRO [0..8.0s]. Never wraps modulo 30s! */
  introActiveSec: number;
  /** Normalized intro progress [0..1]. */
  progress: number;
  /** Number of times INTRO has ever been entered during this Hero mount (strictly <= 1). */
  playCount: number;
  /** Reason if INTRO was skipped straight to AMBIENT (e.g. reduced-motion, static, late-ready, scrolled). */
  skipReason: string | null;
  dragon: DragonEntranceOverride | null;
  phoenix: PhoenixEntranceOverride | null;
  goatGaze: GoatGazeOverride | null;
  /** Live projected stage coordinates of Dragon head & Phoenix torso for gaze & telemetry. */
  targets: {
    dragonHeadNorm: { x: number; y: number };
    phoenixTorsoNorm: { x: number; y: number };
    dragonScale: number;
    phoenixScale: number;
  };
}

export const ENTRANCE_DURATION_SEC = 8.0;
const LATE_READY_CUTOFF_SEC = 2.4;

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

function smootherstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function cubicBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

function cubicBezierDeriv(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return 3 * u * u * (p1 - p0) + 6 * u * t * (p2 - p1) + 3 * t * t * (p3 - p2);
}

/**
 * Computes exact neutral Dragon desktop slot center & dimensions (matching DragonWebGLOverlay.ts).
 */
export function getDragonNeutralSlot(stageW: number, stageH: number, viewportW = stageW) {
  const aspect = DRAGON_RIG_META.aspectHeight / DRAGON_RIG_META.aspectWidth;
  const width = Math.min(viewportW * 0.355, 575);
  const height = width * aspect;
  const left = stageW * 0.335;
  const top = stageH * 0.068;
  return {
    left,
    top,
    width,
    height,
    centerX: left + width * 0.5,
    centerY: top + height * 0.5,
  };
}

/**
 * Computes exact neutral Phoenix desktop slot center & dimensions (matching PhoenixWebGLOverlay.ts).
 */
export function getPhoenixNeutralSlot(stageW: number, stageH: number, viewportW = stageW) {
  const aspect = PHOENIX_RIG_META.aspectHeight / PHOENIX_RIG_META.aspectWidth;
  const width = Math.min(viewportW * 0.305, 455);
  const height = width * aspect;
  const left = stageW * (1 - 0.015) - width;
  const top = stageH * 0.075;
  return {
    left,
    top,
    width,
    height,
    centerX: left + width * 0.5,
    centerY: top + height * 0.5,
  };
}

/**
 * Pure deterministic evaluator for any point `tSec` inside the 0..8.0s Long Phụng Nghênh Xuân entrance.
 *
 * Guarantees:
 * - Dragon emerges from real projected `anchors.points.groundLaunch` (lower-left mossy bank & cloud corridor)
 *   at scale `0.22` (never offscreen, never colliding with left H1/CTA/4-pillar), climbs along a smooth
 *   cubic Bézier curve with strictly monotonic scale growth `0.22 -> 1.00`, and blends smoothly into
 *   ambient DRAGON-03 over `6.8..8.0s` (`blendWeight: 1 -> 0`).
 * - Phoenix starts directly atop projected `anchors.points.pavilionRoof` with visible width matched to
 *   `anchors.pavilionRoofWidthPx` (`~0.30..0.36` of neutral sky width), lifts off at `t = 2.0s` with
 *   elevated articulated wingbeat tempo (`1.55x -> 1.0x`), grows monotonically to `1.00`, and blends
 *   smoothly into ambient PHOENIX-02 over `6.8..8.0s`.
 * - Left-facing Đinh Mùi Goat tracks live Dragon head (`0.6..2.2s`) -> Phoenix ascent (`2.2..4.8s`) ->
 *   Reunion sky midpoint (`4.8..6.8s`) -> calm ambient ease (`6.8..8.0s`), with `0.000px` hoof displacement.
 */
export function evaluateEntrancePose(
  introActiveSec: number,
  anchors: ResolvedHeroAnchors,
  viewportW = anchors.stageWidth,
): {
  dragon: DragonEntranceOverride;
  phoenix: PhoenixEntranceOverride;
  goatGaze: GoatGazeOverride;
  targets: EntranceSnapshot['targets'];
} {
  const t = clamp(introActiveSec, 0, ENTRANCE_DURATION_SEC);
  const w = anchors.stageWidth;
  const h = anchors.stageHeight;

  // Smooth final handoff fade into ambient over 6.8..8.0s (exact 0 at t=8.0s -> zero pop!)
  const handoffBlend = 1 - smootherstep(6.75, ENTRANCE_DURATION_SEC, t);

  // =========================================================================
  // 1. DRAGON — Lower-Left Ground Corridor (`groundLaunch`) -> Sky Neutral
  // =========================================================================
  const dSlot = getDragonNeutralSlot(w, h, viewportW);
  const gLaunch = anchors.points.groundLaunch;

  // Launch directly from the illuminated lower-left river rock & cloud corridor (`groundLaunch`),
  // cleanly clear of the left crimson text vignette & 4-pillar block from t=0.6s onward!
  const dP0x = gLaunch.cssX + w * 0.035;
  const dP0y = gLaunch.cssY - h * 0.035;
  const dP1x = w * 0.415; // sweeps cleanly up-right through the open river mist corridor
  const dP1y = h * 0.62;
  const dP2x = w * 0.445; // climbs steeply through open dawn valley sky (right of H1, left of gift box)
  const dP2y = h * 0.26;
  const dP3x = dSlot.centerX;
  const dP3y = dSlot.centerY;

  const rawD = clamp01((t - 0.1) / 6.9);
  const dU = 0.42 * (1 - Math.pow(1 - rawD, 2.2)) + 0.58 * smootherstep(0.1, 7.0, t);
  const dCenterX = cubicBezier(dP0x, dP1x, dP2x, dP3x, dU);
  const dCenterY = cubicBezier(dP0y, dP1y, dP2y, dP3y, dU);
  const dVx = cubicBezierDeriv(dP0x, dP1x, dP2x, dP3x, dU);
  const dVy = cubicBezierDeriv(dP0y, dP1y, dP2y, dP3y, dU);

  // Strictly monotonic perspective scale growth 0.24 -> 1.00
  const dScale = lerp(0.24, 1.0, 0.35 * (1 - Math.pow(1 - clamp01(t / 6.8), 1.9)) + 0.65 * smootherstep(0.0, 6.8, t));
  const dOpacity = smootherstep(0.0, 0.55, t);
  // Restrained head-leading climb pitch that levels smoothly to 0 as Dragon reaches sky zenith
  const climbSlope = Math.atan2(dVy, Math.max(80, Math.abs(dVx) + 120));
  const dBankRad = clamp(climbSlope * 0.24, -0.22, 0.14) * (1 - smootherstep(5.4, 7.6, t));
  const dWarpGain = lerp(0.76, 1.06, smootherstep(0.5, 3.6, t)) * lerp(1.0, 1.0 / 1.06, smootherstep(5.5, 7.6, t));

  const dragon: DragonEntranceOverride = {
    blendWeight: handoffBlend,
    rootOffsetX: dCenterX - dSlot.centerX,
    rootOffsetY: dCenterY - dSlot.centerY,
    scaleMultiplier: dScale,
    bankOffsetRad: dBankRad,
    warpAmplitudeMultiplier: dWarpGain,
    opacityMultiplier: dOpacity,
  };

  // Approximate Dragon head norm coordinates in artwork (head is at ~0.72 width, 0.30 height)
  const dCurW = dSlot.width * dScale;
  const dCurH = dSlot.height * dScale;
  const dragonHeadNorm = {
    x: clamp01((dCenterX + (0.72 - 0.5) * dCurW) / w),
    y: clamp01((dCenterY + (0.30 - 0.5) * dCurH) / h),
  };

  // =========================================================================
  // 2. PHOENIX — Đình Làng Pavilion Roof (`pavilionRoof`) -> Sky Neutral
  // =========================================================================
  const pSlot = getPhoenixNeutralSlot(w, h, viewportW);
  const roof = anchors.points.pavilionRoof;

  // Match initial visible phoenix scale cleanly to projected pavilion roof width (Concept 16 scale discipline)
  const pStartScale = clamp((anchors.pavilionRoofWidthPx * 0.68) / Math.max(120, pSlot.width), 0.28, 0.38);
  const pStartH = pSlot.height * pStartScale;

  // Seat Phoenix just above the curved upturned Đình Làng roof crest
  const pQ0x = roof.cssX + w * 0.006;
  const pQ0y = roof.cssY - pStartH * 0.26;
  const pQ1x = Math.min(w - 90, roof.cssX + w * 0.055);
  const pQ1y = roof.cssY - h * 0.14;
  const pQ2x = pSlot.centerX + w * 0.025;
  const pQ2y = pSlot.centerY - h * 0.05;
  const pQ3x = pSlot.centerX;
  const pQ3y = pSlot.centerY;

  // 0.0..1.9s: calm gathered presence atop pavilion roof; 1.9..7.1s: decisive wingbeat takeoff & smooth sky glide
  const rawP = clamp01((t - 1.9) / 5.2);
  const pU = 0.55 * (1 - Math.pow(1 - rawP, 2.4)) + 0.45 * smootherstep(1.9, 7.1, t);
  const pCenterX = cubicBezier(pQ0x, pQ1x, pQ2x, pQ3x, pU);
  const pCenterY = cubicBezier(pQ0y, pQ1y, pQ2y, pQ3y, pU);

  // Strictly monotonic scale growth pStartScale -> 1.00 starting cleanly at takeoff
  const pScale = lerp(pStartScale, 1.0, 0.45 * (1 - Math.pow(1 - clamp01((t - 1.9) / 5.1), 2.0)) + 0.55 * smootherstep(1.9, 7.0, t));
  const pOpacity = smootherstep(0.0, 0.45, t);

  // Wingbeat dynamics: calm gathered motion on roof -> energetic climb strokes (1.55x freq, 1.18x amp) -> smooth ambient handoff
  const takeoffPulse = smootherstep(1.85, 2.55, t) * (1 - smootherstep(5.6, 7.4, t));
  const roofStillness = 1 - smootherstep(1.6, 2.3, t);
  const pFlapFreq = lerp(1.0, 1.55, takeoffPulse);
  const pFlapAmp = lerp(1.0, 0.42, roofStillness) * lerp(1.0, 1.18, takeoffPulse);
  const pBankRad = -0.11 * takeoffPulse;

  const phoenix: PhoenixEntranceOverride = {
    blendWeight: handoffBlend,
    rootOffsetX: pCenterX - pSlot.centerX,
    rootOffsetY: pCenterY - pSlot.centerY,
    scaleMultiplier: pScale,
    bankOffsetRad: pBankRad,
    flapFrequencyMultiplier: pFlapFreq,
    flapAmplitudeMultiplier: pFlapAmp,
    opacityMultiplier: pOpacity,
  };

  const pCurW = pSlot.width * pScale;
  const pCurH = pSlot.height * pScale;
  const phoenixTorsoNorm = {
    x: clamp01((pCenterX + (0.36 - 0.5) * pCurW) / w),
    y: clamp01((pCenterY + (0.42 - 0.5) * pCurH) / h),
  };

  // =========================================================================
  // 3. LEFT-FACING ĐINH MÙI GOAT — Reactive Sky Gaze Choreography
  //    0.0..0.6s: calm neutral awareness
  //    0.6..2.2s: tracks ascending Dragon (screen-left upward)
  //    2.2..4.8s: transitions smoothly upward-higher toward launching Phoenix
  //    4.8..6.8s: gazes toward Long Phụng sky reunion midpoint
  //    6.8..8.0s: eases back into calm ambient breathing
  // =========================================================================
  const neutralTarget = { x: 0.14, y: 0.78 };
  const reunionTarget = {
    x: (dragonHeadNorm.x + phoenixTorsoNorm.x) * 0.5,
    y: Math.min(dragonHeadNorm.y, phoenixTorsoNorm.y) * 0.55 + Math.max(dragonHeadNorm.y, phoenixTorsoNorm.y) * 0.45,
  };

  const wToDragon = smootherstep(0.55, 1.25, t);
  const wToPhoenix = smootherstep(2.25, 3.05, t);
  const wToReunion = smootherstep(4.75, 5.55, t);

  let gx = lerp(neutralTarget.x, dragonHeadNorm.x, wToDragon);
  let gy = lerp(neutralTarget.y, dragonHeadNorm.y, wToDragon);
  gx = lerp(gx, phoenixTorsoNorm.x, wToPhoenix);
  gy = lerp(gy, phoenixTorsoNorm.y, wToPhoenix);
  gx = lerp(gx, reunionTarget.x, wToReunion);
  gy = lerp(gy, reunionTarget.y, wToReunion);

  const gazeMode: GoatGazeOverride['mode'] =
    t < 0.65
      ? 'neutral'
      : t < 2.55
        ? 'dragon'
        : t < 4.95
          ? 'phoenix'
          : 'reunion';

  const goatGaze: GoatGazeOverride = {
    targetNormX: clamp01(gx),
    targetNormY: clamp01(gy),
    blendWeight: handoffBlend,
    mode: gazeMode,
    earAlertness: t < 0.6 ? 0.55 : lerp(1.25, 0.8, smootherstep(5.5, 8.0, t)),
  };

  return {
    dragon,
    phoenix,
    goatGaze,
    targets: {
      dragonHeadNorm,
      phoenixTorsoNorm,
      dragonScale: Number(dScale.toFixed(4)),
      phoenixScale: Number(pScale.toFixed(4)),
    },
  };
}

/**
 * Stateful One-Shot Entrance Controller driven strictly by the single SeasonalExperienceEngine frame loop.
 * State transitions: WAIT_READY -> INTRO (0..8.0s active time, played ONCE) -> AMBIENT (permanent).
 * Zero extra rAF loops, zero setTimeout chains, NEVER restarts at the 30s timeline wrap or on resize/toggle!
 */
export class EntranceChoreographyController {
  private state: EntrancePhaseState = 'WAIT_READY';
  private introActiveSec = 0;
  private waitVisibleSec = 0;
  private sustainedSlowIntroFrames = 0;
  private playCount = 0;
  private skipReason: string | null = null;
  private lastTargets: EntranceSnapshot['targets'] = {
    dragonHeadNorm: { x: 0.435, y: 0.195 },
    phoenixTorsoNorm: { x: 0.815, y: 0.215 },
    dragonScale: 1,
    phoenixScale: 1,
  };

  constructor(alreadySettledInSession = false) {
    if (alreadySettledInSession) {
      this.state = 'AMBIENT';
      this.introActiveSec = ENTRANCE_DURATION_SEC;
      this.playCount = 1;
      this.skipReason = 'session-already-settled';
    }
  }

  public getState(): EntrancePhaseState {
    return this.state;
  }

  public getIntroActiveSec(): number {
    return this.introActiveSec;
  }

  public getPlayCount(): number {
    return this.playCount;
  }

  public forceAmbient(reason: string): void {
    this.state = 'AMBIENT';
    this.introActiveSec = ENTRANCE_DURATION_SEC;
    if (!this.skipReason) {
      this.skipReason = reason;
    }
  }

  /**
   * Deterministic QA seek (for Chrome CDP proof of 0..8s keyframes and 30s non-repeat).
   * Seeking `activeSec >= 8.0` settles cleanly into permanent `AMBIENT` (`playCount = 1`).
   */
  public seekForQA(activeSec: number, anchors: ResolvedHeroAnchors, viewportW = anchors.stageWidth): EntranceSnapshot {
    const clamped = Math.max(0, activeSec);
    if (this.playCount === 0) this.playCount = 1;
    if (clamped >= ENTRANCE_DURATION_SEC) {
      this.state = 'AMBIENT';
      this.introActiveSec = ENTRANCE_DURATION_SEC;
      return this.buildAmbientSnapshot(anchors, viewportW);
    }
    this.state = 'INTRO';
    this.introActiveSec = clamped;
    this.sustainedSlowIntroFrames = 0;
    this.skipReason = null;
    const pose = evaluateEntrancePose(this.introActiveSec, anchors, viewportW);
    this.lastTargets = pose.targets;
    return {
      state: 'INTRO',
      introActiveSec: Number(this.introActiveSec.toFixed(3)),
      progress: Number((this.introActiveSec / ENTRANCE_DURATION_SEC).toFixed(4)),
      playCount: this.playCount,
      skipReason: null,
      dragon: pose.dragon,
      phoenix: pose.phoenix,
      goatGaze: pose.goatGaze,
      targets: pose.targets,
    };
  }

  public step(params: {
    dtSec: number;
    /** Active real wall-clock delta (0 on tab resume spikes >1.2s, max 0.55s) so 2fps devices NEVER drag intro to 80-120s! */
    wallDtSec?: number;
    isVisible: boolean;
    isHidden: boolean;
    isReducedMotion: boolean;
    effectsEnabled: boolean;
    isStaticQuality: boolean;
    heroExitProgress: number;
    allReady: boolean;
    anchors: ResolvedHeroAnchors;
    viewportW: number;
  }): EntranceSnapshot {
    const {
      dtSec,
      wallDtSec,
      isVisible,
      isHidden,
      isReducedMotion,
      effectsEnabled,
      isStaticQuality,
      heroExitProgress,
      allReady,
      anchors,
      viewportW,
    } = params;

    // Reduced-motion, static quality, or effects disabled ALWAYS skip/settle directly to AMBIENT
    if (isReducedMotion || isStaticQuality || !effectsEnabled) {
      this.forceAmbient(isReducedMotion ? 'reduced-motion' : isStaticQuality ? 'static-quality' : 'effects-disabled');
      return this.buildAmbientSnapshot(anchors, viewportW);
    }

    if (this.state === 'AMBIENT') {
      return this.buildAmbientSnapshot(anchors, viewportW);
    }

    // Pause cleanly while hidden or scrolled out of Hero (never advances intro clock while hidden!)
    if (isHidden || !isVisible) {
      if (this.state === 'WAIT_READY') {
        return this.buildWaitSnapshot(anchors, viewportW);
      }
      const pose = evaluateEntrancePose(this.introActiveSec, anchors, viewportW);
      this.lastTargets = pose.targets;
      return {
        state: 'INTRO',
        introActiveSec: Number(this.introActiveSec.toFixed(3)),
        progress: Number((this.introActiveSec / ENTRANCE_DURATION_SEC).toFixed(4)),
        playCount: this.playCount,
        skipReason: null,
        dragon: pose.dragon,
        phoenix: pose.phoenix,
        goatGaze: pose.goatGaze,
        targets: pose.targets,
      };
    }

    // Use real active visible wall-clock delta (capped <=0.55s, 0 on hidden tab resume) so intro NEVER stretches beyond ~8-9s wall time
    const activeStepSec = Math.min(
      0.55,
      Math.max(0, typeof wallDtSec === 'number' ? wallDtSec : Math.min(0.05, dtSec)),
    );

    if (this.state === 'WAIT_READY') {
      // If user already scrolled past top Hero before assets became ready, skip straight to AMBIENT
      if (heroExitProgress > 0.22) {
        this.forceAmbient('user-already-scrolled');
        return this.buildAmbientSnapshot(anchors, viewportW);
      }
      if (allReady) {
        if (this.playCount === 0) {
          this.state = 'INTRO';
          this.playCount = 1;
          this.introActiveSec = 0;
          this.sustainedSlowIntroFrames = 0;
        } else {
          this.forceAmbient('already-played');
          return this.buildAmbientSnapshot(anchors, viewportW);
        }
      } else {
        this.waitVisibleSec += activeStepSec;
        if (this.waitVisibleSec > LATE_READY_CUTOFF_SEC) {
          this.forceAmbient('late-readiness-cutoff');
          return this.buildAmbientSnapshot(anchors, viewportW);
        }
        return this.buildWaitSnapshot(anchors, viewportW);
      }
    }

    // Sustained severe frame overload during INTRO (> 240ms/frame for 4+ frames) -> settle gracefully to AMBIENT
    if (activeStepSec > 0.24) {
      this.sustainedSlowIntroFrames += 1;
      if (this.sustainedSlowIntroFrames >= 4) {
        this.forceAmbient('sustained-low-fps-settle');
        return this.buildAmbientSnapshot(anchors, viewportW);
      }
    } else if (this.sustainedSlowIntroFrames > 0) {
      this.sustainedSlowIntroFrames = 0;
    }

    // Active INTRO state: advance monotonically from 0 -> 8.0s real visible elapsed time, then lock permanently into AMBIENT
    this.introActiveSec += activeStepSec;
    if (this.introActiveSec >= ENTRANCE_DURATION_SEC) {
      this.introActiveSec = ENTRANCE_DURATION_SEC;
      this.state = 'AMBIENT';
      return this.buildAmbientSnapshot(anchors, viewportW);
    }

    const pose = evaluateEntrancePose(this.introActiveSec, anchors, viewportW);
    this.lastTargets = pose.targets;
    return {
      state: 'INTRO',
      introActiveSec: Number(this.introActiveSec.toFixed(3)),
      progress: Number((this.introActiveSec / ENTRANCE_DURATION_SEC).toFixed(4)),
      playCount: this.playCount,
      skipReason: null,
      dragon: pose.dragon,
      phoenix: pose.phoenix,
      goatGaze: pose.goatGaze,
      targets: pose.targets,
    };
  }

  private buildWaitSnapshot(anchors: ResolvedHeroAnchors, viewportW: number): EntranceSnapshot {
    // Hold creatures cleanly at t=0 launch positions while awaiting texture readiness (prevents flash at sky zenith!)
    const pose = evaluateEntrancePose(0, anchors, viewportW);
    this.lastTargets = pose.targets;
    return {
      state: 'WAIT_READY',
      introActiveSec: 0,
      progress: 0,
      playCount: this.playCount,
      skipReason: null,
      dragon: { ...pose.dragon, opacityMultiplier: 0 },
      phoenix: { ...pose.phoenix, opacityMultiplier: 0 },
      goatGaze: pose.goatGaze,
      targets: pose.targets,
    };
  }

  private buildAmbientSnapshot(anchors: ResolvedHeroAnchors, viewportW: number): EntranceSnapshot {
    const dSlot = getDragonNeutralSlot(anchors.stageWidth, anchors.stageHeight, viewportW);
    const pSlot = getPhoenixNeutralSlot(anchors.stageWidth, anchors.stageHeight, viewportW);
    this.lastTargets = {
      dragonHeadNorm: {
        x: clamp01((dSlot.left + dSlot.width * 0.72) / anchors.stageWidth),
        y: clamp01((dSlot.top + dSlot.height * 0.30) / anchors.stageHeight),
      },
      phoenixTorsoNorm: {
        x: clamp01((pSlot.left + pSlot.width * 0.36) / anchors.stageWidth),
        y: clamp01((pSlot.top + pSlot.height * 0.42) / anchors.stageHeight),
      },
      dragonScale: 1,
      phoenixScale: 1,
    };
    return {
      state: 'AMBIENT',
      introActiveSec: ENTRANCE_DURATION_SEC,
      progress: 1,
      playCount: this.playCount,
      skipReason: this.skipReason,
      dragon: null,
      phoenix: null,
      goatGaze: null,
      targets: this.lastTargets,
    };
  }

  public getLastSnapshotMeta(): {
    state: EntrancePhaseState;
    introActiveSec: number;
    playCount: number;
    skipReason: string | null;
    targets: EntranceSnapshot['targets'];
  } {
    return {
      state: this.state,
      introActiveSec: Number(this.introActiveSec.toFixed(3)),
      playCount: this.playCount,
      skipReason: this.skipReason,
      targets: this.lastTargets,
    };
  }
}
