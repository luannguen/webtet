import React, { useEffect, useRef } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import {
  getCanvas2DRenderScale,
  LacBirdFormation,
  PetalParticleSystem,
  SwallowFlock,
  seasonalEngine,
  type EntranceSnapshot,
  type ResolvedHeroAnchors,
} from '@animation/index';

export interface EntranceVfxFrameState {
  snap: EntranceSnapshot;
  anchors: ResolvedHeroAnchors;
}

interface BirdsAndPetalsLayerProps {
  className?: string;
  entranceVfxRef?: React.RefObject<EntranceVfxFrameState | null>;
  suppressSwallows?: boolean;
  suppressEntranceVfx?: boolean;
}

interface SparkleMote {
  xFrac: number;
  yFrac: number;
  periodSec: number;
  phaseOffset: number;
  size: number;
}

// Sparse restrained golden sparkles resting between soft 1.1s twinkles; periods divide 30s cleanly -> 0 loop jump!
const SPARKLE_ANCHORS: readonly SparkleMote[] = [
  { xFrac: 0.56, yFrac: 0.24, periodSec: 7.5, phaseOffset: 0.8, size: 6.5 },
  { xFrac: 0.72, yFrac: 0.19, periodSec: 10.0, phaseOffset: 3.2, size: 7.5 },
  { xFrac: 0.86, yFrac: 0.34, periodSec: 10.0, phaseOffset: 5.4, size: 6.5 },
  { xFrac: 0.65, yFrac: 0.46, periodSec: 15.0, phaseOffset: 2.0, size: 5.8 },
  { xFrac: 0.79, yFrac: 0.54, periodSec: 7.5, phaseOffset: 4.1, size: 7.0 },
  { xFrac: 0.61, yFrac: 0.62, periodSec: 15.0, phaseOffset: 8.6, size: 5.8 },
];

// Deterministic seeded emergence dust & takeoff feather-spark offsets (zero per-frame allocations!)
const DRAGON_EMERGENCE_SEEDS = [
  { dx: -28, dy: 8, vx: -18, vy: -46, r: 3.4, delay: 0.0 },
  { dx: -12, dy: 14, vx: 12, vy: -58, r: 2.6, delay: 0.08 },
  { dx: 6, dy: 10, vx: 26, vy: -64, r: 3.1, delay: 0.14 },
  { dx: 22, dy: 4, vx: 38, vy: -52, r: 2.4, delay: 0.2 },
  { dx: -20, dy: -6, vx: -8, vy: -72, r: 2.9, delay: 0.26 },
  { dx: 14, dy: -4, vx: 22, vy: -78, r: 2.2, delay: 0.32 },
  { dx: 34, dy: 12, vx: 44, vy: -42, r: 3.0, delay: 0.12 },
  { dx: -4, dy: 18, vx: 16, vy: -66, r: 2.1, delay: 0.18 },
  { dx: 28, dy: -10, vx: 34, vy: -74, r: 2.7, delay: 0.28 },
  { dx: -36, dy: 2, vx: -22, vy: -48, r: 2.3, delay: 0.22 },
  { dx: 8, dy: -14, vx: 28, vy: -84, r: 2.5, delay: 0.36 },
  { dx: -10, dy: 4, vx: 6, vy: -62, r: 3.2, delay: 0.06 },
] as const;

const PHOENIX_TAKEOFF_SEEDS = [
  { dx: -22, dy: -4, vx: -36, vy: -58, r: 3.0, warm: true, delay: 0.0 },
  { dx: -8, dy: -10, vx: -18, vy: -74, r: 2.5, warm: false, delay: 0.06 },
  { dx: 10, dy: -6, vx: 14, vy: -68, r: 3.2, warm: true, delay: 0.1 },
  { dx: 26, dy: 0, vx: 34, vy: -54, r: 2.4, warm: false, delay: 0.14 },
  { dx: -16, dy: 6, vx: -28, vy: -44, r: 2.6, warm: true, delay: 0.18 },
  { dx: 4, dy: -14, vx: -6, vy: -82, r: 2.8, warm: true, delay: 0.22 },
  { dx: 18, dy: -12, vx: 24, vy: -72, r: 2.2, warm: false, delay: 0.26 },
  { dx: -28, dy: -12, vx: -42, vy: -62, r: 2.3, warm: true, delay: 0.12 },
  { dx: 30, dy: -8, vx: 38, vy: -48, r: 2.6, warm: true, delay: 0.2 },
  { dx: -2, dy: 4, vx: 4, vy: -60, r: 2.9, warm: false, delay: 0.08 },
] as const;

/**
 * LX-V2-03 + LX-V2-04 High-FPS Canvas 2D Atmospheric Layer:
 * - Photoreal Barn Swallows (Chim Én) rendered from Blender 5.3 Cycles 8-frame transparent sprite atlas
 *   (ZERO flat Canvas polygon/V-shape birds!), strictly clipped clear of mobile & desktop copy safe zones.
 * - Stylized Đông Sơn antique-bronze Lạc Birds gliding calmly in distant sky.
 * - Pooled falling Peach/Apricot Petals + Golden Dust + Sparse Metallic Sparkles.
 * Driven strictly by the unified seasonalEngine rAF loop.
 */
export const BirdsAndPetalsLayer: React.FC<BirdsAndPetalsLayerProps> = React.memo(
  ({ className = '', entranceVfxRef, suppressSwallows = false, suppressEntranceVfx = false }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const atlasImgRef = useRef<HTMLImageElement | null>(null);
    const swallowsRef = useRef<SwallowFlock | null>(null);
    const lacBirdsRef = useRef<LacBirdFormation | null>(null);
    const petalsRef = useRef<PetalParticleSystem | null>(null);
    const suppressSwallowsRef = useRef(suppressSwallows);
    const suppressEntranceVfxRef = useRef(suppressEntranceVfx);
    suppressSwallowsRef.current = suppressSwallows;
    suppressEntranceVfxRef.current = suppressEntranceVfx;

    if (!swallowsRef.current) swallowsRef.current = new SwallowFlock();
    if (!lacBirdsRef.current) lacBirdsRef.current = new LacBirdFormation();
    if (!petalsRef.current) petalsRef.current = new PetalParticleSystem();

    useEffect(() => {
      const img = new Image();
      img.decoding = 'async';
      img.src = ASSET_REGISTRY.swallows.atlas;
      img.onload = () => {
        atlasImgRef.current = img;
      };
    }, []);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;

      let cachedW = 1280;
      let cachedH = 720;
      let appliedScale = getCanvas2DRenderScale(seasonalEngine.getConfig().quality, window.devicePixelRatio || 1);
      let isInView = true;

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        cachedW = Math.max(1, rect.width);
        cachedH = Math.max(1, rect.height);
        appliedScale = getCanvas2DRenderScale(seasonalEngine.getConfig().quality, window.devicePixelRatio || 1);
        canvas.width = Math.round(cachedW * appliedScale);
        canvas.height = Math.round(cachedH * appliedScale);
        ctx2d.setTransform(appliedScale, 0, 0, appliedScale, 0, 0);
        petalsRef.current!.resize(cachedW, cachedH);
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
      const io = new IntersectionObserver(
        (entries) => {
          isInView = Boolean(entries[0]?.isIntersecting);
        },
        { rootMargin: '120px' },
      );
      io.observe(canvas);
      const unsubCfg = seasonalEngine.subscribeConfig((cfg) => {
        const nextScale = getCanvas2DRenderScale(cfg.quality, window.devicePixelRatio || 1);
        if (Math.abs(nextScale - appliedScale) > 0.01) {
          resize();
        }
      });

      const drawLacBird = (
        c: CanvasRenderingContext2D,
        x: number,
        y: number,
        scale: number,
        tiltDeg: number,
        opacity: number,
      ) => {
        c.save();
        c.globalAlpha = opacity;
        c.translate(x, y);
        c.rotate((tiltDeg * Math.PI) / 180);
        c.scale(scale, scale);
        c.fillStyle = '#D9A74A';
        c.beginPath();
        c.moveTo(26, 0);
        c.quadraticCurveTo(13, -2.8, 4, -1.8);
        c.quadraticCurveTo(-4, -11, -15, -12);
        c.quadraticCurveTo(-7, -4.5, -7.5, 0);
        c.quadraticCurveTo(-18, -1, -28, -4.5);
        c.quadraticCurveTo(-19, 2.8, -9.5, 3.8);
        c.quadraticCurveTo(-19, 8.5, -25, 12);
        c.quadraticCurveTo(-12, 9.5, -3.5, 4.5);
        c.quadraticCurveTo(6, 4.5, 15, 2.8);
        c.closePath();
        c.fill();
        c.restore();
      };

      const drawSparkle = (c: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) => {
        c.save();
        c.globalAlpha = alpha;
        c.translate(x, y);
        const grad = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.9);
        grad.addColorStop(0, '#FFFDF2');
        grad.addColorStop(0.35, 'rgba(255, 228, 160, 0.72)');
        grad.addColorStop(1, 'rgba(233, 184, 77, 0)');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(0, 0, r * 1.9, 0, Math.PI * 2);
        c.fill();

        // Delicate 4-point calligraphic star glint
        c.fillStyle = '#FFF7DE';
        c.beginPath();
        c.moveTo(0, -r * 1.45);
        c.quadraticCurveTo(r * 0.16, -r * 0.16, r * 1.45, 0);
        c.quadraticCurveTo(r * 0.16, r * 0.16, 0, r * 1.45);
        c.quadraticCurveTo(-r * 0.16, r * 0.16, -r * 1.45, 0);
        c.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r * 1.45);
        c.closePath();
        c.fill();
        c.restore();
      };

      const unsub = seasonalEngine.subscribeFrame((frame) => {
        if (!isInView || document.hidden) return;
        const w = cachedW;
        const h = cachedH;
        if (w <= 0 || h <= 0) return;

        // 1. Step & render pooled petals + golden dust (clears canvas)
        if (frame.config.layers.vfx) {
          petalsRef.current!.stepAndRender(ctx2d, frame);
        } else {
          ctx2d.clearRect(0, 0, w, h);
        }

        // 2. Sparse soft golden metallic sparkles (bounded 30s reversible cycle, dropped on low/static tier!)
        if (
          frame.config.layers.vfx &&
          frame.config.petals.sparkleEnabled &&
          (frame.config.quality === 'high' || frame.config.quality === 'balanced') &&
          !frame.isReducedMotion &&
          w >= 1024
        ) {
          const cycleT = frame.timeline.cycleTime; // strictly 0..30s -> 100% seamless across 29.9s -> 30.0s wrap!
          const boost = 0.68 + frame.config.lighting.bloomIntensity * 0.42 + frame.timeline.blessingIntensity * 0.32;
          const spLimit = frame.config.quality === 'high' ? SPARKLE_ANCHORS.length : 3;
          for (let idx = 0; idx < spLimit; idx++) {
            const sp = SPARKLE_ANCHORS[idx];
            const localT = (cycleT + sp.phaseOffset) % sp.periodSec;
            if (localT < 1.1) {
              const env = Math.sin((localT / 1.1) * Math.PI);
              drawSparkle(ctx2d, sp.xFrac * w, sp.yFrac * h, sp.size * (0.75 + env * 0.32), env * 0.68 * boost);
            }
          }
        }

        // 2b. LX-V2-VFX-01 One-Shot Entrance FX (strictly state === 'INTRO', NEVER replays at 30s loop wrap!)
        const entVfx = entranceVfxRef?.current;
        if (
          !suppressEntranceVfxRef.current &&
          entVfx &&
          entVfx.snap.state === 'INTRO' &&
          frame.config.layers.vfx &&
          frame.config.enabled &&
          frame.config.quality !== 'static' &&
          !frame.isReducedMotion &&
          w >= 1024
        ) {
          const tIntro = entVfx.snap.introActiveSec;
          const tierCountScale = frame.config.quality === 'high' ? 1.0 : frame.config.quality === 'balanced' ? 0.6 : 0.35;

          // Dragon ground emergence mist & golden dust around anchors.points.groundLaunch (0.15..2.80s)
          if (tIntro >= 0.15 && tIntro <= 2.8) {
            const u = (tIntro - 0.15) / 2.65;
            const env = Math.sin(u * Math.PI);
            const gx = entVfx.anchors.points.groundLaunch.cssX + w * 0.025;
            const gy = entVfx.anchors.points.groundLaunch.cssY - h * 0.02;

            // Soft localized ground mist bloom strictly at emergence rocks (never covers left text/CTA or gift box)
            ctx2d.save();
            ctx2d.globalAlpha = env * 0.32;
            const mistGrad = ctx2d.createRadialGradient(gx, gy, 4, gx, gy, 92 * (0.7 + u * 0.55));
            mistGrad.addColorStop(0, 'rgba(255, 232, 168, 0.72)');
            mistGrad.addColorStop(0.5, 'rgba(242, 198, 128, 0.28)');
            mistGrad.addColorStop(1, 'rgba(242, 198, 128, 0)');
            ctx2d.fillStyle = mistGrad;
            ctx2d.beginPath();
            ctx2d.arc(gx, gy, 92 * (0.7 + u * 0.55), 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.restore();

            const count = Math.max(3, Math.round(DRAGON_EMERGENCE_SEEDS.length * tierCountScale));
            for (let i = 0; i < count; i++) {
              const s = DRAGON_EMERGENCE_SEEDS[i];
              const localU = Math.min(1, Math.max(0, (u - s.delay) / Math.max(0.25, 1 - s.delay)));
              if (localU <= 0 || localU >= 1) continue;
              const pAlpha = Math.sin(localU * Math.PI) * 0.78;
              const px = gx + s.dx + s.vx * localU * 1.45;
              const py = gy + s.dy + s.vy * localU * 1.55;
              drawSparkle(ctx2d, px, py, s.r * (0.7 + localU * 0.45), pAlpha);
            }
          }

          // Phoenix rooftop takeoff wing-gust & golden-crimson feather sparks around anchors.points.pavilionRoof (1.90..3.85s)
          if (tIntro >= 1.9 && tIntro <= 3.85) {
            const u = (tIntro - 1.9) / 1.95;
            const env = Math.sin(u * Math.PI);
            const rx = entVfx.anchors.points.pavilionRoof.cssX;
            const ry = entVfx.anchors.points.pavilionRoof.cssY - 12;

            // Subtle warm takeoff wing-gust puff above pavilion crest
            ctx2d.save();
            ctx2d.globalAlpha = env * 0.28;
            const gustGrad = ctx2d.createRadialGradient(rx, ry, 2, rx, ry, 74 * (0.65 + u * 0.5));
            gustGrad.addColorStop(0, 'rgba(255, 224, 146, 0.75)');
            gustGrad.addColorStop(0.55, 'rgba(255, 148, 72, 0.24)');
            gustGrad.addColorStop(1, 'rgba(255, 148, 72, 0)');
            ctx2d.fillStyle = gustGrad;
            ctx2d.beginPath();
            ctx2d.arc(rx, ry, 74 * (0.65 + u * 0.5), 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.restore();

            const count = Math.max(3, Math.round(PHOENIX_TAKEOFF_SEEDS.length * tierCountScale));
            for (let i = 0; i < count; i++) {
              const s = PHOENIX_TAKEOFF_SEEDS[i];
              const localU = Math.min(1, Math.max(0, (u - s.delay) / Math.max(0.25, 1 - s.delay)));
              if (localU <= 0 || localU >= 1) continue;
              const pAlpha = Math.sin(localU * Math.PI) * 0.82;
              const px = rx + s.dx + s.vx * localU * 1.35;
              const py = ry + s.dy + s.vy * localU * 1.45;
              if (s.warm) {
                drawSparkle(ctx2d, px, py, s.r * (0.75 + localU * 0.35), pAlpha);
              } else {
                // Tiny delicate crimson-gold feather glint
                ctx2d.save();
                ctx2d.globalAlpha = pAlpha * 0.85;
                ctx2d.translate(px, py);
                ctx2d.rotate(localU * 2.4 + i);
                ctx2d.fillStyle = '#FFAD5C';
                ctx2d.beginPath();
                ctx2d.ellipse(0, 0, s.r * 1.4, s.r * 0.55, 0, 0, Math.PI * 2);
                ctx2d.fill();
                ctx2d.restore();
              }
            }
          }
        }

        // 3. Background Đông Sơn Lạc Birds (calm antique bronze silhouette far behind drum)
        if (frame.config.layers.swallows && frame.config.birds.enabled && w >= 768) {
          const lacBirds = lacBirdsRef.current!.evaluate(frame);
          const lacBaseScale = Math.max(0.55, Math.min(1.0, w / 1440));
          for (const lb of lacBirds) {
            drawLacBird(
              ctx2d,
              (lb.x / 100) * w,
              (lb.y / 100) * h,
              lb.scale * lacBaseScale,
              lb.tiltDeg,
              lb.opacity,
            );
          }
        }

        // 4. Natural Barn Swallows from torso-registered 4x2 supplied-artwork atlas (LX-V2-SWALLOW-01 / 2.5.5)
        // Distinct from distant antique-gold Đông Sơn Lạc birds above: blue-black back, red throat, ivory belly, fork tail.
        const atlas = atlasImgRef.current;
        if (!suppressSwallowsRef.current && frame.config.layers.swallows && (frame.config.birds.enabled || frame.isReducedMotion) && atlas) {
          const swallows = swallowsRef.current!.evaluate(frame);
          const isMobile = w < 768;
          const baseDrawPx = isMobile ? 56 : Math.max(70, Math.min(114, w * 0.072));
          const cellW = Math.floor(atlas.naturalWidth / 4) || 320;
          const cellH = Math.floor(atlas.naturalHeight / 2) || 320;

          for (let i = 0; i < swallows.length; i++) {
            const sw = swallows[i];
            // Safe-zone guard: on mobile keep swallows strictly in bottom artwork band so copy/stats stay 100% clean!
            const sx = (sw.x / 100) * w;
            const sy = isMobile ? h * (0.68 + (sw.y / 100) * 0.24) : (sw.y / 100) * h;

            // Desktop Content Safe Zone guard (x < 43.5% & y in 13..80%)
            const inDesktopTextZone = !isMobile && sx < w * 0.435 && sy > h * 0.13 && sy < h * 0.80;
            if (inDesktopTextZone) continue;

            // Select torso-registered pose cell (0..5 continuous 6-frame flap, 6 sleek soar glide, 7 banking turn)
            let cellIdx = 6;
            if (sw.state === 'Gliding' || frame.isReducedMotion) {
              cellIdx = 6;
            } else if (sw.isBanking) {
              cellIdx = 7;
            } else {
              cellIdx = Math.floor(sw.flapPhase01 * 6) % 6;
            }

            const srcCol = cellIdx % 4;
            const srcRow = Math.floor(cellIdx / 4);
            const drawSize = baseDrawPx * sw.scale;

            ctx2d.save();
            ctx2d.globalAlpha = sw.opacity;
            ctx2d.translate(sx, sy);
            ctx2d.rotate((sw.angleDeg * Math.PI) / 180);
            ctx2d.scale(sw.flipX ? -1 : 1, 1);
            ctx2d.drawImage(
              atlas,
              srcCol * cellW,
              srcRow * cellH,
              cellW,
              cellH,
              -drawSize * 0.5,
              -drawSize * 0.5,
              drawSize,
              drawSize,
            );
            ctx2d.restore();
          }
        }
      });

      return () => {
        unsub();
        unsubCfg();
        ro.disconnect();
        io.disconnect();
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        className={`pointer-events-none h-full w-full ${className}`}
        aria-hidden="true"
      />
    );
  },
);
BirdsAndPetalsLayer.displayName = 'BirdsAndPetalsLayer';
