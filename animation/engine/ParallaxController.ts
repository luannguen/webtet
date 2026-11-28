import type { PointerState } from './types';

export interface LayerDepthSpec {
  id: string;
  maxMousePx: number;
  scrollFactor: number;
  maxScrollPx: number;
}

/**
 * Physically coherent multi-depth Hero Parallax Depth Specs (LX-V2-PARALLAX-01 / 2.5.9).
 *
 * Sign convention aligned 1:1 with `HeroLandscapePass` 3D PerspectiveCamera:
 * - Moving pointer RIGHT (`+X`) trucks the 3D camera gently RIGHT (`+0.58`), so near/mid foreground planes
 *   shift naturally LEFT (`negative maxMousePx`: mid `-7..-10px`, near `-15..-22px`) while far horizon
 *   barely counters (`+2..+3px`).
 * - Bounded strictly to contract limits (`far ~2-4px`, `mid ~6-12px`, `near ~14-28px`).
 * - Hero commercial H1/CTA/4-pillar remain rock-solid at `0px` for legibility.
 */
export const HERO_PARALLAX_LAYERS: Record<string, LayerDepthSpec> = {
  background: { id: 'background', maxMousePx: 2, scrollFactor: 0.14, maxScrollPx: 36 },
  mountainsFar: { id: 'mountainsFar', maxMousePx: 3, scrollFactor: 0.2, maxScrollPx: 54 },
  mountainsMid: { id: 'mountainsMid', maxMousePx: -5, scrollFactor: 0.3, maxScrollPx: 78 },
  mountainsFore: { id: 'mountainsFore', maxMousePx: -9, scrollFactor: 0.42, maxScrollPx: 102 },
  haze: { id: 'haze', maxMousePx: -4, scrollFactor: 0.26, maxScrollPx: 68 },
  distantClouds: { id: 'distantClouds', maxMousePx: -6, scrollFactor: 0.34, maxScrollPx: 88 },
  lacBirds: { id: 'lacBirds', maxMousePx: -7, scrollFactor: 0.38, maxScrollPx: 96 },
  bronzeDrum: { id: 'bronzeDrum', maxMousePx: -8, scrollFactor: 0.36, maxScrollPx: 76 },
  dragon: { id: 'dragon', maxMousePx: -11, scrollFactor: 0.46, maxScrollPx: 120 },
  phoenix: { id: 'phoenix', maxMousePx: -11, scrollFactor: 0.46, maxScrollPx: 120 },
  giftBox: { id: 'giftBox', maxMousePx: -8, scrollFactor: 0.36, maxScrollPx: 76 },
  swallows: { id: 'swallows', maxMousePx: -14, scrollFactor: 0.62, maxScrollPx: 140 },
  lanterns: { id: 'lanterns', maxMousePx: -15, scrollFactor: 0.68, maxScrollPx: 136 },
  foregroundClouds: { id: 'foregroundClouds', maxMousePx: -18, scrollFactor: 0.76, maxScrollPx: 152 },
  foregroundBlossoms: { id: 'foregroundBlossoms', maxMousePx: -22, scrollFactor: 0.88, maxScrollPx: 168 },
  foregroundPetals: { id: 'foregroundPetals', maxMousePx: -24, scrollFactor: 0.96, maxScrollPx: 180 },
};

export interface ParallaxOffset {
  mouseX: number;
  mouseY: number;
  scrollY: number;
}

export class ParallaxController {
  private readonly currentMouse = new Map<string, { x: number; y: number }>();

  public update(
    pointer: PointerState,
    heroExitProgress: number,
    mouseEnabled: boolean,
    scrollEnabled: boolean,
    intensity: number,
    dtSec: number,
    dampingK = 7.2,
  ): Record<string, ParallaxOffset> {
    const clampedDt = Math.min(1 / 30, Math.max(0.001, dtSec));
    const smoothing = 1 - Math.exp(-clampedDt * Math.max(1.5, dampingK));
    const out: Record<string, ParallaxOffset> = {};
    const clampedExit = Math.min(1, Math.max(0, heroExitProgress));

    for (const key of Object.keys(HERO_PARALLAX_LAYERS)) {
      const spec = HERO_PARALLAX_LAYERS[key];
      const state = this.currentMouse.get(key) ?? { x: 0, y: 0 };
      const activeMouse = mouseEnabled && pointer.isInsideHero ? intensity : 0;
      const targetX = pointer.normalizedX * spec.maxMousePx * activeMouse;
      const targetY = pointer.normalizedY * spec.maxMousePx * 0.72 * activeMouse;

      state.x += (targetX - state.x) * smoothing;
      state.y += (targetY - state.y) * smoothing;
      if (Math.abs(state.x) < 0.005 && activeMouse === 0) state.x = 0;
      if (Math.abs(state.y) < 0.005 && activeMouse === 0) state.y = 0;
      this.currentMouse.set(key, state);

      const scrollY = scrollEnabled
        ? -clampedExit * spec.maxScrollPx * spec.scrollFactor * intensity
        : 0;

      out[key] = {
        mouseX: Math.round(state.x * 100) / 100,
        mouseY: Math.round(state.y * 100) / 100,
        scrollY: Math.round(scrollY * 100) / 100,
      };
    }

    return out;
  }

  public reset(): void {
    this.currentMouse.clear();
  }
}
