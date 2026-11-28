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
import { AdaptiveBudgetGuard } from './renderBudget';
import { sampleWindField, type WindSample } from '../environment/WindField';

const ENABLE_QA_HOOKS = Boolean(import.meta.env.DEV || import.meta.env.VITE_LX_QA === '1');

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
  private isPausedByOverlay = false;
  private lastFrameMs = 0;
  private elapsedSec = 0;
  private heroExitProgress = 0;

  private readonly budgetGuard = new AdaptiveBudgetGuard();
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

    // Mutating QA hooks strictly gated to DEV or explicit test-only build (`VITE_LX_QA=1`), absent in production dist!
    if (ENABLE_QA_HOOKS) {
      (window as unknown as Record<string, unknown>).__LX_ENGINE__ = {
        seek: (s: number) => this.seek(s),
        pause: () => this.setUserPaused(true),
        play: () => this.setUserPaused(false),
        changeQuality: (q: QualityLevel) => this.changeQuality(q, true),
        updateConfig: (patch: Partial<SeasonalSceneConfig>) =>
          this.updateConfig((prev) => ({
            ...prev,
            ...patch,
            lighting: patch.lighting ? { ...prev.lighting, ...patch.lighting } : prev.lighting,
            layers: patch.layers ? { ...prev.layers, ...patch.layers } : prev.layers,
            parallax: patch.parallax ? { ...prev.parallax, ...patch.parallax } : prev.parallax,
          })),
        sampleWind: (normX: number, normY: number, timeOverrideSec?: number) =>
          this.sampleWind(normX, normY, timeOverrideSec),
        getConfig: () => this.getConfig(),
        getTimeline: () => this.timeline.evaluate(this.timeline.getTime()),
        getLastFrameMs: () => this.lastFrameMsMetric,
        isSoftwareRenderer: () => this.budgetGuard.isSoftwareRenderer(),
        isOverlayPaused: () => this.isPausedByOverlay,
      };
    }

    this.play();
  }

  public play(): void {
    if (
      typeof window === 'undefined' ||
      this.isRunning ||
      this.isPausedByUser ||
      this.isPausedByVisibility ||
      this.isPausedByOverlay
    ) {
      return;
    }
    this.isRunning = true;
    this.lastFrameMs = performance.now();
    const tick = (nowMs: number) => {
      if (!this.isRunning) return;
      const rawMs = nowMs - this.lastFrameMs;
      this.lastFrameMs = nowMs;
      this.lastFrameMsMetric = rawMs;
      // Clamp physics dt to <= 1/30s for smooth motion, and wallDtSec to <= 0.55s (0 on tab-resume spikes >1.2s)
      const dtSec = Math.min(1 / 30, Math.max(0.001, rawMs / 1000));
      const wallDtSec = rawMs > 1200 ? 0 : Math.min(0.55, Math.max(0.001, rawMs / 1000));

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
        wallDtSec: reduced ? 0 : wallDtSec,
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

      if (!reduced && this.isRunning) {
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
    } else if (!this.isPausedByVisibility && !this.isPausedByOverlay) {
      this.play();
    }
  }

  /**
   * Pauses background Hero WebGL/Canvas2D ticks while an opaque modal (e.g. OrderLetterDialog) covers the Hero,
   * then resumes seamlessly at exact elapsed/timeline coordinates without restart or catch-up jump.
   */
  public setExternalOverlayPaused(paused: boolean): void {
    if (this.isPausedByOverlay === paused) return;
    this.isPausedByOverlay = paused;
    if (paused) {
      this.pause();
    } else if (!this.isPausedByVisibility && !this.isPausedByUser && this.config.enabled && !this.accessibility.isReducedMotion()) {
      this.play();
    }
  }

  public setSoftwareRendererDetected(isSoftware: boolean): void {
    this.budgetGuard.setSoftwareRenderer(isSoftware);
    // On CPU software rasterizers (e.g. SwiftShader/llvmpipe), prefer same-art static fallback by default
    // so commerce & OrderLetterDialog stay responsive at 60fps; user manual override still enables any WebGL tier!
    if (isSoftware && !this.budgetGuard.isManualOverride() && this.config.quality !== 'static') {
      this.changeQuality('static', false);
    }
  }

  public isManualQualityOverride(): boolean {
    return this.budgetGuard.isManualOverride();
  }

  public isSoftwareRendererDetected(): boolean {
    return this.budgetGuard.isSoftwareRenderer();
  }

  public isUserPaused(): boolean {
    return this.isPausedByUser;
  }

  public resume(): void {
    if (!this.isPausedByVisibility && !this.isPausedByUser && !this.isPausedByOverlay && !this.isRunning) {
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

  /**
   * Shared deterministic spatial/time wind sampler exposed directly on the single engine
   * (zero new global store or rAF loop). Consumed by blossoms, lanterns, petals & clouds.
   */
  public sampleWind(normX: number, normY: number, timeOverrideSec?: number): WindSample {
    const t = typeof timeOverrideSec === 'number' ? timeOverrideSec : this.elapsedSec;
    const snap = this.timeline.evaluate(typeof timeOverrideSec === 'number' ? timeOverrideSec : this.timeline.getTime());
    return sampleWindField(t, normX, normY, {
      timelineGust: snap.windGust,
      windMultiplier: this.config.lighting.windMultiplier,
      pointer: this.pointer,
      isReducedMotion: this.accessibility.isReducedMotion() || !this.config.enabled || this.config.quality === 'static',
    });
  }

  public changeQuality(quality: QualityLevel, isManualOverride = true): void {
    const enabled = quality !== 'static' && !this.accessibility.isReducedMotion();
    if (isManualOverride) {
      this.budgetGuard.setManualOverride(true);
    }
    this.budgetGuard.resetWindow(typeof performance !== 'undefined' ? performance.now() : 0);
    this.config = createSceneConfig(quality, enabled);
    this.emitConfig();
    if (enabled && !this.isRunning && !this.isPausedByUser && !this.isPausedByOverlay && !this.isPausedByVisibility) {
      this.play();
    }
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
    const nextQuality = this.budgetGuard.sample(frameMs, nowMs, this.config.quality);
    if (nextQuality && nextQuality !== this.config.quality) {
      this.changeQuality(nextQuality, false);
    }
  }

  private handleVisibilityChange(): void {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.isPausedByVisibility = true;
      this.pause();
    } else {
      this.isPausedByVisibility = false;
      if (!this.accessibility.isReducedMotion() && this.config.enabled && !this.isPausedByUser && !this.isPausedByOverlay) {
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
      wallDtSec: 0,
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
