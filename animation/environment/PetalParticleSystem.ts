import type { EngineFrameContext } from '../engine/types';
import { sampleFrameWind } from './WindField';

export type PetalOriginBranch =
  | 'peach-top-left'
  | 'peach-bottom-left'
  | 'apricot-top-right'
  | 'apricot-bottom-right'
  | 'gold-ambient';

export interface PetalParticle {
  x: number;
  y: number;
  rotation: number;
  scale: number;
  velocityX: number;
  velocityY: number;
  angularVelocity: number;
  opacity: number;
  lifetime: number;
  maxLifetime: number;
  kind: 'peach' | 'apricot' | 'gold-dust';
  origin: PetalOriginBranch;
  depth: number; // 0.45..1.15
  swayPhase: number;
  drag: number;
}

const MAX_POOL = 38;
const MAX_PETALS = 22;

/**
 * Deterministic LCG PRNG for reproducible branch-origin emission without per-frame allocation.
 */
function nextDetRand(state: { s: number }): number {
  state.s = (state.s * 1664525 + 1013904223) >>> 0;
  return state.s / 0xffffffff;
}

/**
 * Pooled zero-allocation Canvas 2D Branch-Origin Petal & Golden Dust Particle Engine (LX-V2-WIND-01 / BLOSSOM-01).
 *
 * Guarantees:
 * - Fixed object pool (MAX_POOL = 38, zero per-frame allocations).
 * - Peach petals emit STRICTLY from anchored left Peach Blossom branch regions (`peach-top-left`, `peach-bottom-left`).
 * - Apricot petals emit STRICTLY from anchored right Apricot Blossom branch regions (`apricot-top-right`, `apricot-bottom-right`).
 * - Motion driven directly by the shared deterministic spatial/time `sampleFrameWind(...)` field.
 * - Strictly bounded per quality tier (`high: 20 petals / 14 dust`, `balanced: 12 / 8`, `low: 6 / 3`, `static/reduced: 0`),
 *   and faded cleanly away from the left primary headline/CTA zone.
 */
export class PetalParticleSystem {
  private readonly pool: PetalParticle[] = [];
  private readonly rng = { s: 20270209 };
  private width = 1280;
  private height = 720;
  private initialized = false;
  private updraftBoost = 0;

  constructor() {
    for (let i = 0; i < MAX_POOL; i++) {
      this.pool.push(this.createBlankParticle(i));
    }
  }

  private createBlankParticle(i: number): PetalParticle {
    const isDust = i >= MAX_PETALS;
    const kind: PetalParticle['kind'] = isDust ? 'gold-dust' : i % 2 === 0 ? 'peach' : 'apricot';
    let origin: PetalOriginBranch = 'gold-ambient';
    if (kind === 'peach') {
      origin = i % 4 === 0 ? 'peach-top-left' : 'peach-bottom-left';
    } else if (kind === 'apricot') {
      origin = i % 4 === 1 ? 'apricot-top-right' : 'apricot-bottom-right';
    }
    return {
      x: 0,
      y: 0,
      rotation: (i * 0.9) % (Math.PI * 2),
      scale: 0.62 + (i % 5) * 0.13,
      velocityX: 0,
      velocityY: 0,
      angularVelocity: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 4) * 0.24),
      opacity: 0,
      lifetime: 0,
      maxLifetime: 7.5 + (i % 6) * 1.65,
      kind,
      origin,
      depth: 0.52 + (i % 5) * 0.14,
      swayPhase: i * 1.37,
      drag: 0.78 + (i % 4) * 0.05,
    };
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(320, width);
    this.height = Math.max(320, height);
    if (!this.initialized) {
      this.initialized = true;
      for (let i = 0; i < this.pool.length; i++) {
        this.respawn(this.pool[i], true);
      }
    }
  }

  public triggerUpdraft(strength = 1): void {
    this.updraftBoost = Math.min(1.4, Math.max(this.updraftBoost, strength));
  }

  public getPoolSnapshot(): readonly PetalParticle[] {
    return this.pool;
  }

  private respawn(p: PetalParticle, initialSpread: boolean): void {
    const r1 = nextDetRand(this.rng);
    const r2 = nextDetRand(this.rng);
    const r3 = nextDetRand(this.rng);

    if (p.kind === 'gold-dust') {
      // Luminous golden dust clustered gently around Bronze Drum, Gift Box & right valley
      p.x = this.width * (0.48 + r1 * 0.46);
      p.y = initialSpread ? this.height * (0.18 + r2 * 0.68) : this.height * (0.64 + r2 * 0.26);
      p.velocityX = (r3 - 0.5) * 12;
      p.velocityY = -(11 + r1 * 15) * p.depth;
      p.scale = 0.55 + r2 * 0.85;
    } else {
      // Strictly anchored corner blossom branch origins matching HeroScene.tsx SwayingBlossomBranch placements!
      switch (p.origin) {
        case 'peach-top-left':
          p.x = this.width * (0.015 + r1 * 0.125);
          p.y = this.height * (0.04 + r2 * 0.17);
          p.velocityX = 16 + r3 * 18;
          p.velocityY = (18 + r1 * 16) * p.depth;
          break;
        case 'peach-bottom-left':
          p.x = this.width * (0.015 + r1 * 0.12);
          p.y = this.height * (0.78 + r2 * 0.16);
          p.velocityX = 20 + r3 * 16;
          p.velocityY = -(10 + r1 * 12) * p.depth; // lifted softly off lower branch by dawn breeze
          break;
        case 'apricot-top-right':
          p.x = this.width * (0.86 + r1 * 0.125);
          p.y = this.height * (0.04 + r2 * 0.17);
          p.velocityX = -(14 + r3 * 18);
          p.velocityY = (19 + r1 * 16) * p.depth;
          break;
        case 'apricot-bottom-right':
        default:
          p.x = this.width * (0.86 + r1 * 0.12);
          p.y = this.height * (0.78 + r2 * 0.16);
          p.velocityX = -(16 + r3 * 16);
          p.velocityY = -(8 + r1 * 12) * p.depth;
          break;
      }

      // On initial spread advance deterministically slightly along trajectory so particles originate visibly near branches
      if (initialSpread) {
        const preStep = r3 * 2.8;
        p.x += p.velocityX * preStep;
        p.y += p.velocityY * preStep;
      }
      p.scale = 0.62 + r2 * 0.58;
    }

    p.rotation = r1 * Math.PI * 2;
    p.lifetime = initialSpread ? r3 * p.maxLifetime * 0.72 : 0;
  }

  public stepAndRender(
    canvasCtx: CanvasRenderingContext2D,
    frame: EngineFrameContext,
  ): void {
    const { dtSec, elapsedSec, pointer, timeline, config, isReducedMotion } = frame;
    canvasCtx.clearRect(0, 0, this.width, this.height);

    if (isReducedMotion || !config.enabled || config.quality === 'static' || !config.petals.enabled || config.petals.maxParticles <= 0) {
      return;
    }

    const tierPetalCap = config.quality === 'high' ? 20 : config.quality === 'balanced' ? 12 : 6;
    const activePetals = Math.min(MAX_PETALS, tierPetalCap, config.petals.maxParticles);
    const activeDust = config.quality === 'high' ? 14 : config.quality === 'balanced' ? 8 : 3;

    this.updraftBoost = Math.max(0, this.updraftBoost - dtSec * 0.55);
    const totalUpdraft = this.updraftBoost + timeline.reunionIntensity * 0.45 + timeline.blessingIntensity * 0.6;

    const pointerPxX = (pointer.viewportX / 100) * this.width;
    const pointerPxY = (pointer.viewportY / 100) * this.height;

    for (let i = 0; i < MAX_POOL; i++) {
      const p = this.pool[i];
      const isDust = p.kind === 'gold-dust';
      if (!isDust && i >= activePetals) continue;
      if (isDust && i - MAX_PETALS >= activeDust) continue;

      p.lifetime += dtSec;
      if (p.lifetime >= p.maxLifetime) {
        this.respawn(p, false);
      }

      // Query shared deterministic spatial/time WindField at particle's actual normalized stage coordinate!
      const nx = Math.min(1, Math.max(0, p.x / this.width));
      const ny = Math.min(1, Math.max(0, p.y / this.height));
      const wind = sampleFrameWind(frame, nx, ny);

      const windDriftX = wind.vx * 42 * p.depth + Math.sin(elapsedSec * 1.05 + p.swayPhase) * (10 + wind.gust * 12) * p.depth;
      const windDriftY = wind.vy * 22 * p.depth;
      const liftY = isDust ? -totalUpdraft * 24 : -totalUpdraft * 12;

      // Subtle interactive pointer wake (never blocks CTA)
      if (config.petals.interactiveWind && pointer.isInsideHero) {
        const dx = p.x - pointerPxX;
        const dy = p.y - pointerPxY;
        const distSq = dx * dx + dy * dy;
        if (distSq < 18000 && distSq > 4) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / 134) * 58 * dtSec;
          p.velocityX += (dx / dist) * force + pointer.velocityX * 2.1 * dtSec;
          p.velocityY += (dy / dist) * force + pointer.velocityY * 1.8 * dtSec;
        }
      }

      // Aerodynamic drag & gentle gravity settling
      p.velocityX *= Math.pow(p.drag, dtSec);
      if (!isDust) {
        const terminalVy = (22 + p.depth * 14) * (1 - wind.gust * 0.25);
        p.velocityY += (terminalVy - p.velocityY) * Math.min(1, dtSec * 1.35);
      }

      p.x += (p.velocityX + windDriftX) * dtSec;
      p.y += (p.velocityY + windDriftY + liftY) * dtSec;
      p.rotation += (p.angularVelocity + wind.vx * 0.75) * dtSec;

      if (p.y > this.height + 28 || p.y < -48 || p.x < -48 || p.x > this.width + 48) {
        this.respawn(p, false);
      }

      const lifeRatio = p.lifetime / p.maxLifetime;
      const fade = Math.min(1, lifeRatio / 0.14) * Math.min(1, (1 - lifeRatio) / 0.22);

      // Protect primary desktop H1 & CTA zone so drifting petals never obscure copy or buttons
      const inCtaZone =
        this.width >= 1024 &&
        p.x > this.width * 0.08 &&
        p.x < this.width * 0.44 &&
        p.y > this.height * 0.14 &&
        p.y < this.height * 0.80;
      p.opacity = fade * (isDust ? 0.74 : 0.82) * (inCtaZone ? 0.12 : 1);

      if (p.opacity <= 0.02) continue;

      canvasCtx.save();
      canvasCtx.globalAlpha = p.opacity;
      canvasCtx.translate(p.x, p.y);
      canvasCtx.rotate(p.rotation);

      if (isDust) {
        const r = 2.4 * p.scale;
        const grad = canvasCtx.createRadialGradient(0, 0, 0, 0, 0, r * 2.5);
        grad.addColorStop(0, '#FFF6DA');
        grad.addColorStop(0.45, 'rgba(255, 228, 160, 0.68)');
        grad.addColorStop(1, 'rgba(233, 184, 77, 0)');
        canvasCtx.fillStyle = grad;
        canvasCtx.beginPath();
        canvasCtx.arc(0, 0, r * 2.5, 0, Math.PI * 2);
        canvasCtx.fill();
      } else {
        const flutter = 0.52 + 0.48 * Math.abs(Math.cos(elapsedSec * 2.5 + p.swayPhase));
        canvasCtx.scale(p.scale, p.scale * flutter);
        canvasCtx.fillStyle = p.kind === 'peach' ? '#F69BA9' : '#FFD452';
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, -6.5);
        canvasCtx.bezierCurveTo(5.6, -2.8, 6.4, 3.6, 0, 7.5);
        canvasCtx.bezierCurveTo(-6.4, 3.6, -5.6, -2.8, 0, -6.5);
        canvasCtx.fill();
        canvasCtx.fillStyle = p.kind === 'peach' ? 'rgba(255,232,238,0.55)' : 'rgba(255,248,210,0.6)';
        canvasCtx.beginPath();
        canvasCtx.ellipse(0, -1, 2.0, 3.7, 0, 0, Math.PI * 2);
        canvasCtx.fill();
      }

      canvasCtx.restore();
    }
  }
}
