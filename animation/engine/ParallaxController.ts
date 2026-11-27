import type { PointerState } from './types';

export interface LayerDepthSpec {
  id: string;
  maxMousePx: number;
  scrollFactor: number;
  maxScrollPx: number;
}

/**
 * Cinematic opposing & multi-plane Hero Parallax Depth Specs (LX-V2-05 / MOTION.md §05).
 * Negative maxMousePx on far background & distant mountains creates genuine 3D camera pivot depth
 * while foreground blossoms, lanterns, clouds & particles glide prominently across nearer planes.
 * Hero commercial copy & CTA remain at 0px for rock-solid readability.
 */
export const HERO_PARALLAX_LAYERS: Record<string, LayerDepthSpec> = {
  background: { id: 'background', maxMousePx: -4, scrollFactor: 0.14, maxScrollPx: 42 },
  mountainsFar: { id: 'mountainsFar', maxMousePx: -6, scrollFactor: 0.22, maxScrollPx: 66 },
  mountainsMid: { id: 'mountainsMid', maxMousePx: 5, scrollFactor: 0.32, maxScrollPx: 92 },
  mountainsFore: { id: 'mountainsFore', maxMousePx: 11, scrollFactor: 0.44, maxScrollPx: 120 },
  haze: { id: 'haze', maxMousePx: 6, scrollFactor: 0.28, maxScrollPx: 78 },
  distantClouds: { id: 'distantClouds', maxMousePx: 8, scrollFactor: 0.36, maxScrollPx: 102 },
  lacBirds: { id: 'lacBirds', maxMousePx: 9, scrollFactor: 0.40, maxScrollPx: 112 },
  bronzeDrum: { id: 'bronzeDrum', maxMousePx: 12, scrollFactor: 0.46, maxScrollPx: 124 },
  dragon: { id: 'dragon', maxMousePx: 17, scrollFactor: 0.56, maxScrollPx: 152 },
  phoenix: { id: 'phoenix', maxMousePx: 17, scrollFactor: 0.56, maxScrollPx: 152 },
  giftBox: { id: 'giftBox', maxMousePx: 7, scrollFactor: 0.34, maxScrollPx: 72 },
  swallows: { id: 'swallows', maxMousePx: 20, scrollFactor: 0.72, maxScrollPx: 172 },
  lanterns: { id: 'lanterns', maxMousePx: 18, scrollFactor: 0.80, maxScrollPx: 160 },
  foregroundClouds: { id: 'foregroundClouds', maxMousePx: 23, scrollFactor: 0.86, maxScrollPx: 186 },
  foregroundBlossoms: { id: 'foregroundBlossoms', maxMousePx: 26, scrollFactor: 1.08, maxScrollPx: 210 },
  foregroundPetals: { id: 'foregroundPetals', maxMousePx: 30, scrollFactor: 1.15, maxScrollPx: 225 },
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
