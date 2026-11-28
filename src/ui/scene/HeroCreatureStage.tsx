import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { seasonalEngine, type EngineFrameContext } from '@animation/index';
import { DragonWebGLOverlay } from './DragonWebGLOverlay';
import { PhoenixWebGLOverlay } from './PhoenixWebGLOverlay';

interface HeroCreatureStageProps {
  className?: string;
  isStaticFallback: boolean;
  onDragonGpuActiveChange?: (active: boolean) => void;
  onPhoenixGpuActiveChange?: (active: boolean) => void;
}

/**
 * Single shared WebGL stage for Hero 2.5D creatures (LX-V2-PHOENIX-02 / 2.5.5):
 * - Pass 1: Unlit sRGB orthographic 2.5D organic mesh for approved DRAGON-02/03 artwork.
 * - clearDepth()
 * - Pass 2: Unlit sRGB orthographic 2.5D articulated wing/tail mesh for supplied PHOENIX-01/02 artwork.
 * - ZERO second WebGL context, ZERO obsolete dragon/phoenix GLB loading, clean static/reduced-motion teardown.
 */
export const HeroCreatureStage: React.FC<HeroCreatureStageProps> = React.memo(
  ({ className = '', isStaticFallback, onDragonGpuActiveChange, onPhoenixGpuActiveChange }) => {
    const hostRef = useRef<HTMLDivElement>(null);
    const onDragonGpuActiveRef = useRef(onDragonGpuActiveChange);
    const onPhoenixGpuActiveRef = useRef(onPhoenixGpuActiveChange);
    onDragonGpuActiveRef.current = onDragonGpuActiveChange;
    onPhoenixGpuActiveRef.current = onPhoenixGpuActiveChange;

    const [canvasVisible, setCanvasVisible] = useState(false);
    const [glError, setGlError] = useState(false);

    useEffect(() => {
      if (isStaticFallback) {
        setCanvasVisible(false);
        onDragonGpuActiveRef.current?.(false);
        onPhoenixGpuActiveRef.current?.(false);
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
        onPhoenixGpuActiveRef.current?.(false);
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
        onPhoenixGpuActiveRef.current?.(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

      const renderComposite = () => {
        if (disposed || !renderer) return;
        renderer.clear(true, true, true);
        if (dragonOverlay.isVisible()) {
          renderer.render(dragonOverlay.scene, dragonOverlay.camera);
        }
        if (phoenixOverlay.isVisible()) {
          renderer.clearDepth();
          renderer.render(phoenixOverlay.scene, phoenixOverlay.camera);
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
          onDragonGpuActiveRef.current?.(false);
        },
      );

      const phoenixOverlay = new PhoenixWebGLOverlay(
        renderer,
        initW,
        initH,
        () => {
          if (disposed) return;
          const ctx = lastFrameCtx ?? buildFallbackCtx();
          phoenixOverlay.update(ctx);
          renderComposite();
          setCanvasVisible(true);
          onPhoenixGpuActiveRef.current?.(true);
        },
        () => {
          if (disposed) return;
          onPhoenixGpuActiveRef.current?.(false);
        },
      );

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !renderer || disposed) return;
        const w = Math.max(320, Math.round(entry.contentRect.width));
        const h = Math.max(320, Math.round(entry.contentRect.height));
        renderer.setSize(w, h);
        dragonOverlay.setSize(w, h);
        phoenixOverlay.setSize(w, h);
        if (lastFrameCtx) {
          dragonOverlay.update(lastFrameCtx);
          phoenixOverlay.update(lastFrameCtx);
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
        phoenixOverlay.setVisibleFromConfig(cfg.layers.phoenix);
        if (lastFrameCtx) {
          const updatedCtx: EngineFrameContext = { ...lastFrameCtx, config: cfg };
          lastFrameCtx = updatedCtx;
          dragonOverlay.update(updatedCtx);
          phoenixOverlay.update(updatedCtx);
          renderComposite();
        }
      });

      const unsub = seasonalEngine.subscribeFrame((ctx) => {
        if (disposed || !renderer || !isInView || document.hidden) return;
        lastFrameCtx = ctx;
        dragonOverlay.update(ctx);
        phoenixOverlay.update(ctx);
        renderComposite();
      });

      return () => {
        disposed = true;
        onDragonGpuActiveRef.current?.(false);
        onPhoenixGpuActiveRef.current?.(false);
        unsub();
        unsubCfg();
        ro.disconnect();
        io.disconnect();
        renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
        dragonOverlay.dispose();
        phoenixOverlay.dispose();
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
