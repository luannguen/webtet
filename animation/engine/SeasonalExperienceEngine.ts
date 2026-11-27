import type {
  EngineFrameContext,
  FrameSubscriber,
  PointerState,
  QualityLevel,
  SeasonalSceneConfig,
  ViewportMetrics,
} from './types';
import { createSceneConfig, detectOptimalQuality, validateSceneConfigImport } from './sceneConfig';
import { TimelineController } from './TimelineController';
import { AccessibilityController } from './AccessibilityController';
import { ScrollController } from './ScrollController';

const QUALITY_ORDER: readonly QualityLevel[] = ['high', 'balanced', 'low', 'static'];

/**
 * Single unified requestAnimationFrame scheduler & Seasonal Experience Engine facade (LX-V2.3.0).
 * Guarantees:
 * - Only ONE rAF loop for Hero creatures, bronze drum, particles, lanterns, blossoms, parallax & choreography.
 * - Automatic pause when tab is hidden or Hero is far offscreen (resume with clean time base).
 * - Hysteresis-guarded adaptive quality downgrade (no oscillation).
 * - Live config patching & JSON schema round-trip for dev-only Visual Scene Editor (LX-V2-07).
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
  private isPausedByUser = false;
  private lastFrameMs = 0;
  private elapsedSec = 0;
  private heroExitProgress = 0;

  private slowFrameStreak = 0;
  private lastQualityChangeMs = 0;
  private lastFrameMsMetric = 16.6;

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
        if (!this.isRunning && !this.isPausedByUser) this.play();
      }
    });

    document.addEventListener('visibilitychange', this.boundVisibilityChange);
    window.addEventListener('resize', this.boundResize, { passive: true });

    // Expose deterministic QA seek/telemetry handle (read-only/seek/quality)
    (window as unknown as Record<string, unknown>).__LX_ENGINE__ = {
      seek: (s: number) => this.seek(s),
      pause: () => this.setUserPaused(true),
      play: () => this.setUserPaused(false),
      changeQuality: (q: QualityLevel) => this.changeQuality(q),
      getConfig: () => this.getConfig(),
      getTimeline: () => this.timeline.evaluate(this.timeline.getTime()),
      getLastFrameMs: () => this.lastFrameMsMetric,
    };

    this.play();
  }

  public play(): void {
    if (typeof window === 'undefined' || this.isRunning || this.isPausedByUser) return;
    this.isRunning = true;
    this.lastFrameMs = performance.now();
    const tick = (nowMs: number) => {
      if (!this.isRunning) return;
      const rawMs = nowMs - this.lastFrameMs;
      this.lastFrameMs = nowMs;
      this.lastFrameMsMetric = rawMs;
      // Clamp dt to <= 1/30s so background tabs never cause motion jumps
      const dtSec = Math.min(1 / 30, Math.max(0.001, rawMs / 1000));

      this.evaluateFrameBudget(rawMs, nowMs);

      const reduced = this.accessibility.isReducedMotion() || !this.config.enabled;
      const snapshot = reduced
        ? this.timeline.evaluate(this.timeline.getTime())
        : this.timeline.advance(dtSec);

      if (!reduced) {
        this.elapsedSec += dtSec;
      }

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

  public setUserPaused(paused: boolean): void {
    this.isPausedByUser = paused;
    if (paused) {
      this.pause();
    } else if (!this.isPausedByVisibility) {
      this.play();
    }
  }

  public isUserPaused(): boolean {
    return this.isPausedByUser;
  }

  public resume(): void {
    if (!this.isPausedByVisibility && !this.isPausedByUser && !this.isRunning) {
      this.play();
    }
  }

  public seek(seconds: number): void {
    const snap = this.timeline.seek(seconds);
    this.elapsedSec = seconds;
    this.emitFrameWithSnapshot(snap);
  }

  public getCurrentCycleTime(): number {
    return this.timeline.getTime();
  }

  public changeQuality(quality: QualityLevel): void {
    const enabled = quality !== 'static' && !this.accessibility.isReducedMotion();
    this.config = createSceneConfig(quality, enabled);
    this.lastQualityChangeMs = typeof performance !== 'undefined' ? performance.now() : 0;
    this.slowFrameStreak = 0;
    this.emitConfig();
    if (enabled && !this.isRunning && !this.isPausedByUser) this.play();
    if (!enabled) this.emitSingleStaticFrame();
  }

  public updateConfig(updater: (prev: SeasonalSceneConfig) => SeasonalSceneConfig): void {
    this.config = updater(this.config);
    this.emitConfig();
    if (!this.isRunning) {
      this.emitSingleStaticFrame();
    }
  }

  public resetConfig(): void {
    const detected = detectOptimalQuality(this.viewport, this.accessibility.isReducedMotion());
    this.config = createSceneConfig(detected, !this.accessibility.isReducedMotion());
    this.emitConfig();
    if (this.config.enabled && !this.isRunning && !this.isPausedByUser) this.play();
    else this.emitSingleStaticFrame();
  }

  public exportConfigJson(): string {
    return JSON.stringify(this.config, null, 2);
  }

  public importConfigJson(rawJson: string): { ok: boolean; error?: string } {
    try {
      const parsed = JSON.parse(rawJson);
      const valid = validateSceneConfigImport(parsed);
      if (!valid) {
        return { ok: false, error: 'Cấu hình JSON không hợp lệ hoặc thiếu trường quality.' };
      }
      this.config = valid;
      this.emitConfig();
      if (valid.enabled && !this.isRunning && !this.isPausedByUser) this.play();
      else this.emitSingleStaticFrame();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Không thể phân tích cú pháp JSON.' };
    }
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
    if (nowMs - this.lastQualityChangeMs < 10000) return;

    if (frameMs > 48) {
      this.slowFrameStreak += 1;
      if (this.slowFrameStreak >= 60) {
        const idx = QUALITY_ORDER.indexOf(this.config.quality);
        const next = QUALITY_ORDER[Math.min(QUALITY_ORDER.length - 2, idx + 1)];
        this.changeQuality(next);
      }
    } else if (this.slowFrameStreak > 0) {
      this.slowFrameStreak = Math.max(0, this.slowFrameStreak - 2);
    }
  }

  private handleVisibilityChange(): void {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.isPausedByVisibility = true;
      this.pause();
    } else {
      this.isPausedByVisibility = false;
      if (!this.accessibility.isReducedMotion() && this.config.enabled && !this.isPausedByUser) {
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
