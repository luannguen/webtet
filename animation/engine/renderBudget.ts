import type { QualityLevel } from './types';

export interface RenderBudgetProfile {
  quality: QualityLevel;
  webglRenderScale: number;
  canvas2DRenderScale: number;
  enableSunShaftsPass: boolean;
  enableFarFogPass: boolean;
  maxAtmosphereDriftPlates: number;
  waterShaderTier: 0 | 1 | 2;
}

const SOFTWARE_RENDERER_RE = /swiftshader|llvmpipe|software|microsoft basic render|mesa offscreen|subzero/i;

/**
 * Pure detection of CPU software WebGL rasterizers from GL_RENDERER string.
 * Ephemeral in-memory only (zero persistent fingerprinting or storage writes).
 */
export function isSoftwareWebGLRenderer(rendererString: string | null | undefined): boolean {
  if (!rendererString) return false;
  return SOFTWARE_RENDERER_RE.test(rendererString);
}

/**
 * Quality-aware WebGL drawing buffer scale (never resizes per frame; only applied on init/resize/quality change).
 * CSS typography, CTA buttons, product photography and Scene Anchors stay at 100% crisp native CSS coordinates.
 */
export function getQualityRenderScale(quality: QualityLevel, devicePixelRatio = 1): number {
  const dpr = Math.max(1, Math.min(2.5, Number.isFinite(devicePixelRatio) ? devicePixelRatio : 1));
  switch (quality) {
    case 'high':
      return Number(Math.min(1.5, dpr).toFixed(3));
    case 'balanced':
      return Number(Math.min(1.15, dpr * 0.82).toFixed(3));
    case 'low':
      return Number(Math.min(0.85, dpr * 0.65).toFixed(3));
    case 'static':
    default:
      return 0;
  }
}

export function getCanvas2DRenderScale(quality: QualityLevel, devicePixelRatio = 1): number {
  const dpr = Math.max(1, Math.min(2, Number.isFinite(devicePixelRatio) ? devicePixelRatio : 1));
  switch (quality) {
    case 'high':
      return Number(Math.min(1.5, dpr).toFixed(3));
    case 'balanced':
      return Number(Math.min(1.0, dpr).toFixed(3));
    case 'low':
      return 0.75;
    case 'static':
    default:
      return 1;
  }
}

export function getRenderBudgetProfile(quality: QualityLevel, devicePixelRatio = 1): RenderBudgetProfile {
  return {
    quality,
    webglRenderScale: getQualityRenderScale(quality, devicePixelRatio),
    canvas2DRenderScale: getCanvas2DRenderScale(quality, devicePixelRatio),
    enableSunShaftsPass: quality === 'high',
    enableFarFogPass: quality === 'high' || quality === 'balanced',
    maxAtmosphereDriftPlates: quality === 'high' ? 4 : quality === 'balanced' ? 3 : quality === 'low' ? 2 : 0,
    waterShaderTier: quality === 'high' ? 2 : quality === 'balanced' ? 1 : 0,
  };
}

/**
 * Hysteresis-guarded sustained frame-budget adapter (wall-clock based, never oscillates, respects user manual override).
 * - Preserves full visual quality on capable GPUs.
 * - On sustained overload (> 85ms/frame for >= 2.6s wall time) steps down one tier cleanly with 6.5s cooldown.
 * - On detected CPU software rasterizers staying below ~5 FPS (> 200ms/frame) at `low`, recommends same-art `static`
 *   fallback so commerce & OrderLetterDialog stay responsive at 60fps instead of stalling at ~2fps.
 */
export class AdaptiveBudgetGuard {
  private sustainedSlowMs = 0;
  private lastDowngradeMs = -10000;
  private manualOverride = false;
  private softwareRenderer = false;

  public setManualOverride(locked: boolean): void {
    this.manualOverride = locked;
    this.sustainedSlowMs = 0;
  }

  public isManualOverride(): boolean {
    return this.manualOverride;
  }

  public setSoftwareRenderer(isSoftware: boolean): void {
    this.softwareRenderer = isSoftware;
  }

  public isSoftwareRenderer(): boolean {
    return this.softwareRenderer;
  }

  public resetWindow(nowMs = 0): void {
    this.sustainedSlowMs = 0;
    this.lastDowngradeMs = nowMs;
  }

  public sample(
    frameMs: number,
    nowMs: number,
    currentQuality: QualityLevel,
  ): QualityLevel | null {
    if (this.manualOverride || currentQuality === 'static') return null;
    // Ignore tab-resume spikes (> 1200ms) so switching tabs never causes false downgrades
    if (!Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 1200) return null;
    if (nowMs - this.lastDowngradeMs < 6500) return null;

    const slowThreshold = currentQuality === 'low' ? 190 : 85;
    if (frameMs > slowThreshold) {
      this.sustainedSlowMs += frameMs;
    } else if (frameMs < 42) {
      this.sustainedSlowMs = Math.max(0, this.sustainedSlowMs - frameMs * 2.0);
    }

    if (this.sustainedSlowMs < 2600) return null;

    this.sustainedSlowMs = 0;
    this.lastDowngradeMs = nowMs;

    if (currentQuality === 'high') return 'balanced';
    if (currentQuality === 'balanced') return 'low';
    if (currentQuality === 'low' && this.softwareRenderer) return 'static';
    return null;
  }
}
