import React, { useEffect, useRef } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import {
  getCanvas2DRenderScale,
  LacBirdFormation,
  PetalParticleSystem,
  SwallowFlock,
  seasonalEngine,
} from '@animation/index';

interface BirdsAndPetalsLayerProps {
  className?: string;
}

interface SparkleMote {
  xFrac: number;
  yFrac: number;
  periodSec: number;
  phaseOffset: number;
  size: number;
}

// Sparse restrained golden sparkles resting 4..10s between soft 0.9s twinkles on drum/product/creature highlights
const SPARKLE_ANCHORS: readonly SparkleMote[] = [
  { xFrac: 0.56, yFrac: 0.24, periodSec: 8.6, phaseOffset: 0.4, size: 7 },
  { xFrac: 0.72, yFrac: 0.19, periodSec: 10.2, phaseOffset: 2.7, size: 8 },
  { xFrac: 0.86, yFrac: 0.34, periodSec: 9.4, phaseOffset: 5.1, size: 7 },
  { xFrac: 0.65, yFrac: 0.46, periodSec: 11.4, phaseOffset: 1.9, size: 6 },
  { xFrac: 0.79, yFrac: 0.54, periodSec: 8.8, phaseOffset: 6.3, size: 8 },
  { xFrac: 0.61, yFrac: 0.62, periodSec: 12.0, phaseOffset: 3.8, size: 6 },
];

/**
 * LX-V2-03 + LX-V2-04 High-FPS Canvas 2D Atmospheric Layer:
 * - Photoreal Barn Swallows (Chim Én) rendered from Blender 5.3 Cycles 8-frame transparent sprite atlas
 *   (ZERO flat Canvas polygon/V-shape birds!), strictly clipped clear of mobile & desktop copy safe zones.
 * - Stylized Đông Sơn antique-bronze Lạc Birds gliding calmly in distant sky.
 * - Pooled falling Peach/Apricot Petals + Golden Dust + Sparse Metallic Sparkles.
 * Driven strictly by the unified seasonalEngine rAF loop.
 */
export const BirdsAndPetalsLayer: React.FC<BirdsAndPetalsLayerProps> = React.memo(
  ({ className = '' }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const atlasImgRef = useRef<HTMLImageElement | null>(null);
    const swallowsRef = useRef<SwallowFlock | null>(null);
    const lacBirdsRef = useRef<LacBirdFormation | null>(null);
    const petalsRef = useRef<PetalParticleSystem | null>(null);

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

        // 2. Sparse soft golden metallic sparkles (never flashing in unison)
        if (
          frame.config.layers.vfx &&
          frame.config.petals.sparkleEnabled &&
          !frame.isReducedMotion &&
          w >= 1024
        ) {
          const boost = 0.7 + frame.config.lighting.bloomIntensity * 0.45 + frame.timeline.blessingIntensity * 0.35;
          for (const sp of SPARKLE_ANCHORS) {
            const localT = (frame.elapsedSec + sp.phaseOffset) % sp.periodSec;
            if (localT < 1.15) {
              const env = Math.sin((localT / 1.15) * Math.PI);
              drawSparkle(ctx2d, sp.xFrac * w, sp.yFrac * h, sp.size * (0.75 + env * 0.35), env * 0.72 * boost);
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
        if (frame.config.layers.swallows && (frame.config.birds.enabled || frame.isReducedMotion) && atlas) {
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
