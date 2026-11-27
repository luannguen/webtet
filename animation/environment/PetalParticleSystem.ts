import type { EngineFrameContext } from '../engine/types';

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
  depth: number; // 0.4..1.2
  swayPhase: number;
}

const MAX_POOL = 42;

/**
 * Pooled zero-allocation Canvas 2D Petal & Golden Dust Particle Engine (§28 & §30).
 * - Fixed object pool (never allocates per frame, zero DOM leaks).
 * - Desktop: up to 22 petals + 16 golden dust motes; Mobile: up to 6 petals + 6 dust.
 * - Supports interactive pointer wind push & Reunion/Unboxing gentle upward blossom lift.
 */
export class PetalParticleSystem {
  private readonly pool: PetalParticle[] = [];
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
    const kind: PetalParticle['kind'] =
      i < 24 ? (i % 2 === 0 ? 'peach' : 'apricot') : 'gold-dust';
    return {
      x: 0,
      y: 0,
      rotation: (i * 0.9) % (Math.PI * 2),
      scale: 0.65 + (i % 5) * 0.14,
      velocityX: 0,
      velocityY: 0,
      angularVelocity: (i % 2 === 0 ? 1 : -1) * (0.4 + (i % 4) * 0.25),
      opacity: 0,
      lifetime: 0,
      maxLifetime: 9 + (i % 6) * 2.1,
      kind,
      depth: 0.5 + (i % 5) * 0.16,
      swayPhase: i * 1.37,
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

  private respawn(p: PetalParticle, initialSpread: boolean): void {
    if (p.kind === 'gold-dust') {
      // Cluster luminous golden motes primarily around Bronze Drum & Gift Box region (48..92% X)
      p.x = this.width * (0.45 + Math.random() * 0.52);
      p.y = initialSpread ? this.height * (0.15 + Math.random() * 0.72) : this.height * (0.62 + Math.random() * 0.28);
      p.velocityX = (Math.random() - 0.5) * 14;
      p.velocityY = -(12 + Math.random() * 18) * p.depth;
      p.scale = 0.55 + Math.random() * 0.9;
    } else {
      // Peach petals drift from left; Apricot petals drift from right
      const fromLeft = p.kind === 'peach';
      p.x = initialSpread
        ? Math.random() * this.width
        : fromLeft
          ? Math.random() * this.width * 0.45
          : this.width * (0.55 + Math.random() * 0.45);
      p.y = initialSpread ? Math.random() * this.height : -18 - Math.random() * 48;
      p.velocityX = (fromLeft ? 16 : -14) + (Math.random() - 0.5) * 18;
      p.velocityY = (24 + Math.random() * 24) * p.depth;
      p.scale = 0.65 + Math.random() * 0.65;
    }
    p.rotation = Math.random() * Math.PI * 2;
    p.lifetime = initialSpread ? Math.random() * p.maxLifetime : 0;
  }

  public stepAndRender(
    canvasCtx: CanvasRenderingContext2D,
    frame: EngineFrameContext,
  ): void {
    const { dtSec, elapsedSec, pointer, timeline, config, isReducedMotion } = frame;
    canvasCtx.clearRect(0, 0, this.width, this.height);

    if (isReducedMotion || !config.petals.enabled || config.petals.maxParticles <= 0) {
      return;
    }

    const activePetals = Math.min(24, config.petals.maxParticles);
    const activeDust = config.quality === 'high' ? 16 : config.quality === 'balanced' ? 10 : 4;

    this.updraftBoost = Math.max(0, this.updraftBoost - dtSec * 0.55);
    const totalUpdraft = this.updraftBoost + timeline.reunionIntensity * 0.5 + timeline.blessingIntensity * 0.7;

    const pointerPxX = (pointer.viewportX / 100) * this.width;
    const pointerPxY = (pointer.viewportY / 100) * this.height;

    for (let i = 0; i < MAX_POOL; i++) {
      const p = this.pool[i];
      const isDust = p.kind === 'gold-dust';
      if (!isDust && i >= activePetals) continue;
      if (isDust && i - 24 >= activeDust) continue;

      p.lifetime += dtSec;
      if (p.lifetime >= p.maxLifetime) {
        this.respawn(p, false);
      }

      // Natural spring breeze wave
      const windX = Math.sin(elapsedSec * 0.85 + p.swayPhase) * 18 * p.depth;
      const liftY = isDust ? -totalUpdraft * 28 : -totalUpdraft * 16;

      // Interactive pointer breeze impulse inside decorative right/edge zones
      if (config.petals.interactiveWind && pointer.isInsideHero) {
        const dx = p.x - pointerPxX;
        const dy = p.y - pointerPxY;
        const distSq = dx * dx + dy * dy;
        if (distSq < 19600 && distSq > 4) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / 140) * 65 * dtSec;
          p.velocityX += (dx / dist) * force + pointer.velocityX * 2.4 * dtSec;
          p.velocityY += (dy / dist) * force + pointer.velocityY * 2.0 * dtSec;
        }
      }

      // Gentle damping back to terminal drift
      p.velocityX *= Math.pow(0.86, dtSec);
      if (!isDust) {
        p.velocityY += (30 * p.depth - p.velocityY) * Math.min(1, dtSec * 1.4);
      }

      p.x += (p.velocityX + windX) * dtSec;
      p.y += (p.velocityY + liftY) * dtSec;
      p.rotation += p.angularVelocity * dtSec;

      if (p.y > this.height + 30 || p.y < -60 || p.x < -60 || p.x > this.width + 60) {
        this.respawn(p, false);
      }

      const lifeRatio = p.lifetime / p.maxLifetime;
      const fade = Math.min(1, lifeRatio / 0.14) * Math.min(1, (1 - lifeRatio) / 0.2);

      // Avoid occluding left Content Safe Zone text on desktop
      const inTextZone = this.width >= 1024 && p.x > this.width * 0.08 && p.x < this.width * 0.43 && p.y > this.height * 0.14 && p.y < this.height * 0.78;
      p.opacity = fade * (isDust ? 0.78 : 0.84) * (inTextZone ? 0.25 : 1);

      if (p.opacity <= 0.02) continue;

      canvasCtx.save();
      canvasCtx.globalAlpha = p.opacity;
      canvasCtx.translate(p.x, p.y);
      canvasCtx.rotate(p.rotation);

      if (isDust) {
        const r = 2.6 * p.scale;
        const grad = canvasCtx.createRadialGradient(0, 0, 0, 0, 0, r * 2.6);
        grad.addColorStop(0, '#FFF6DA');
        grad.addColorStop(0.45, 'rgba(255, 228, 160, 0.72)');
        grad.addColorStop(1, 'rgba(233, 184, 77, 0)');
        canvasCtx.fillStyle = grad;
        canvasCtx.beginPath();
        canvasCtx.arc(0, 0, r * 2.6, 0, Math.PI * 2);
        canvasCtx.fill();
      } else {
        // Painted blossom petal silhouette with subtle depth flip
        const flutter = 0.55 + 0.45 * Math.abs(Math.cos(elapsedSec * 2.4 + p.swayPhase));
        canvasCtx.scale(p.scale, p.scale * flutter);
        canvasCtx.fillStyle = p.kind === 'peach' ? '#F69BA9' : '#FFD452';
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, -7);
        canvasCtx.bezierCurveTo(6, -3, 7, 4, 0, 8);
        canvasCtx.bezierCurveTo(-7, 4, -6, -3, 0, -7);
        canvasCtx.fill();
        canvasCtx.fillStyle = p.kind === 'peach' ? 'rgba(255,232,238,0.55)' : 'rgba(255,248,210,0.6)';
        canvasCtx.beginPath();
        canvasCtx.ellipse(0, -1, 2.2, 4, 0, 0, Math.PI * 2);
        canvasCtx.fill();
      }

      canvasCtx.restore();
    }
  }
}
