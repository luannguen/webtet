import React, { useEffect, useRef, useState } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { DragonKinematics, seasonalEngine } from '@animation/index';

interface VietnameseDragonLayerProps {
  className?: string;
}

/**
 * Vietnamese Lý–Trần Serpentine Golden Dragon (§8).
 * Hybrid Canvas 2D 20-segment spline kinematic body + authentic museum-grade head artwork.
 * - Zero React re-renders per frame; updates directly inside unified seasonalEngine rAF loop.
 * - Unbroken tapering golden-scaled spline torso, dorsal red-gold flame mane, ivory underbelly,
 *   delicate claws, animated flowing whiskers, shimmering scale light wave head -> tail,
 *   and smooth cloud-diving occlusion.
 */
export const VietnameseDragonLayer: React.FC<VietnameseDragonLayerProps> = React.memo(
  ({ className = '' }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const headImgRef = useRef<HTMLImageElement | null>(null);
    const kinematicsRef = useRef<DragonKinematics | null>(null);
    if (!kinematicsRef.current) kinematicsRef.current = new DragonKinematics();

    const [isHovered, setIsHovered] = useState(false);
    const hoveredRef = useRef(false);
    hoveredRef.current = isHovered;

    useEffect(() => {
      const img = new Image();
      img.decoding = 'async';
      img.src = ASSET_REGISTRY.dragon.head;
      img.onload = () => {
        headImgRef.current = img;
      };
    }, []);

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
      };
      resize();
      window.addEventListener('resize', resize, { passive: true });

      const unsub = seasonalEngine.subscribeFrame((frame) => {
        const rect = canvas.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;
        if (w <= 0 || h <= 0) return;

        ctx2d.clearRect(0, 0, w, h);
        const pose = kinematicsRef.current!.evaluate(frame, hoveredRef.current);
        const segs = pose.segments;
        if (segs.length < 4) return;

        const px = (vx: number) => (vx / 100) * w;
        const py = (vy: number) => (vy / 100) * h;
        const unit = Math.min(w, h) * 0.0145;

        // 1. Subtle Golden Light Trail behind Dragon (§8.5)
        if (pose.lightTrailPoints.length > 2 && frame.config.quality !== 'low') {
          ctx2d.save();
          ctx2d.beginPath();
          for (let i = 0; i < pose.lightTrailPoints.length; i++) {
            const pt = pose.lightTrailPoints[i];
            if (i === 0) ctx2d.moveTo(px(pt.x), py(pt.y));
            else ctx2d.lineTo(px(pt.x), py(pt.y));
          }
          ctx2d.strokeStyle = `rgba(255, 228, 160, ${(0.22 * pose.auraIntensity).toFixed(3)})`;
          ctx2d.lineWidth = unit * 1.4;
          ctx2d.lineCap = 'round';
          ctx2d.stroke();
          ctx2d.restore();
        }

        // 2. Crimson-Gold Dorsal Flame Mane Ridge running along spine back -> neck
        ctx2d.save();
        for (let i = segs.length - 1; i >= 1; i--) {
          const s = segs[i];
          const sx = px(s.x);
          const sy = py(s.y);
          const rad = s.radius * unit;
          const normalAng = s.angleRad - Math.PI / 2;
          const sway = Math.sin(frame.elapsedSec * 3.4 - i * 0.55) * 0.16;
          const finLen = rad * (1.25 + (i % 2) * 0.35);

          ctx2d.globalAlpha = s.cloudOpacity * 0.92;
          ctx2d.beginPath();
          ctx2d.moveTo(sx + Math.cos(normalAng) * rad * 0.55, sy + Math.sin(normalAng) * rad * 0.55);
          const tipX = sx + Math.cos(normalAng + sway - 0.35) * (rad + finLen);
          const tipY = sy + Math.sin(normalAng + sway - 0.35) * (rad + finLen);
          const base2X = sx - Math.cos(s.angleRad) * rad * 0.9 + Math.cos(normalAng) * rad * 0.45;
          const base2Y = sy - Math.sin(s.angleRad) * rad * 0.9 + Math.sin(normalAng) * rad * 0.45;
          ctx2d.quadraticCurveTo(
            (sx + tipX) * 0.5 - Math.cos(s.angleRad) * rad * 0.5,
            (sy + tipY) * 0.5 - Math.sin(s.angleRad) * rad * 0.5,
            tipX,
            tipY,
          );
          ctx2d.lineTo(base2X, base2Y);
          ctx2d.closePath();

          const finGrad = ctx2d.createLinearGradient(sx, sy, tipX, tipY);
          finGrad.addColorStop(0, '#C51B23');
          finGrad.addColorStop(0.55, '#E86122');
          finGrad.addColorStop(1, '#FFE4A0');
          ctx2d.fillStyle = finGrad;
          ctx2d.fill();
        }
        ctx2d.restore();

        // 3. Unbroken Serpentine Golden-Scaled Body Ribbon (tail -> neck so scales overlap naturally)
        for (let i = segs.length - 1; i >= 1; i--) {
          const s = segs[i];
          const sx = px(s.x);
          const sy = py(s.y);
          const rad = Math.max(4, s.radius * unit);

          ctx2d.save();
          ctx2d.globalAlpha = s.cloudOpacity;
          ctx2d.translate(sx, sy);
          ctx2d.rotate(s.angleRad);

          // Main cylindrical body segment with luminous metallic gold shading
          const bodyGrad = ctx2d.createRadialGradient(0, -rad * 0.28, rad * 0.12, 0, 0, rad * 1.15);
          const shimmerBoost = s.scaleShimmer * 0.38;
          bodyGrad.addColorStop(0, shimmerBoost > 0.12 ? '#FFF9E2' : '#FFE4A0');
          bodyGrad.addColorStop(0.45, '#E9B84D');
          bodyGrad.addColorStop(0.78, '#B86A1E');
          bodyGrad.addColorStop(1, '#6C1A12');

          ctx2d.fillStyle = bodyGrad;
          ctx2d.beginPath();
          ctx2d.ellipse(0, 0, rad * 1.38, rad * 0.96, 0, 0, Math.PI * 2);
          ctx2d.fill();

          // Warm ivory segmented ventral belly ridge along lower curve
          ctx2d.fillStyle = 'rgba(255, 241, 214, 0.72)';
          ctx2d.beginPath();
          ctx2d.ellipse(0, rad * 0.58, rad * 0.92, rad * 0.32, 0, 0, Math.PI * 2);
          ctx2d.fill();

          // Overlapping golden Vietnamese lacquer scale arcs
          ctx2d.strokeStyle = `rgba(255, 244, 206, ${(0.45 + shimmerBoost).toFixed(2)})`;
          ctx2d.lineWidth = Math.max(1, rad * 0.08);
          for (let row = -1; row <= 0; row++) {
            ctx2d.beginPath();
            ctx2d.arc(rad * 0.25, row * rad * 0.35, rad * 0.38, -Math.PI * 0.55, Math.PI * 0.55);
            ctx2d.stroke();
          }

          // Subtle auspicious front/hind legs tucked naturally at segments 5 and 13
          if (i === 5 || i === Math.min(segs.length - 3, 13)) {
            const legSwing = Math.sin(frame.elapsedSec * 2.2 + i) * 0.14;
            ctx2d.save();
            ctx2d.rotate(legSwing);
            ctx2d.strokeStyle = '#E9B84D';
            ctx2d.lineWidth = Math.max(2, rad * 0.28);
            ctx2d.lineCap = 'round';
            ctx2d.beginPath();
            ctx2d.moveTo(0, rad * 0.65);
            ctx2d.quadraticCurveTo(rad * 0.5, rad * 1.45, rad * 1.15, rad * 1.25);
            ctx2d.stroke();
            ctx2d.restore();
          }

          ctx2d.restore();
        }

        // 4. Sleek Feathered Lý-Trần Tail Flame Plume Tip
        const tail = segs[segs.length - 1];
        ctx2d.save();
        ctx2d.globalAlpha = tail.cloudOpacity;
        ctx2d.translate(px(tail.x), py(tail.y));
        ctx2d.rotate(tail.angleRad + (pose.tailCurlDeg * Math.PI) / 180);
        const tailGrad = ctx2d.createLinearGradient(0, 0, -unit * 4.4, 0);
        tailGrad.addColorStop(0, '#E9B84D');
        tailGrad.addColorStop(0.55, '#D4361C');
        tailGrad.addColorStop(1, '#FFE8AA');
        ctx2d.fillStyle = tailGrad;
        // Three delicate curving flame ribbons instead of a heavy triangle
        for (const offset of [-0.65, 0, 0.55]) {
          ctx2d.beginPath();
          ctx2d.moveTo(0, offset * unit * 0.35);
          ctx2d.bezierCurveTo(
            -unit * 1.4,
            offset * unit * 1.35 - unit * 0.4,
            -unit * 2.9,
            offset * unit * 0.8 + unit * 0.35,
            -unit * (4.1 - Math.abs(offset) * 0.9),
            offset * unit * 1.25 - unit * 0.3,
          );
          ctx2d.bezierCurveTo(
            -unit * 2.6,
            offset * unit * 1.15 + unit * 0.55,
            -unit * 1.2,
            offset * unit * 0.7 + unit * 0.35,
            0,
            offset * unit * 0.35 + unit * 0.25,
          );
          ctx2d.closePath();
          ctx2d.fill();
        }
        ctx2d.restore();

        // 5. Museum-Grade Painted Dragon Head anchored seamlessly on segment 0 + Dynamic Whiskers
        const head = pose.head;
        const hx = px(head.x);
        const hy = py(head.y);
        const headSize = unit * 9.8;

        ctx2d.save();
        ctx2d.translate(hx, hy);
        ctx2d.rotate(head.angleRad + (pose.maneSwayDeg * 0.25 * Math.PI) / 180);

        // Warm golden aura glow behind head during Hover / Reunion / Blessing
        if (pose.auraIntensity > 0.3) {
          const glow = ctx2d.createRadialGradient(0, 0, headSize * 0.1, 0, 0, headSize * 0.72);
          glow.addColorStop(0, `rgba(255, 228, 160, ${(0.34 * pose.auraIntensity).toFixed(2)})`);
          glow.addColorStop(1, 'rgba(233, 184, 77, 0)');
          ctx2d.fillStyle = glow;
          ctx2d.beginPath();
          ctx2d.arc(0, 0, headSize * 0.72, 0, Math.PI * 2);
          ctx2d.fill();
        }

        if (headImgRef.current) {
          ctx2d.drawImage(
            headImgRef.current,
            -headSize * 0.56,
            -headSize * 0.58,
            headSize,
            headSize * 1.13,
          );
        }

        // Live animated calligraphic whiskers swaying with spring breeze (§8.5)
        const wSin = Math.sin(pose.whiskerPhase);
        const wCos = Math.cos(pose.whiskerPhase * 0.85);
        ctx2d.strokeStyle = '#FFE8AA';
        ctx2d.lineWidth = Math.max(1.3, unit * 0.14);
        ctx2d.lineCap = 'round';
        ctx2d.beginPath();
        ctx2d.moveTo(headSize * 0.28, -headSize * 0.08);
        ctx2d.bezierCurveTo(
          headSize * 0.52,
          -headSize * (0.28 + wSin * 0.08),
          headSize * 0.34,
          -headSize * (0.48 + wCos * 0.06),
          headSize * (0.48 + wSin * 0.05),
          -headSize * 0.62,
        );
        ctx2d.stroke();

        ctx2d.restore();
      });

      return () => {
        unsub();
        window.removeEventListener('resize', resize);
      };
    }, []);

    return (
      <div className={`pointer-events-none h-full w-full ${className}`} aria-hidden="true">
        <canvas ref={canvasRef} className="h-full w-full" />
        {/* Non-blocking subtle interactive hover hotspot over dragon region only */}
        <div
          className="pointer-events-auto absolute left-[46%] top-[10%] h-[34%] w-[24%] rounded-full"
          onPointerEnter={() => setIsHovered(true)}
          onPointerLeave={() => setIsHovered(false)}
          title="Rồng Lý–Trần bay uốn lượn"
        />
      </div>
    );
  },
);
VietnameseDragonLayer.displayName = 'VietnameseDragonLayer';
