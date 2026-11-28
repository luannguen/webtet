import React, { useEffect, useRef, useState } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import {
  evaluatePhoenixMotionFrame,
  PHOENIX_MESH_INDICES,
  PHOENIX_MESH_PACKED_VERTS,
  PHOENIX_RIG_META,
  PhoenixMeshDeformer,
  seasonalEngine,
} from '@animation/index';

interface PhoenixMobileCanvasProps {
  className?: string;
  isStaticFallback: boolean;
  layerVisible: boolean;
  scale: number;
}

/**
 * Lightweight zero-WebGL, zero-GLB articulated 2.5D Phoenix mesh canvas for mobile Hero Heritage Crest (< 1024px).
 * Uses the exact supplied mobile artwork (640x359) and shared PhoenixMeshDeformer kinematics.
 * Falls back cleanly to the matching static <img> poster on static/reduced motion or before image decode.
 */
export const PhoenixMobileCanvas: React.FC<PhoenixMobileCanvasProps> = React.memo(
  ({ className = '', isStaticFallback, layerVisible, scale }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [canvasActive, setCanvasActive] = useState(false);

    useEffect(() => {
      if (isStaticFallback || !layerVisible) {
        setCanvasActive(false);
        return;
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;

      let disposed = false;
      let imgReady = false;
      let isInView = true;
      let lastDrawMs = 0;

      const deformer = new PhoenixMeshDeformer();
      const packed = PHOENIX_MESH_PACKED_VERTS;
      const indices = PHOENIX_MESH_INDICES;
      const stride = PHOENIX_RIG_META.vertexStride;
      const triCount = PHOENIX_RIG_META.triangleCount;

      const img = new Image();
      img.decoding = 'async';

      const drawMesh = (
        cycle: number,
        flapPhase: number,
        wingAmp: number,
        tailAmp: number,
        rootX: number,
        rootY: number,
        rotRad: number,
      ) => {
        if (!imgReady || disposed) return;
        const rect = canvas.getBoundingClientRect();
        const cssW = Math.max(80, rect.width || 168);
        const cssH = Math.max(46, rect.height || 94);
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        const pxW = Math.round(cssW * dpr);
        const pxH = Math.round(cssH * dpr);
        if (canvas.width !== pxW || canvas.height !== pxH) {
          canvas.width = pxW;
          canvas.height = pxH;
        }

        const normXY = deformer.evaluateNormalized(cycle, flapPhase, wingAmp, tailAmp, 0);
        const srcW = img.naturalWidth || 640;
        const srcH = img.naturalHeight || 359;

        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2d.clearRect(0, 0, cssW, cssH);

        // 10% visual overflow margin (-inset-[10%]) so animated wingtips never clip mobile canvas edges
        const drawW = cssW / 1.20;
        const drawH = cssH / 1.20;
        const cx = cssW * 0.5 + Math.max(-5, Math.min(5, rootX));
        const cy = cssH * 0.5 + Math.max(-5, Math.min(5, rootY));

        ctx2d.save();
        ctx2d.translate(cx, cy);
        if (Math.abs(rotRad) > 1e-4) ctx2d.rotate(rotRad);
        ctx2d.translate(-drawW * 0.5, -drawH * 0.5);

        for (let t = 0; t < triCount; t++) {
          const i0 = indices[t * 3];
          const i1 = indices[t * 3 + 1];
          const i2 = indices[t * 3 + 2];

          const u0 = packed[i0 * stride] * srcW;
          const v0 = packed[i0 * stride + 1] * srcH;
          const u1 = packed[i1 * stride] * srcW;
          const v1 = packed[i1 * stride + 1] * srcH;
          const u2 = packed[i2 * stride] * srcW;
          const v2 = packed[i2 * stride + 1] * srcH;

          const x0 = normXY[i0 * 2] * drawW;
          const y0 = normXY[i0 * 2 + 1] * drawH;
          const x1 = normXY[i1 * 2] * drawW;
          const y1 = normXY[i1 * 2 + 1] * drawH;
          const x2 = normXY[i2 * 2] * drawW;
          const y2 = normXY[i2 * 2 + 1] * drawH;

          const det = u0 * (v1 - v2) - v0 * (u1 - u2) + (u1 * v2 - u2 * v1);
          if (Math.abs(det) < 1e-4) continue;
          const invDet = 1 / det;

          const a = (x0 * (v1 - v2) - v0 * (x1 - x2) + (x1 * v2 - x2 * v1)) * invDet;
          const b = (y0 * (v1 - v2) - v0 * (y1 - y2) + (y1 * v2 - y2 * v1)) * invDet;
          const c = (u0 * (x1 - x2) - x0 * (u1 - u2) + (u1 * x2 - u2 * x1)) * invDet;
          const d = (u0 * (y1 - y2) - y0 * (u1 - u2) + (u1 * y2 - u2 * y1)) * invDet;
          const e = (u0 * (v1 * x2 - v2 * x1) - v0 * (u1 * x2 - u2 * x1) + x0 * (u1 * v2 - u2 * v1)) * invDet;
          const f = (u0 * (v1 * y2 - v2 * y1) - v0 * (u1 * y2 - u2 * y1) + y0 * (u1 * v2 - u2 * v1)) * invDet;

          const mcx = (x0 + x1 + x2) / 3;
          const mcy = (y0 + y1 + y2) / 3;
          const ex = (vx: number, vy: number): [number, number] => {
            const dx = vx - mcx;
            const dy = vy - mcy;
            const len = Math.hypot(dx, dy) || 1;
            return [vx + (dx / len) * 0.45, vy + (dy / len) * 0.45];
          };
          const [cx0, cy0] = ex(x0, y0);
          const [cx1, cy1] = ex(x1, y1);
          const [cx2, cy2] = ex(x2, y2);

          ctx2d.save();
          ctx2d.beginPath();
          ctx2d.moveTo(cx0, cy0);
          ctx2d.lineTo(cx1, cy1);
          ctx2d.lineTo(cx2, cy2);
          ctx2d.closePath();
          ctx2d.clip();
          ctx2d.transform(a, b, c, d, e, f);
          ctx2d.drawImage(img, 0, 0);
          ctx2d.restore();
        }
        ctx2d.restore();
      };

      let lastCycle = 0;
      let lastFlap = 0;
      let lastWingAmp = 0;
      let lastTailAmp = 0;
      let lastRootX = 0;
      let lastRootY = 0;
      let lastRotRad = 0;

      img.onload = () => {
        if (disposed) return;
        imgReady = true;
        drawMesh(lastCycle, lastFlap, lastWingAmp, lastTailAmp, lastRootX, lastRootY, lastRotRad);
        setCanvasActive(true);
      };
      img.onerror = () => {
        if (!disposed) setCanvasActive(false);
      };
      img.src = ASSET_REGISTRY.phoenix.mobile;

      const ro = new ResizeObserver(() => {
        if (!disposed && imgReady) {
          drawMesh(lastCycle, lastFlap, lastWingAmp, lastTailAmp, lastRootX, lastRootY, lastRotRad);
        }
      });
      ro.observe(canvas);

      const io = new IntersectionObserver(
        (entries) => {
          isInView = Boolean(entries[0]?.isIntersecting);
        },
        { rootMargin: '100px' },
      );
      io.observe(canvas);

      const unsub = seasonalEngine.subscribeFrame((frameCtx) => {
        if (disposed || !imgReady || !isInView || document.hidden) return;
        if (frameCtx.viewport.width >= 1024) return;
        const motion = evaluatePhoenixMotionFrame(frameCtx);
        if (!motion.isLayerVisible) {
          ctx2d.clearRect(0, 0, canvas.width, canvas.height);
          return;
        }
        // Throttle mobile low-quality preset gently to ~30fps on continuous ticks (always draw on seek dtSec===0)
        if (frameCtx.dtSec > 0 && frameCtx.config.quality === 'low' && frameCtx.nowMs - lastDrawMs < 33) {
          return;
        }
        lastDrawMs = frameCtx.nowMs;
        lastCycle = motion.cycle;
        lastFlap = motion.flapPhase;
        lastWingAmp = motion.wingAmplitude;
        lastTailAmp = motion.tailAmplitude;
        lastRootX = motion.rootX;
        lastRootY = motion.rootY;
        lastRotRad = motion.rootRotationRad;
        drawMesh(lastCycle, lastFlap, lastWingAmp, lastTailAmp, lastRootX, lastRootY, lastRotRad);
      });

      return () => {
        disposed = true;
        unsub();
        ro.disconnect();
        io.disconnect();
        setCanvasActive(false);
      };
    }, [isStaticFallback, layerVisible]);

    if (!layerVisible) return null;

    const scaleStyle: React.CSSProperties =
      Math.abs(scale - 1) > 0.005 ? { transform: `scale(${scale})` } : {};

    return (
      <div
        className={`pointer-events-none aspect-[887/498] select-none ${className}`}
        style={scaleStyle}
        aria-hidden="true"
        data-artwork="phoenix-02-mobile"
        data-phoenix-mode={canvasActive && !isStaticFallback ? 'canvas-mesh' : 'static-poster'}
      >
        <div className="relative h-full w-full">
          {!isStaticFallback && (
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute -inset-[10%] h-[120%] w-[120%]"
              style={{ opacity: canvasActive ? 1 : 0 }}
            />
          )}
          {(!canvasActive || isStaticFallback) && (
            <img
              src={ASSET_REGISTRY.phoenix.mobile}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
              draggable={false}
              decoding="async"
            />
          )}
        </div>
      </div>
    );
  },
);
PhoenixMobileCanvas.displayName = 'PhoenixMobileCanvas';
