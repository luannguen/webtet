import type { PointerState } from './types';

export interface LayerDepthSpec {
  id: string;
  maxMousePx: number;
  scrollFactor: number;
  maxScrollPx: number;
}

/**
 * Multilayer depth specs following Master Prompt §16 & §17.
 */
export const HERO_PARALLAX_LAYERS: Record<string, LayerDepthSpec> = {
  background: { id: 'background', maxMousePx: 2, scrollFactor: 0.15, maxScrollPx: 45 },
  mountains: { id: 'mountains', maxMousePx: 3, scrollFactor: 0.25, maxScrollPx: 72 },
  distantClouds: { id: 'distantClouds', maxMousePx: 5, scrollFactor: 0.35, maxScrollPx: 95 },
  lacBirds: { id: 'lacBirds', maxMousePx: 6, scrollFactor: 0.4, maxScrollPx: 110 },
  bronzeDrum: { id: 'bronzeDrum', maxMousePx: 7, scrollFactor: 0.45, maxScrollPx: 115 },
  dragon: { id: 'dragon', maxMousePx: 10, scrollFactor: 0.55, maxScrollPx: 140 },
  phoenix: { id: 'phoenix', maxMousePx: 10, scrollFactor: 0.55, maxScrollPx: 140 },
  giftBox: { id: 'giftBox', maxMousePx: 4, scrollFactor: 0.32, maxScrollPx: 68 },
  swallows: { id: 'swallows', maxMousePx: 12, scrollFactor: 0.72, maxScrollPx: 165 },
  foregroundClouds: { id: 'foregroundClouds', maxMousePx: 14, scrollFactor: 0.85, maxScrollPx: 175 },
  foregroundBlossoms: { id: 'foregroundBlossoms', maxMousePx: 16, scrollFactor: 1.05, maxScrollPx: 195 },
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
  ): Record<string, ParallaxOffset> {
    const smoothing = 1 - Math.exp(-dtSec * 7.5);
    const out: Record<string, ParallaxOffset> = {};

    for (const key of Object.keys(HERO_PARALLAX_LAYERS)) {
      const spec = HERO_PARALLAX_LAYERS[key];
      const state = this.currentMouse.get(key) ?? { x: 0, y: 0 };
      const activeMouse = mouseEnabled && pointer.isInsideHero ? intensity : 0;
      const targetX = pointer.normalizedX * spec.maxMousePx * activeMouse;
      const targetY = pointer.normalizedY * spec.maxMousePx * activeMouse;

      state.x += (targetX - state.x) * smoothing;
      state.y += (targetY - state.y) * smoothing;
      this.currentMouse.set(key, state);

      const clampedExit = Math.min(1, Math.max(0, heroExitProgress));
      const scrollY = scrollEnabled
        ? -clampedExit * spec.maxScrollPx * spec.scrollFactor * intensity
        : 0;

      out[key] = {
        mouseX: state.x,
        mouseY: state.y,
        scrollY,
      };
    }

    return out;
  }

  public reset(): void {
    this.currentMouse.clear();
  }
}
