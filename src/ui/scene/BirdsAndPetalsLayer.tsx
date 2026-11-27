import React, { useEffect, useRef } from 'react';
import {
  LacBirdFormation,
  PetalParticleSystem,
  SwallowFlock,
  seasonalEngine,
} from '@animation/index';

interface BirdsAndPetalsLayerProps {
  className?: string;
}

/**
 * Combined high-FPS Canvas 2D layer for:
 * - Articulated Spring Swallows (Chim Én) with real flapping wings & gliding flight states (§12)
 * - Stylized Đông Sơn Lạc Birds (Chim Lạc) gliding across upper background (§13)
 * - Pooled Peach/Apricot Falling Petals + Golden Dust + Interactive Spring Breeze (§28, §30)
 *
 * Uses a single Canvas surface driven by the unified SeasonalExperienceEngine loop.
 */
export const BirdsAndPetalsLayer: React.FC<BirdsAndPetalsLayerProps> = React.memo(
  ({ className = '' }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const swallowsRef = useRef<SwallowFlock | null>(null);
    const lacBirdsRef = useRef<LacBirdFormation | null>(null);
    const petalsRef = useRef<PetalParticleSystem | null>(null);

    if (!swallowsRef.current) swallowsRef.current = new SwallowFlock();
    if (!lacBirdsRef.current) lacBirdsRef.current = new LacBirdFormation();
    if (!petalsRef.current) petalsRef.current = new PetalParticleSystem();

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        petalsRef.current!.resize(rect.width, rect.height);
      };
      resize();
      window.addEventListener('resize', resize, { passive: true });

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
        c.fillStyle = '#E9B84D';
        c.beginPath();
        // Stylized Dong Son Lac Bird elongated beak, crest, swept wings & tail
        c.moveTo(28, 0);
        c.quadraticCurveTo(14, -3, 4, -2);
        c.quadraticCurveTo(-4, -12, -16, -13);
        c.quadraticCurveTo(-8, -5, -8, 0);
        c.quadraticCurveTo(-20, -1, -30, -5);
        c.quadraticCurveTo(-20, 3, -10, 4);
        c.quadraticCurveTo(-20, 9, -27, 13);
        c.quadraticCurveTo(-13, 10, -4, 5);
        c.quadraticCurveTo(6, 5, 16, 3);
        c.closePath();
        c.fill();
        c.restore();
      };

      const drawSwallow = (
        c: CanvasRenderingContext2D,
        x: number,
        y: number,
        scale: number,
        angleDeg: number,
        wingDeg: number,
        flipX: boolean,
        opacity: number,
      ) => {
        c.save();
        c.globalAlpha = opacity;
        c.translate(x, y);
        c.rotate((angleDeg * Math.PI) / 180);
        c.scale(flipX ? -scale : scale, scale);

        const wingRad = (wingDeg * Math.PI) / 180;

        // Back wing (pivoted at shoulder)
        c.save();
        c.translate(3, -3);
        c.rotate(-wingRad * 0.9 - 0.25);
        c.fillStyle = '#1B283C';
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-16, -24, -38, -28);
        c.quadraticCurveTo(-24, -10, -8, 4);
        c.closePath();
        c.fill();
        c.restore();

        // Deeply forked swallow tail
        c.fillStyle = '#141E2E';
        c.beginPath();
        c.moveTo(-12, 2);
        c.lineTo(-42, 16);
        c.lineTo(-24, 5);
        c.lineTo(-44, 6);
        c.lineTo(-14, -2);
        c.closePath();
        c.fill();

        // Streamlined white belly + deep slate-navy back + chestnut throat
        c.fillStyle = '#FFF3DF';
        c.beginPath();
        c.ellipse(3, 2, 19, 6.5, -0.06, 0, Math.PI * 2);
        c.fill();

        c.fillStyle = '#1A273B';
        c.beginPath();
        c.moveTo(-15, 0);
        c.quadraticCurveTo(4, -9, 23, -1);
        c.quadraticCurveTo(10, 1, -15, 2);
        c.closePath();
        c.fill();

        // Warm Vietnamese swallow rufous throat
        c.fillStyle = '#C9412A';
        c.beginPath();
        c.ellipse(16, 2, 5.5, 3, 0.1, 0, Math.PI * 2);
        c.fill();

        // Golden beak + bright eye
        c.fillStyle = '#E9B84D';
        c.beginPath();
        c.moveTo(22, -1);
        c.lineTo(29, 0.5);
        c.lineTo(22, 2.5);
        c.closePath();
        c.fill();
        c.fillStyle = '#FFF6E3';
        c.beginPath();
        c.arc(18.5, -1.2, 1.1, 0, Math.PI * 2);
        c.fill();

        // Foreground wing (pivoted at shoulder with luminous golden feather edge)
        c.save();
        c.translate(5, -2);
        c.rotate(wingRad);
        c.fillStyle = '#152234';
        c.strokeStyle = 'rgba(255, 228, 160, 0.55)';
        c.lineWidth = 0.9;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-12, -26, -34, -34);
        c.quadraticCurveTo(-22, -12, -6, 6);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();

        c.restore();
      };

      const unsub = seasonalEngine.subscribeFrame((frame) => {
        const rect = canvas.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;
        if (w <= 0 || h <= 0) return;

        // 1. Step & render pooled petals + golden dust
        petalsRef.current!.stepAndRender(ctx2d, frame);

        // 2. Render background Đông Sơn Lạc Birds
        const lacBirds = lacBirdsRef.current!.evaluate(frame);
        const lacBaseScale = Math.max(0.55, Math.min(1.05, w / 1440));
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

        // 3. Render foreground articulated Spring Swallows
        const swallows = swallowsRef.current!.evaluate(frame);
        const swallowBaseScale = Math.max(0.68, Math.min(1.18, w / 1380));
        for (const sw of swallows) {
          drawSwallow(
            ctx2d,
            (sw.x / 100) * w,
            (sw.y / 100) * h,
            sw.scale * swallowBaseScale,
            sw.angleDeg,
            sw.wingFlapDeg,
            sw.flipX,
            sw.opacity,
          );
        }
      });

      return () => {
        unsub();
        window.removeEventListener('resize', resize);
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
