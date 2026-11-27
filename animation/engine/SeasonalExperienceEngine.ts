import type {
  EngineFrameContext,
  FrameSubscriber,
  PointerState,
  QualityLevel,
  SeasonalSceneConfig,
  ViewportMetrics,
} from './types';
import { createSceneConfig, detectOptimalQuality } from './sceneConfig';
import { TimelineController } from './TimelineController';
import { AccessibilityController } from './AccessibilityController';
import { ScrollController } from './ScrollController';

const QUALITY_ORDER: readonly QualityLevel[] = ['high', 'balanced', 'low', 'static'];

/**
 * Single unified requestAnimationFrame scheduler & Seasonal Experience Engine facade.
 * Guarantees:
 * - Only ONE rAF loop for all creatures, bronze drum, particles, parallax, and choreography.
 * - Automatic pause when tab is hidden (Page Visibility API).
 * - Adaptive Quality downgrade if sustained frame time exceeds budget (no oscillation).
 * - Full lifecycle: initialize, play, pause, resume, seek, destroy, changeQuality, updateViewport, enableEffect.
 */
export class SeasonalExperienceEngine {
  private config: SeasonalSceneConfig;
  private readonly timeline = new TimelineController(30);
  public readonly accessibility = new AccessibilityController();
  public readonly scroll = new ScrollController();

  private readonly subscribers = new Set<FrameSubscriber>();
  private readonly configListeners = new Set<(cfg: SeasonalSceneConfig) => void>();

  private rafId: number | null = null;
  private isInitialized = false;
  private isRunning = false;
  private isPausedByVisibility = false;
  private lastFrameMs = 0;
  private elapsedSec = 0;
  private heroExitProgress = 0;

  // Frame-budget adaptive quality tracker
  private slowFrameStreak = 0;
  private lastQualityChangeMs = 0;

  private viewport: ViewportMetrics = {
    width: 1440,
    height: 900,
    isMobile: false,
    isTablet: false,
    hasFinePointer: true,
    devicePixelRatio: 1,
  };

  private pointer: PointerState = {
    normalizedX: 0,
    normalizedY: 0,
    viewportX: 50,
    viewportY: 50,
    velocityX: 0,
    velocityY: 0,
    isInsideHero: false,
    isActive: false,
  };

  private boundVisibilityChange: () => void;
  private boundResize: () => void;
  private unsubA11y: (() => void) | null = null;

  constructor() {
    this.config = createSceneConfig('high', true);
    this.boundVisibilityChange = () => this.handleVisibilityChange();
    this.boundResize = () => this.updateViewport();
  }

  public initialize(): void {
    if (this.isInitialized || typeof window === 'undefined') return;
    this.isInitialized = true;

    this.accessibility.initialize();
    this.scroll.initialize();
    this.updateViewport();

    const detected = detectOptimalQuality(this.viewport, this.accessibility.isReducedMotion());
    this.config = createSceneConfig(detected, !this.accessibility.isReducedMotion());

    this.unsubA11y = this.accessibility.subscribe(({ effectiveMotionEnabled }) => {
      if (!effectiveMotionEnabled) {
        this.config = createSceneConfig('static', false);
        this.emitConfig();
        this.emitSingleStaticFrame();
      } else {
        const target = detectOptimalQuality(this.viewport, false);
        this.config = createSceneConfig(target, true);
        this.emitConfig();
        if (!this.isRunning) this.play();
      }
    });

    document.addEventListener('visibilitychange', this.boundVisibilityChange);
    window.addEventListener('resize', this.boundResize, { passive: true });
    this.play();
  }

  public play(): void {
    if (typeof window === 'undefined' || this.isRunning) return;
    this.isRunning = true;
    this.lastFrameMs = performance.now();
    const tick = (nowMs: number) => {
      if (!this.isRunning) return;
      const rawDt = (nowMs - this.lastFrameMs) / 1000;
      this.lastFrameMs = nowMs;
      // Clamp dt to prevent giant jumps after tab switches
      const dtSec = Math.min(0.05, Math.max(0.001, rawDt));

      this.evaluateFrameBudget(rawDt * 1000, nowMs);

      const reduced = this.accessibility.isReducedMotion() || !this.config.enabled;
      const snapshot = reduced
        ? this.timeline.evaluate(this.timeline.getTime())
        : this.timeline.advance(dtSec);

      if (!reduced) {
        this.elapsedSec += dtSec;
      }

      // Decay pointer velocity smoothly
      this.pointer.velocityX *= Math.pow(0.08, dtSec);
      this.pointer.velocityY *= Math.pow(0.08, dtSec);

      const frameCtx: EngineFrameContext = {
        nowMs,
        dtSec: reduced ? 0 : dtSec,
        elapsedSec: this.elapsedSec,
        timeline: snapshot,
        pointer: this.pointer,
        viewport: this.viewport,
        heroExitProgress: this.heroExitProgress,
        config: this.config,
        isReducedMotion: reduced,
      };

      for (const sub of this.subscribers) {
        sub(frameCtx);
      }

      if (!reduced) {
        this.rafId = window.requestAnimationFrame(tick);
      } else {
        this.isRunning = false;
        this.rafId = null;
      }
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  public pause(): void {
    this.isRunning = false;
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resume(): void {
    if (!this.isPausedByVisibility && !this.isRunning) {
      this.play();
    }
  }

  public seek(seconds: number): void {
    const snap = this.timeline.seek(seconds);
    this.emitFrameWithSnapshot(snap);
  }

  public changeQuality(quality: QualityLevel): void {
    const enabled = quality !== 'static' && !this.accessibility.isReducedMotion();
    this.config = createSceneConfig(quality, enabled);
    this.lastQualityChangeMs = typeof performance !== 'undefined' ? performance.now() : 0;
    this.slowFrameStreak = 0;
    this.emitConfig();
    if (enabled && !this.isRunning) this.play();
    if (!enabled) this.emitSingleStaticFrame();
  }

  public enableEffect(
    effect: 'dragon' | 'phoenix' | 'birds' | 'petals' | 'drum' | 'unboxing',
    enabled: boolean,
  ): void {
    this.config = {
      ...this.config,
      [effect]: {
        ...this.config[effect],
        enabled,
      },
    };
    this.emitConfig();
  }

  public setScrollProgress(heroExitProgress: number): void {
    this.heroExitProgress = Math.min(1, Math.max(0, heroExitProgress));
    if (!this.isRunning) {
      this.emitSingleStaticFrame();
    }
  }

  public setPointer(
    clientX: number,
    clientY: number,
    heroRect: DOMRect | null,
    isInsideHero: boolean,
  ): void {
    if (!this.viewport.hasFinePointer) return;
    const prevX = this.pointer.viewportX;
    const prevY = this.pointer.viewportY;
    const rectW = heroRect?.width || this.viewport.width || 1;
    const rectH = heroRect?.height || this.viewport.height || 1;
    const localX = heroRect ? clientX - heroRect.left : clientX;
    const localY = heroRect ? clientY - heroRect.top : clientY;

    const nx = Math.min(1, Math.max(-1, (localX / rectW) * 2 - 1));
    const ny = Math.min(1, Math.max(-1, (localY / rectH) * 2 - 1));
    const vx = (localX / rectW) * 100;
    const vy = (localY / rectH) * 100;

    this.pointer = {
      normalizedX: isInsideHero ? nx : 0,
      normalizedY: isInsideHero ? ny : 0,
      viewportX: vx,
      viewportY: vy,
      velocityX: isInsideHero ? Math.max(-20, Math.min(20, vx - prevX)) : 0,
      velocityY: isInsideHero ? Math.max(-20, Math.min(20, vy - prevY)) : 0,
      isInsideHero,
      isActive: isInsideHero,
    };
  }

  public updateViewport(): void {
    if (typeof window === 'undefined') return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    this.viewport = {
      width,
      height,
      isMobile: width < 768,
      isTablet: width >= 768 && width < 1024,
      hasFinePointer,
      devicePixelRatio: Math.min(2, window.devicePixelRatio || 1),
    };
    this.scroll.refreshLayout();
  }

  public subscribeFrame(fn: FrameSubscriber): () => void {
    this.subscribers.add(fn);
    return () => {
      this.subscribers.delete(fn);
    };
  }

  public subscribeConfig(fn: (cfg: SeasonalSceneConfig) => void): () => void {
    this.configListeners.add(fn);
    fn(this.config);
    return () => {
      this.configListeners.delete(fn);
    };
  }

  public getConfig(): SeasonalSceneConfig {
    return this.config;
  }

  public getViewport(): ViewportMetrics {
    return this.viewport;
  }

  private evaluateFrameBudget(frameMs: number, nowMs: number): void {
    if (this.config.quality === 'low' || this.config.quality === 'static') return;
    if (nowMs - this.lastQualityChangeMs < 8000) return;

    if (frameMs > 44) {
      this.slowFrameStreak += 1;
      if (this.slowFrameStreak >= 45) {
        const idx = QUALITY_ORDER.indexOf(this.config.quality);
        const next = QUALITY_ORDER[Math.min(QUALITY_ORDER.length - 2, idx + 1)];
        this.changeQuality(next);
      }
    } else if (this.slowFrameStreak > 0) {
      this.slowFrameStreak -= 1;
    }
  }

  private handleVisibilityChange(): void {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.isPausedByVisibility = true;
      this.pause();
    } else {
      this.isPausedByVisibility = false;
      if (!this.accessibility.isReducedMotion() && this.config.enabled) {
        this.play();
      }
    }
  }

  private emitSingleStaticFrame(): void {
    this.emitFrameWithSnapshot(this.timeline.evaluate(this.timeline.getTime()));
  }

  private emitFrameWithSnapshot(snapshot: ReturnType<TimelineController['evaluate']>): void {
    const ctx: EngineFrameContext = {
      nowMs: typeof performance !== 'undefined' ? performance.now() : 0,
      dtSec: 0,
      elapsedSec: this.elapsedSec,
      timeline: snapshot,
      pointer: this.pointer,
      viewport: this.viewport,
      heroExitProgress: this.heroExitProgress,
      config: this.config,
      isReducedMotion: this.accessibility.isReducedMotion() || !this.config.enabled,
    };
    for (const sub of this.subscribers) sub(ctx);
  }

  private emitConfig(): void {
    for (const fn of this.configListeners) fn(this.config);
  }

  public destroy(): void {
    this.pause();
    if (typeof window !== 'undefined') {
      document.removeEventListener('visibilitychange', this.boundVisibilityChange);
      window.removeEventListener('resize', this.boundResize);
    }
    this.unsubA11y?.();
    this.accessibility.destroy();
    this.scroll.destroy();
    this.subscribers.clear();
    this.configListeners.clear();
    this.isInitialized = false;
  }
}

export const seasonalEngine = new SeasonalExperienceEngine();
