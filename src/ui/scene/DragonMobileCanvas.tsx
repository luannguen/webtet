import React, { useEffect, useRef, useState } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import {
  DRAGON_MESH_INDICES,
  DRAGON_MESH_PACKED_VERTS,
  DRAGON_RIG_META,
  DragonMeshDeformer,
  evaluateDragonMotionFrame,
  seasonalEngine,
} from '@animation/index';

interface DragonMobileCanvasProps {
  className?: string;
  isStaticFallback: boolean;
  layerVisible: boolean;
  scale: number;
}

/**
 * Lightweight zero-WebGL, zero-GLB 2.5D mesh canvas for mobile Hero Heritage Crest (< 1024px).
 * Uses the exact same approved mobile artwork (720x387) and shared DragonMeshDeformer math.
 * Falls back cleanly to the neutral <img> poster on static/reduced motion or before decode.
 */
export const DragonMobileCanvas: React.FC<DragonMobileCanvasProps> = React.memo(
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

      const deformer = new DragonMeshDeformer();
      const packed = DRAGON_MESH_PACKED_VERTS;
      const indices = DRAGON_MESH_INDICES;
      const stride = DRAGON_RIG_META.vertexStride;
      const triCount = DRAGON_RIG_META.triangleCount;

      const img = new Image();
      img.decoding = 'async';

      const drawMesh = (cycle: number, amp: number, rootX: number, rootY: number, rotRad: number) => {
        if (!imgReady || disposed) return;
        const rect = canvas.getBoundingClientRect();
        const cssW = Math.max(80, rect.width || 170);
        const cssH = Math.max(44, rect.height || 92);
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        const pxW = Math.round(cssW * dpr);
        const pxH = Math.round(cssH * dpr);
        if (canvas.width !== pxW || canvas.height !== pxH) {
          canvas.width = pxW;
          canvas.height = pxH;
        }

        const normXY = deformer.evaluateNormalized(cycle, amp, 0, 0);
        const srcW = img.naturalWidth || 720;
        const srcH = img.naturalHeight || 387;

        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2d.clearRect(0, 0, cssW, cssH);

        // Canvas has 8% visual overflow margin (-inset-[8%]) so inner rest rect matches static <img> 1:1 without clipping!
        const drawW = cssW / 1.16;
        const drawH = cssH / 1.16;
        const cx = cssW * 0.5 + Math.max(-5, Math.min(5, rootX));
        const cy = cssH * 0.5 + Math.max(-6, Math.min(6, rootY));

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

          // Expand clip polygon 0.45px outward from centroid to prevent hairline Canvas2D subpixel seams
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
      let lastAmp = 0;
      let lastRootX = 0;
      let lastRootY = 0;
      let lastRotRad = 0;

      img.onload = () => {
        if (disposed) return;
        imgReady = true;
        drawMesh(lastCycle, lastAmp, lastRootX, lastRootY, lastRotRad);
        setCanvasActive(true);
      };
      img.onerror = () => {
        if (!disposed) setCanvasActive(false);
      };
      img.src = ASSET_REGISTRY.dragon.mobile;

      const ro = new ResizeObserver(() => {
        if (!disposed && imgReady) {
          drawMesh(lastCycle, lastAmp, lastRootX, lastRootY, lastRotRad);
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
        const motion = evaluateDragonMotionFrame(frameCtx);
        if (!motion.isLayerVisible) {
          ctx2d.clearRect(0, 0, canvas.width, canvas.height);
          return;
        }
        // Throttle mobile low-quality preset gently to ~30fps on continuous ticks (always draw on seek dtSec===0)
        if (frameCtx.dtSec > 0 && frameCtx.config.quality === 'low' && frameCtx.nowMs - lastDrawMs < 31) {
          return;
        }
        lastDrawMs = frameCtx.nowMs;
        lastCycle = motion.cycle;
        lastAmp = motion.warpAmplitude;
        lastRootX = motion.rootX;
        lastRootY = motion.rootY;
        lastRotRad = motion.rootRotationRad;
        drawMesh(lastCycle, lastAmp, lastRootX, lastRootY, lastRotRad);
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
        className={`pointer-events-none aspect-[1200/645] select-none ${className}`}
        style={scaleStyle}
        aria-hidden="true"
        data-artwork="dragon-03-mobile"
        data-dragon-mode={canvasActive && !isStaticFallback ? 'canvas-mesh' : 'static-poster'}
      >
        <div className="relative h-full w-full">
          {!isStaticFallback && (
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute -inset-[8%] h-[116%] w-[116%]"
              style={{ opacity: canvasActive ? 1 : 0 }}
            />
          )}
          {(!canvasActive || isStaticFallback) && (
            <img
              src={ASSET_REGISTRY.dragon.mobile}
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
DragonMobileCanvas.displayName = 'DragonMobileCanvas';
