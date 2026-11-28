import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { seasonalEngine, type EngineFrameContext } from '@animation/index';
import { DragonWebGLOverlay } from './DragonWebGLOverlay';

interface HeroCreatureStageProps {
  className?: string;
  isStaticFallback: boolean;
  onDragonGpuActiveChange?: (active: boolean) => void;
}

/**
 * Single shared WebGL stage for Hero 2.5D creatures (LX-V2-PHOENIX-01 / 2.5.5):
 * - Pass 1: Unlit sRGB orthographic 2.5D organic mesh for approved DRAGON-02/03 artwork.
 * - Obsolete procedural Phoenix GLB (vietnamese-phoenix.glb) is no longer loaded in default Hero;
 *   supplied PHOENIX-01 artwork renders cleanly in HeroScene and will share this renderer in PHOENIX-02.
 * - Tears down cleanly in static / reduced-motion / WebGL error fallback.
 */
export const HeroCreatureStage: React.FC<HeroCreatureStageProps> = React.memo(
  ({ className = '', isStaticFallback, onDragonGpuActiveChange }) => {
    const hostRef = useRef<HTMLDivElement>(null);
    const onDragonGpuActiveRef = useRef(onDragonGpuActiveChange);
    onDragonGpuActiveRef.current = onDragonGpuActiveChange;

    const [canvasVisible, setCanvasVisible] = useState(false);
    const [glError, setGlError] = useState(false);

    useEffect(() => {
      if (isStaticFallback) {
        setCanvasVisible(false);
        onDragonGpuActiveRef.current?.(false);
        return;
      }

      const host = hostRef.current;
      if (!host) return;

      setGlError(false);

      let renderer: THREE.WebGLRenderer | null = null;
      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setGlError(true);
        onDragonGpuActiveRef.current?.(false);
        return;
      }

      const initW = Math.max(320, host.clientWidth || 1280);
      const initH = Math.max(320, host.clientHeight || 820);
      renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
      renderer.setSize(initW, initH);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.autoClear = false;
      renderer.domElement.style.pointerEvents = 'none';
      host.appendChild(renderer.domElement);

      let disposed = false;
      let isInView = true;
      let lastFrameCtx: EngineFrameContext | null = null;

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setGlError(true);
        setCanvasVisible(false);
        onDragonGpuActiveRef.current?.(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

      const renderComposite = () => {
        if (disposed || !renderer) return;
        renderer.clear(true, true, true);
        if (dragonOverlay.isVisible()) {
          renderer.render(dragonOverlay.scene, dragonOverlay.camera);
        }
      };

      const buildFallbackCtx = (): EngineFrameContext => ({
        nowMs: performance.now(),
        dtSec: 0,
        elapsedSec: seasonalEngine.getCurrentCycleTime(),
        timeline: {
          cycleTime: seasonalEngine.getCurrentCycleTime(),
          normalized: (seasonalEngine.getCurrentCycleTime() % 30) / 30,
          phase: 'awakening',
          phaseProgress: 0,
          dragonState: 'EmergingFromCloud',
          phoenixState: 'Awakening',
          reunionIntensity: 0,
          blessingIntensity: 0,
          windGust: 0,
        },
        pointer: {
          normalizedX: 0,
          normalizedY: 0,
          viewportX: 50,
          viewportY: 50,
          velocityX: 0,
          velocityY: 0,
          isInsideHero: false,
          isActive: false,
        },
        viewport: seasonalEngine.getViewport(),
        heroExitProgress: 0,
        config: seasonalEngine.getConfig(),
        isReducedMotion: seasonalEngine.accessibility.isReducedMotion() || !seasonalEngine.getConfig().enabled,
      });

      const dragonOverlay = new DragonWebGLOverlay(
        renderer,
        initW,
        initH,
        () => {
          if (disposed) return;
          const ctx = lastFrameCtx ?? buildFallbackCtx();
          dragonOverlay.update(ctx);
          renderComposite();
          setCanvasVisible(true);
          onDragonGpuActiveRef.current?.(true);
        },
        () => {
          if (disposed) return;
          setGlError(true);
          onDragonGpuActiveRef.current?.(false);
        },
      );

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !renderer || disposed) return;
        const w = Math.max(320, Math.round(entry.contentRect.width));
        const h = Math.max(320, Math.round(entry.contentRect.height));
        renderer.setSize(w, h);
        dragonOverlay.setSize(w, h);
        if (lastFrameCtx) {
          dragonOverlay.update(lastFrameCtx);
          renderComposite();
        }
      });
      ro.observe(host);

      const io = new IntersectionObserver(
        (entries) => {
          isInView = Boolean(entries[0]?.isIntersecting);
        },
        { rootMargin: '140px' },
      );
      io.observe(host);

      const unsubCfg = seasonalEngine.subscribeConfig((cfg) => {
        if (disposed || !renderer) return;
        dragonOverlay.setVisibleFromConfig(cfg.layers.dragon);
        if (lastFrameCtx) {
          const updatedCtx: EngineFrameContext = { ...lastFrameCtx, config: cfg };
          lastFrameCtx = updatedCtx;
          dragonOverlay.update(updatedCtx);
          renderComposite();
        }
      });

      const unsub = seasonalEngine.subscribeFrame((ctx) => {
        if (disposed || !renderer || !isInView || document.hidden) return;
        lastFrameCtx = ctx;
        dragonOverlay.update(ctx);
        renderComposite();
      });

      return () => {
        disposed = true;
        onDragonGpuActiveRef.current?.(false);
        unsub();
        unsubCfg();
        ro.disconnect();
        io.disconnect();
        renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
        dragonOverlay.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
      };
    }, [isStaticFallback]);

    return (
      <div className={`pointer-events-none relative h-full w-full ${className}`} aria-hidden="true">
        {!isStaticFallback && !glError && (
          <div
            ref={hostRef}
            className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-300"
            style={{ opacity: canvasVisible ? 1 : 0 }}
          />
        )}
      </div>
    );
  },
);
HeroCreatureStage.displayName = 'HeroCreatureStage';
