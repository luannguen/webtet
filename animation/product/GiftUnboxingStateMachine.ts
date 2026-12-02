export type UnboxingState = 'Closed' | 'HoverArmed' | 'Opening' | 'Opened' | 'Closing';

/**
 * Hero interaction policy (GIFT-HOVER-FOCUS-01, v2.6.3):
 * - `'click-only'` (authoritative Hero policy): hover / focus ONLY enlarges the closed gift preview
 *   around its calibrated drum contact pivot (`lidProgress === 0`, `targetOpen === 0`, zero dwell open).
 *   Explicit click / tap / Enter / Space opens & locks open, keeping enlarged scale through open &
 *   reverse-closing until the lid settles completely closed.
 * - `'hover-dwell'` (legacy optional mode, NOT used on Hero).
 */
export type UnboxingOpenPolicy = 'click-only' | 'hover-dwell';

export interface UnboxingSnapshot {
  state: UnboxingState;
  openPolicy: UnboxingOpenPolicy;
  /** Semantic target intent: 0 = closed, 1 = open */
  targetOpen: 0 | 1;
  /** Latest quantized/checkpoint progress (0..1); high-frequency 60fps updates use subscribeVisualProgress! */
  openProgress: number;
  isLockedOpen: boolean;
  isHovered: boolean;
  hasInteriorFocus: boolean;
  /** True when pointer hover or keyboard focus emphasizes the gift (NEVER opens lid in click-only mode!) */
  isPreviewFocused: boolean;
  /**
   * True when the gift MUST display at its enlarged focus scale:
   * - While Opening, Opened, or Closing (holds enlarged scale until lid settles completely closed!)
   * - While Closed AND (isHovered || hasInteriorFocus)
   */
  holdEnlarged: boolean;
  inspectedItemId: string | null;
  suppressHoverUntilLeave: boolean;
}

export interface UnboxingChoreographyPose {
  /** Normalized continuous progress 0..1 */
  progress: number;
  /** 0..1 brass clasp unlatching curve (0.00 -> 0.18) */
  claspRelease: number;
  /** Clasp latch rotation in radians (0 -> -0.733 rad / -42 deg) */
  claspRad: number;
  /** 0..1 true rear-hinge lid opening curve (0.10 -> 0.90) */
  lidOpenNorm: number;
  /** Lid hinge rotation in radians (0 -> -1.6755 rad / -96 deg) */
  lidRad: number;
  /** 0..1 warm interior seam glow blooming along lid lip (0.14 -> 0.78) */
  seamWarmGlow: number;
  /** 0..1 gentle camera elevation while box base stays strictly grounded */
  cameraElevate: number;
  /** 0..1 interior velvet tray & specialty reveal highlight (0.45 -> 1.00) */
  trayHighlight: number;
  /** Continuous fractional frame index 0..11 matching 12-frame same-model strip */
  stripFrameFloat: number;
  /** Base integer frame index 0..11 */
  stripFrameIndex: number;
}

export type UnboxingListener = (snapshot: UnboxingSnapshot) => void;
export type UnboxingVisualListener = (progress: number, choreography: UnboxingChoreographyPose, lidAngularVel: number) => void;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01((x - edge0) / Math.max(1e-5, edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/** Smooth cubic ease-in-out curve for reversible luxury unboxing */
export const easeUnboxingProgress = (raw: number): number => {
  const t = clamp01(raw);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

/** Exact inverse of cubic ease-in-out so external seeks/overrides resume seamlessly without jump */
export const inverseEaseUnboxingProgress = (eased: number): number => {
  const y = clamp01(eased);
  if (y <= 0) return 0;
  if (y >= 1) return 1;
  return y < 0.5 ? Math.cbrt(y / 4) : 1 - Math.cbrt((1 - y) / 4);
};

export const UNBOXING_MAX_LID_RAD = (-96 * Math.PI) / 180; // -1.6755 rad (exact match to Blender manifest!)
export const UNBOXING_MAX_CLASP_RAD = (-42 * Math.PI) / 180; // -0.7330 rad

/**
 * Pure deterministic choreographer mapping continuous progress 0..1 to synchronized
 * clasp release, rear-hinge rotation, warm seam light, subtle camera elevation & 12-frame strip index.
 */
export function evaluateUnboxingChoreography(
  progress: number,
  maxLidRad = UNBOXING_MAX_LID_RAD,
): UnboxingChoreographyPose {
  const p = clamp01(progress);
  const claspRelease = smoothstep(0.0, 0.18, p);
  const lidOpenNorm = smoothstep(0.1, 0.9, p);
  const seamWarmGlow = smoothstep(0.14, 0.78, p);
  const cameraElevate = smoothstep(0.08, 0.94, p);
  const trayHighlight = smoothstep(0.45, 1.0, p);
  const stripFrameFloat = p * 11;
  const stripFrameIndex = Math.min(11, Math.max(0, Math.round(stripFrameFloat)));

  return {
    progress: p,
    claspRelease,
    claspRad: claspRelease * UNBOXING_MAX_CLASP_RAD,
    lidOpenNorm,
    lidRad: lidOpenNorm * maxLidRad,
    seamWarmGlow,
    cameraElevate,
    trayHighlight,
    stripFrameFloat,
    stripFrameIndex,
  };
}

export interface UnboxingTimingConfig {
  openDurationSec?: number;
  closeDurationSec?: number;
  leaveGraceMs?: number;
  openPolicy?: UnboxingOpenPolicy;
}

/**
 * LX-V2-UNBOX-01 + GIFT-HOVER-FOCUS-01 (v2.6.3) Continuous Reversible Gift Unboxing State Machine.
 * - Driven exclusively by the single SeasonalExperienceEngine frame loop (`step(dtSec, reducedMotion)`).
 * - ZERO internal rAF loops; ZERO React re-renders per frame (visual listeners receive 60fps progress;
 *   semantic listeners only fire when state / lock / hover / focus / inspectedItem changes).
 * - Authoritative Hero policy (`openPolicy = 'click-only'`):
 *   * Pointer hover / keyboard focus sets `isPreviewFocused = true` for contact-pivoted enlargement ONLY
 *     (`lidProgress === 0`, `targetOpen === 0`, ZERO dwell timer opening, ZERO Closing reversal!).
 *   * Explicit click / tap / Enter / Space starts continuous reversible opening (`0 -> 1`) and locks open.
 *   * `holdEnlarged` remains `true` while Opening, Opened (even after pointer leaves), and throughout
 *     reverse Closing (`1 -> 0`) until lid settles cleanly at `Closed`, then resolves to live hover/focus!
 */
export class GiftUnboxingStateMachine {
  private state: UnboxingState = 'Closed';
  private openPolicy: UnboxingOpenPolicy;
  private targetOpen: 0 | 1 = 0;
  private rawProgress = 0;
  private visualProgress = 0;
  private lidAngularVel = 0;

  private isLockedOpen = false;
  private isHovered = false;
  private hasInteriorFocus = false;
  private inspectedItemId: string | null = null;
  private suppressHoverUntilLeave = false;

  private hoverEnabled: boolean;
  private hoverDwellMs: number;
  private readonly openDurationSec: number;
  private readonly closeDurationSec: number;
  private readonly leaveGraceMs: number;
  private reducedMotion = false;

  private dwellTimer: ReturnType<typeof setTimeout> | null = null;
  private leaveGraceTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly listeners = new Set<UnboxingListener>();
  private readonly visualListeners = new Set<UnboxingVisualListener>();

  constructor(hoverEnabled = false, hoverDwellMs = 280, timing: UnboxingTimingConfig = {}) {
    this.openPolicy = timing.openPolicy ?? (hoverEnabled ? 'hover-dwell' : 'click-only');
    this.hoverEnabled = this.openPolicy === 'hover-dwell' && hoverEnabled;
    this.hoverDwellMs = hoverDwellMs;
    this.openDurationSec = timing.openDurationSec ?? 1.35;
    this.closeDurationSec = timing.closeDurationSec ?? 0.95;
    this.leaveGraceMs = timing.leaveGraceMs ?? 110;
  }

  public configure(
    hoverEnabled: boolean,
    hoverDwellMs: number,
    reducedMotion = false,
    openPolicy?: UnboxingOpenPolicy,
  ): void {
    if (openPolicy) {
      this.openPolicy = openPolicy;
    }
    this.hoverEnabled = this.openPolicy === 'hover-dwell' && hoverEnabled;
    this.hoverDwellMs = hoverDwellMs;
    this.reducedMotion = reducedMotion;
    if (!this.hoverEnabled) {
      this.clearDwellTimer();
      this.clearLeaveGraceTimer();
      if (this.state === 'HoverArmed') {
        this.state = 'Closed';
        this.emitSemantic();
      }
    }
    if (reducedMotion && (this.state === 'Opening' || this.state === 'Closing')) {
      this.snapToTarget();
    }
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced && (this.state === 'Opening' || this.state === 'Closing')) {
      this.snapToTarget();
    }
  }

  public getSnapshot(): UnboxingSnapshot {
    const isPreviewFocused = this.isHovered || this.hasInteriorFocus;
    const isLidActive = this.state !== 'Closed' || this.visualProgress > 0.005 || this.targetOpen === 1;
    return {
      state: this.state,
      openPolicy: this.openPolicy,
      targetOpen: this.targetOpen,
      openProgress: Number(this.visualProgress.toFixed(4)),
      isLockedOpen: this.isLockedOpen,
      isHovered: this.isHovered,
      hasInteriorFocus: this.hasInteriorFocus,
      isPreviewFocused,
      holdEnlarged: isLidActive || isPreviewFocused,
      inspectedItemId: this.inspectedItemId,
      suppressHoverUntilLeave: this.suppressHoverUntilLeave,
    };
  }

  public getVisualProgress(): number {
    return this.visualProgress;
  }

  public subscribe(fn: UnboxingListener): () => void {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => {
      this.listeners.delete(fn);
    };
  }

  public subscribeVisualProgress(fn: UnboxingVisualListener): () => void {
    this.visualListeners.add(fn);
    fn(this.visualProgress, evaluateUnboxingChoreography(this.visualProgress), this.lidAngularVel);
    return () => {
      this.visualListeners.delete(fn);
    };
  }

  public onPointerEnter(): void {
    const wasHovered = this.isHovered;
    this.isHovered = true;
    this.clearLeaveGraceTimer();

    // GIFT-HOVER-FOCUS-01 ('click-only'): hover ONLY updates preview focus state — NEVER opens lid,
    // NEVER schedules dwell timer, NEVER reverses Closing on re-entry!
    if (this.openPolicy === 'click-only') {
      if (!wasHovered) this.emitSemantic();
      return;
    }

    if (!this.hoverEnabled || this.suppressHoverUntilLeave) {
      this.emitSemantic();
      return;
    }

    // Legacy hover-dwell mode only:
    if (this.state === 'Closing' || this.visualProgress > 0.05) {
      this.setTargetOpen(1);
      return;
    }

    if (this.state === 'Closed') {
      this.state = 'HoverArmed';
      this.emitSemantic();
      this.clearDwellTimer();
      this.dwellTimer = setTimeout(() => {
        this.dwellTimer = null;
        if (this.isHovered && !this.suppressHoverUntilLeave && this.hoverEnabled) {
          this.setTargetOpen(1);
        }
      }, this.hoverDwellMs);
    } else {
      this.emitSemantic();
    }
  }

  public onPointerLeave(): void {
    const wasHovered = this.isHovered;
    this.isHovered = false;
    this.suppressHoverUntilLeave = false;
    this.clearDwellTimer();

    // GIFT-HOVER-FOCUS-01 ('click-only'): leaving pointer ONLY clears hover preview;
    // an open/opening box stays open & enlarged, and a closing box keeps enlarged until settled Closed!
    if (this.openPolicy === 'click-only') {
      if (wasHovered) this.emitSemantic();
      return;
    }

    if (this.state === 'HoverArmed') {
      this.state = 'Closed';
      this.emitSemantic();
      return;
    }

    if (this.isLockedOpen || this.hasInteriorFocus) {
      this.emitSemantic();
      return;
    }

    if (this.targetOpen === 1 || this.visualProgress > 0) {
      this.clearLeaveGraceTimer();
      this.leaveGraceTimer = setTimeout(() => {
        this.leaveGraceTimer = null;
        if (!this.isHovered && !this.isLockedOpen && !this.hasInteriorFocus) {
          this.setTargetOpen(0);
        }
      }, this.leaveGraceMs);
    } else {
      this.emitSemantic();
    }
  }

  /**
   * Authoritative click / tap / Enter / Space toggle:
   * - In `'click-only'` mode: Closed / Closing -> Opening & locked open (`targetOpen = 1`);
   *   Opening / Opened -> Closing smoothly (`targetOpen = 0`, keeping enlarged until settled Closed!).
   * - Rapid click/reverse smoothly reverses from exact current progress without snapping.
   */
  public toggleClickOpen(): void {
    this.clearDwellTimer();
    this.clearLeaveGraceTimer();

    if (this.openPolicy === 'click-only') {
      if (this.targetOpen === 1) {
        this.isLockedOpen = false;
        this.inspectedItemId = null;
        this.setTargetOpen(0);
        return;
      }
      this.isLockedOpen = true;
      this.suppressHoverUntilLeave = false;
      this.setTargetOpen(1);
      return;
    }

    if (this.isLockedOpen) {
      this.isLockedOpen = false;
      this.inspectedItemId = null;
      this.suppressHoverUntilLeave = this.isHovered;
      this.setTargetOpen(0);
      return;
    }

    this.isLockedOpen = true;
    this.suppressHoverUntilLeave = false;
    this.setTargetOpen(1);
  }

  /** Explicit Close action (Close button, Escape key when topmost) */
  public forceClose(): void {
    this.clearDwellTimer();
    this.clearLeaveGraceTimer();
    this.isLockedOpen = false;
    this.hasInteriorFocus = false;
    this.inspectedItemId = null;
    if (this.openPolicy === 'hover-dwell') {
      this.suppressHoverUntilLeave = this.isHovered;
    }
    this.setTargetOpen(0);
  }

  public setFocusWithin(focused: boolean): void {
    if (this.hasInteriorFocus === focused) return;
    this.hasInteriorFocus = focused;
    // In click-only mode, focus shows preview focus only (never opens, never auto-closes an opened box!)
    if (
      this.openPolicy === 'hover-dwell' &&
      !focused &&
      !this.isLockedOpen &&
      !this.isHovered &&
      (this.targetOpen === 1 || this.visualProgress > 0)
    ) {
      this.clearDwellTimer();
      this.setTargetOpen(0);
      return;
    }
    this.emitSemantic();
  }

  public inspectItem(itemId: string | null): void {
    if (this.inspectedItemId === itemId) return;
    this.inspectedItemId = itemId;
    this.emitSemantic();
  }

  /**
   * Clears stale `inspectedItemId` whenever the active catalog edition changes
   * and the previously inspected specialty does not belong to the new edition.
   */
  public syncValidItemIds(validItemIds: readonly string[]): void {
    if (this.inspectedItemId !== null && !validItemIds.includes(this.inspectedItemId)) {
      this.inspectedItemId = null;
      this.emitSemantic();
    }
  }

  /** Deterministic QA / scroll / debug seek without triggering transitions */
  public seekProgress(progress: number): void {
    this.clearDwellTimer();
    this.clearLeaveGraceTimer();
    const clamped = clamp01(progress);
    this.visualProgress = clamped;
    this.rawProgress = inverseEaseUnboxingProgress(clamped);
    this.lidAngularVel = 0;
    this.targetOpen = clamped >= 0.5 ? 1 : 0;
    if (clamped <= 0.0005) {
      this.state = 'Closed';
      this.isLockedOpen = false;
    } else if (clamped >= 0.9995) {
      this.state = 'Opened';
    } else {
      this.state = this.targetOpen === 1 ? 'Opening' : 'Closing';
    }
    this.emitVisual();
    this.emitSemantic();
  }

  /**
   * Frame step called exclusively from SeasonalExperienceEngine.subscribeFrame().
   * Advances continuously and reversibly between 0..1 with smooth cubic ease-in-out.
   */
  public step(dtSec: number, isReducedMotion = this.reducedMotion): boolean {
    if (isReducedMotion) {
      if (this.rawProgress !== this.targetOpen || this.state === 'Opening' || this.state === 'Closing') {
        this.snapToTarget();
        return true;
      }
      if (Math.abs(this.lidAngularVel) > 0.0001) {
        this.lidAngularVel = 0;
        this.emitVisual();
      }
      return false;
    }

    const dt = Math.min(0.05, Math.max(0, Number.isFinite(dtSec) ? dtSec : 0));
    if (dt <= 0) return false;

    const prevVisual = this.visualProgress;
    const prevState = this.state;

    if (this.targetOpen === 1 && this.rawProgress < 1) {
      this.rawProgress = Math.min(1, this.rawProgress + dt / this.openDurationSec);
      this.visualProgress = easeUnboxingProgress(this.rawProgress);
      this.state = this.rawProgress >= 1 ? 'Opened' : 'Opening';
    } else if (this.targetOpen === 0 && this.rawProgress > 0) {
      this.rawProgress = Math.max(0, this.rawProgress - dt / this.closeDurationSec);
      this.visualProgress = easeUnboxingProgress(this.rawProgress);
      if (this.rawProgress <= 0) {
        this.state = 'Closed';
        this.inspectedItemId = null;
      } else {
        this.state = 'Closing';
      }
    } else {
      // Decay residual lid angular velocity cleanly for tassel pendulum settling
      if (Math.abs(this.lidAngularVel) > 0.0005) {
        this.lidAngularVel *= Math.exp(-dt * 8.0);
        this.emitVisual();
      } else if (this.lidAngularVel !== 0) {
        this.lidAngularVel = 0;
        this.emitVisual();
      }
      return false;
    }

    const deltaVisual = this.visualProgress - prevVisual;
    this.lidAngularVel = (deltaVisual / Math.max(0.001, dt)) * UNBOXING_MAX_LID_RAD;

    this.emitVisual();
    if (this.state !== prevState) {
      this.emitSemantic();
    }
    return true;
  }

  public destroy(): void {
    this.clearDwellTimer();
    this.clearLeaveGraceTimer();
    this.listeners.clear();
    this.visualListeners.clear();
  }

  private setTargetOpen(target: 0 | 1): void {
    this.targetOpen = target;
    if (this.reducedMotion) {
      this.snapToTarget();
      return;
    }
    if (target === 1) {
      this.state = this.rawProgress >= 1 ? 'Opened' : 'Opening';
    } else {
      this.state = this.rawProgress <= 0 ? 'Closed' : 'Closing';
      if (this.state === 'Closed') this.inspectedItemId = null;
    }
    this.emitSemantic();
    this.emitVisual();
  }

  private snapToTarget(): void {
    this.rawProgress = this.targetOpen;
    this.visualProgress = this.targetOpen;
    this.lidAngularVel = 0;
    this.state = this.targetOpen === 1 ? 'Opened' : 'Closed';
    if (this.state === 'Closed') {
      this.inspectedItemId = null;
    }
    this.emitVisual();
    this.emitSemantic();
  }

  private clearDwellTimer(): void {
    if (this.dwellTimer !== null) {
      clearTimeout(this.dwellTimer);
      this.dwellTimer = null;
    }
  }

  private clearLeaveGraceTimer(): void {
    if (this.leaveGraceTimer !== null) {
      clearTimeout(this.leaveGraceTimer);
      this.leaveGraceTimer = null;
    }
  }

  private emitSemantic(): void {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) fn(snap);
  }

  private emitVisual(): void {
    const pose = evaluateUnboxingChoreography(this.visualProgress);
    for (const fn of this.visualListeners) fn(this.visualProgress, pose, this.lidAngularVel);
  }
}
