import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  resolveHeroSceneAnchors,
  seasonalEngine,
  type EngineFrameContext,
  type GoatGazeMode,
  type GoatGazeOverride,
  type HeroCameraPreset,
  type ResolvedHeroAnchors,
} from '@animation/index';
import { HeroLandscapePass } from './HeroLandscapePass';
import { DragonWebGLOverlay } from './DragonWebGLOverlay';
import { PhoenixWebGLOverlay } from './PhoenixWebGLOverlay';
import { GoatWebGLOverlay } from './GoatWebGLOverlay';

export interface HeroRenderTelemetry {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  cameraPreset: HeroCameraPreset;
  wireframe: boolean;
  landscapeReady: boolean;
  dragonReady: boolean;
  phoenixReady: boolean;
  goatReady: boolean;
}

interface HeroCreatureStageProps {
  className?: string;
  isStaticFallback: boolean;
  onLandscapeGpuActiveChange?: (active: boolean) => void;
  onDragonGpuActiveChange?: (active: boolean) => void;
  onPhoenixGpuActiveChange?: (active: boolean) => void;
  onGoatGpuActiveChange?: (active: boolean) => void;
  onAnchorsResolved?: (anchors: ResolvedHeroAnchors) => void;
  onToggleAnchorDebug?: (enabled: boolean) => void;
}

/**
 * Single shared WebGL stage for Hero Hybrid 3D Landscape & 2.5D Creatures (LX-V2-LANDSCAPE-01 / 2.5.6):
 * - Pass 0: Selective Perspective 3D Vietnamese River Landscape (`HeroLandscapePass`) with real 3D heightfield,
 *           3D river channel, 3D stone arch bridge, 3D Đình Làng pavilion & clean RGBA source plates.
 * - clearDepth()
 * - Pass 1: Unlit sRGB orthographic 2.5D organic mesh for approved DRAGON-02/03 artwork.
 * - clearDepth()
 * - Pass 2: Unlit sRGB orthographic 2.5D articulated wing/tail mesh for supplied PHOENIX-01/02 artwork.
 * - ZERO second WebGL context, ZERO extra rAF loop, ZERO obsolete dragon/phoenix GLB loading.
 */
export const HeroCreatureStage: React.FC<HeroCreatureStageProps> = React.memo(
  ({
    className = '',
    isStaticFallback,
    onLandscapeGpuActiveChange,
    onDragonGpuActiveChange,
    onPhoenixGpuActiveChange,
    onGoatGpuActiveChange,
    onAnchorsResolved,
    onToggleAnchorDebug,
  }) => {
    const hostRef = useRef<HTMLDivElement>(null);
    const onLandscapeGpuActiveRef = useRef(onLandscapeGpuActiveChange);
    const onDragonGpuActiveRef = useRef(onDragonGpuActiveChange);
    const onPhoenixGpuActiveRef = useRef(onPhoenixGpuActiveChange);
    const onGoatGpuActiveRef = useRef(onGoatGpuActiveChange);
    const onAnchorsResolvedRef = useRef(onAnchorsResolved);
    const onToggleAnchorDebugRef = useRef(onToggleAnchorDebug);

    onLandscapeGpuActiveRef.current = onLandscapeGpuActiveChange;
    onDragonGpuActiveRef.current = onDragonGpuActiveChange;
    onPhoenixGpuActiveRef.current = onPhoenixGpuActiveChange;
    onGoatGpuActiveRef.current = onGoatGpuActiveChange;
    onAnchorsResolvedRef.current = onAnchorsResolved;
    onToggleAnchorDebugRef.current = onToggleAnchorDebug;

    const [canvasVisible, setCanvasVisible] = useState(false);
    const [glError, setGlError] = useState(false);

    useEffect(() => {
      if (isStaticFallback) {
        setCanvasVisible(false);
        onLandscapeGpuActiveRef.current?.(false);
        onDragonGpuActiveRef.current?.(false);
        onPhoenixGpuActiveRef.current?.(false);
        onGoatGpuActiveRef.current?.(false);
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
        onLandscapeGpuActiveRef.current?.(false);
        onDragonGpuActiveRef.current?.(false);
        onPhoenixGpuActiveRef.current?.(false);
        onGoatGpuActiveRef.current?.(false);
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
      let stageW = initW;
      let stageH = initH;
      let lastFrameCtx: EngineFrameContext | null = null;
      let isWireframe = false;
      let lastCompositeCalls = 0;
      let lastCompositeTriangles = 0;
      let manualGoatGaze: GoatGazeOverride | null = null;

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setGlError(true);
        setCanvasVisible(false);
        onLandscapeGpuActiveRef.current?.(false);
        onDragonGpuActiveRef.current?.(false);
        onPhoenixGpuActiveRef.current?.(false);
        onGoatGpuActiveRef.current?.(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

      const renderComposite = () => {
        if (disposed || !renderer) return;
        let calls = 0;
        let tris = 0;
        renderer.clear(true, true, true);
        if (landscapePass.isVisible()) {
          renderer.render(landscapePass.scene, landscapePass.camera);
          calls += renderer.info.render.calls;
          tris += renderer.info.render.triangles;
        }
        if (dragonOverlay.isVisible()) {
          renderer.clearDepth();
          renderer.render(dragonOverlay.scene, dragonOverlay.camera);
          calls += renderer.info.render.calls;
          tris += renderer.info.render.triangles;
        }
        if (phoenixOverlay.isVisible()) {
          renderer.clearDepth();
          renderer.render(phoenixOverlay.scene, phoenixOverlay.camera);
          calls += renderer.info.render.calls;
          tris += renderer.info.render.triangles;
        }
        if (goatOverlay.isVisible()) {
          renderer.clearDepth();
          renderer.render(goatOverlay.scene, goatOverlay.camera);
          calls += renderer.info.render.calls;
          tris += renderer.info.render.triangles;
        }
        lastCompositeCalls = calls;
        lastCompositeTriangles = tris;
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

      const resolveCurrentAnchors = (): ResolvedHeroAnchors =>
        resolveHeroSceneAnchors(stageW, stageH, {
          cameraPreset: landscapePass.getCameraPreset(),
          projectWorld: (pt) => landscapePass.projectWorld(pt),
        });

      const emitResolvedAnchors = (): ResolvedHeroAnchors => {
        const anchors = resolveCurrentAnchors();
        onAnchorsResolvedRef.current?.(anchors);
        return anchors;
      };

      const landscapePass = new HeroLandscapePass(renderer, initW, initH, () => {
        if (disposed) return;
        const ctx = lastFrameCtx ?? buildFallbackCtx();
        landscapePass.update(ctx);
        const anchors = emitResolvedAnchors();
        goatOverlay.update(ctx, anchors, manualGoatGaze, true);
        renderComposite();
        setCanvasVisible(true);
        onLandscapeGpuActiveRef.current?.(true);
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

      const goatOverlay = new GoatWebGLOverlay(
        renderer,
        initW,
        initH,
        () => {
          if (disposed) return;
          const ctx = lastFrameCtx ?? buildFallbackCtx();
          goatOverlay.update(ctx, resolveCurrentAnchors(), manualGoatGaze, true);
          renderComposite();
          setCanvasVisible(true);
          onGoatGpuActiveRef.current?.(true);
        },
        () => {
          if (disposed) return;
          onGoatGpuActiveRef.current?.(false);
        },
      );

      // Deterministic QA / Visual Proof handle for multi-camera perspective, wireframe, water, goat gaze & anchors
      (window as unknown as Record<string, unknown>).__LX_HERO_DEBUG__ = {
        setCameraPreset: (preset: HeroCameraPreset) => {
          landscapePass.setCameraPreset(preset);
          const anchors = emitResolvedAnchors();
          goatOverlay.update(lastFrameCtx ?? buildFallbackCtx(), anchors, manualGoatGaze, true);
          renderComposite();
          return anchors;
        },
        setWireframe: (enabled: boolean) => {
          isWireframe = Boolean(enabled);
          landscapePass.setWireframe(isWireframe);
          renderComposite();
          return isWireframe;
        },
        setWaterMaskDebug: (enabled: boolean) => {
          landscapePass.setWaterMaskDebug(Boolean(enabled));
          renderComposite();
          return Boolean(enabled);
        },
        setAnchorDebug: (enabled: boolean) => {
          onToggleAnchorDebugRef.current?.(Boolean(enabled));
          return emitResolvedAnchors();
        },
        setGoatGazeTarget: (normX: number | null, normY: number | null, mode?: GoatGazeMode) => {
          if (normX === null || normY === null) {
            manualGoatGaze = null;
          } else {
            manualGoatGaze = {
              targetNormX: normX,
              targetNormY: normY,
              blendWeight: 1.0,
              mode: mode ?? 'manual',
              earAlertness: 1.15,
            };
          }
          const ctx = lastFrameCtx ?? buildFallbackCtx();
          goatOverlay.update(ctx, resolveCurrentAnchors(), manualGoatGaze, true);
          renderComposite();
          return goatOverlay.getTelemetry();
        },
        setGoatNeutral: () => {
          manualGoatGaze = {
            targetNormX: 0.05,
            targetNormY: 0.85,
            blendWeight: 1.0,
            mode: 'neutral',
            earAlertness: 0.2,
          };
          const ctx = lastFrameCtx ?? buildFallbackCtx();
          goatOverlay.deformer.resetSmoothing(0, 0);
          goatOverlay.update(ctx, resolveCurrentAnchors(), manualGoatGaze, true);
          renderComposite();
          return goatOverlay.getTelemetry();
        },
        getGoatTelemetry: () => goatOverlay.getTelemetry(),
        getAnchors: () => emitResolvedAnchors(),
        getRenderStats: (): HeroRenderTelemetry => ({
          drawCalls: lastCompositeCalls,
          triangles: lastCompositeTriangles,
          geometries: renderer?.info.memory.geometries ?? 0,
          textures: renderer?.info.memory.textures ?? 0,
          cameraPreset: landscapePass.getCameraPreset(),
          wireframe: isWireframe,
          landscapeReady: landscapePass.isReady(),
          dragonReady: dragonOverlay.isReady(),
          phoenixReady: phoenixOverlay.isReady(),
          goatReady: goatOverlay.isReady(),
        }),
      };

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !renderer || disposed) return;
        stageW = Math.max(320, Math.round(entry.contentRect.width));
        stageH = Math.max(320, Math.round(entry.contentRect.height));
        renderer.setSize(stageW, stageH);
        landscapePass.setSize(stageW, stageH);
        dragonOverlay.setSize(stageW, stageH);
        phoenixOverlay.setSize(stageW, stageH);
        goatOverlay.setSize(stageW, stageH);
        const anchors = emitResolvedAnchors();
        if (lastFrameCtx) {
          landscapePass.update(lastFrameCtx);
          dragonOverlay.update(lastFrameCtx);
          phoenixOverlay.update(lastFrameCtx);
          goatOverlay.update(lastFrameCtx, anchors, manualGoatGaze, true);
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
        landscapePass.setVisibleFromConfig(cfg.layers.landscape);
        dragonOverlay.setVisibleFromConfig(cfg.layers.dragon);
        phoenixOverlay.setVisibleFromConfig(cfg.layers.phoenix);
        goatOverlay.setVisibleFromConfig(cfg.layers.landscape);
        if (lastFrameCtx) {
          const updatedCtx: EngineFrameContext = { ...lastFrameCtx, config: cfg };
          lastFrameCtx = updatedCtx;
          landscapePass.update(updatedCtx);
          dragonOverlay.update(updatedCtx);
          phoenixOverlay.update(updatedCtx);
          goatOverlay.update(updatedCtx, resolveCurrentAnchors(), manualGoatGaze, false);
          renderComposite();
        }
      });

      const unsub = seasonalEngine.subscribeFrame((ctx) => {
        if (disposed || !renderer || !isInView || document.hidden) return;
        lastFrameCtx = ctx;
        landscapePass.update(ctx);
        dragonOverlay.update(ctx);
        phoenixOverlay.update(ctx);
        goatOverlay.update(ctx, resolveCurrentAnchors(), manualGoatGaze, false);
        renderComposite();
      });

      return () => {
        disposed = true;
        delete (window as unknown as Record<string, unknown>).__LX_HERO_DEBUG__;
        onLandscapeGpuActiveRef.current?.(false);
        onDragonGpuActiveRef.current?.(false);
        onPhoenixGpuActiveRef.current?.(false);
        onGoatGpuActiveRef.current?.(false);
        unsub();
        unsubCfg();
        ro.disconnect();
        io.disconnect();
        renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
        landscapePass.dispose();
        dragonOverlay.dispose();
        phoenixOverlay.dispose();
        goatOverlay.dispose();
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
