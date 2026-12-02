import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  EntranceChoreographyController,
  getQualityRenderScale,
  isSoftwareWebGLRenderer,
  resolveHeroSceneAnchors,
  seasonalEngine,
  type EngineFrameContext,
  type EntrancePhaseState,
  type EntranceSnapshot,
  type GoatGazeMode,
  type GoatGazeOverride,
  type HeroCameraPreset,
  type QualityLevel,
  type ResolvedHeroAnchors,
} from '@animation/index';
import { HeroLandscapePass } from './HeroLandscapePass';
import { DragonWebGLOverlay } from './DragonWebGLOverlay';
import { PhoenixWebGLOverlay } from './PhoenixWebGLOverlay';
import { GoatWebGLOverlay } from './GoatWebGLOverlay';

const ENABLE_QA_HOOKS = Boolean(import.meta.env.DEV || import.meta.env.VITE_LX_QA === '1');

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
  entranceState: EntrancePhaseState;
  entranceActiveSec: number;
  entrancePlayCount: number;
}

interface HeroCreatureStageProps {
  className?: string;
  isStaticFallback: boolean;
  replayNonce?: number;
  onWebglFailedChange?: (failed: boolean) => void;
  onLandscapeGpuActiveChange?: (active: boolean) => void;
  onDragonGpuActiveChange?: (active: boolean) => void;
  onPhoenixGpuActiveChange?: (active: boolean) => void;
  onGoatGpuActiveChange?: (active: boolean) => void;
  onAnchorsResolved?: (anchors: ResolvedHeroAnchors) => void;
  onEntranceFrame?: (snap: EntranceSnapshot, anchors: ResolvedHeroAnchors) => void;
  onToggleAnchorDebug?: (enabled: boolean) => void;
}

// Session-level one-shot latch: re-enabling effects after static/reduced-motion resumes AMBIENT cleanly without replaying intro!
let sessionEntranceSettled = false;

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
    replayNonce = 0,
    onWebglFailedChange,
    onLandscapeGpuActiveChange,
    onDragonGpuActiveChange,
    onPhoenixGpuActiveChange,
    onGoatGpuActiveChange,
    onAnchorsResolved,
    onEntranceFrame,
    onToggleAnchorDebug,
  }) => {
    const hostRef = useRef<HTMLDivElement>(null);
    const replayHandlerRef = useRef<(() => void) | null>(null);
    const prevReplayNonceRef = useRef(replayNonce);
    const onWebglFailedRef = useRef(onWebglFailedChange);
    const onLandscapeGpuActiveRef = useRef(onLandscapeGpuActiveChange);
    const onDragonGpuActiveRef = useRef(onDragonGpuActiveChange);
    const onPhoenixGpuActiveRef = useRef(onPhoenixGpuActiveChange);
    const onGoatGpuActiveRef = useRef(onGoatGpuActiveChange);
    const onAnchorsResolvedRef = useRef(onAnchorsResolved);
    const onEntranceFrameRef = useRef(onEntranceFrame);
    const onToggleAnchorDebugRef = useRef(onToggleAnchorDebug);

    onWebglFailedRef.current = onWebglFailedChange;
    onLandscapeGpuActiveRef.current = onLandscapeGpuActiveChange;
    onDragonGpuActiveRef.current = onDragonGpuActiveChange;
    onPhoenixGpuActiveRef.current = onPhoenixGpuActiveChange;
    onGoatGpuActiveRef.current = onGoatGpuActiveChange;
    onAnchorsResolvedRef.current = onAnchorsResolved;
    onEntranceFrameRef.current = onEntranceFrame;
    onToggleAnchorDebugRef.current = onToggleAnchorDebug;

    const [canvasVisible, setCanvasVisible] = useState(false);
    const [glError, setGlError] = useState(false);

    useEffect(() => {
      if (replayNonce > prevReplayNonceRef.current) {
        prevReplayNonceRef.current = replayNonce;
        if (!isStaticFallback) {
          replayHandlerRef.current?.();
        }
      }
    }, [replayNonce, isStaticFallback]);

    useEffect(() => {
      if (isStaticFallback) {
        setCanvasVisible(false);
        onWebglFailedRef.current?.(false);
        onLandscapeGpuActiveRef.current?.(false);
        onDragonGpuActiveRef.current?.(false);
        onPhoenixGpuActiveRef.current?.(false);
        onGoatGpuActiveRef.current?.(false);
        return;
      }

      const host = hostRef.current;
      if (!host) return;

      setGlError(false);
      onWebglFailedRef.current?.(false);

      let renderer: THREE.WebGLRenderer | null = null;
      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setGlError(true);
        onWebglFailedRef.current?.(true);
        onLandscapeGpuActiveRef.current?.(false);
        onDragonGpuActiveRef.current?.(false);
        onPhoenixGpuActiveRef.current?.(false);
        onGoatGpuActiveRef.current?.(false);
        return;
      }

      const initW = Math.max(320, host.clientWidth || 1280);
      const initH = Math.max(320, host.clientHeight || 820);
      const initQuality = seasonalEngine.getConfig().quality;
      let appliedRenderScale = getQualityRenderScale(initQuality, window.devicePixelRatio || 1) || 1;
      renderer.setPixelRatio(appliedRenderScale);
      renderer.setSize(initW, initH);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.autoClear = false;
      renderer.domElement.style.pointerEvents = 'none';
      host.appendChild(renderer.domElement);

      // Ephemeral software-renderer detection (in-memory only, zero fingerprinting/storage)
      try {
        const gl = renderer.getContext();
        const dbgExt = gl.getExtension('WEBGL_debug_renderer_info');
        const glRendererStr = dbgExt
          ? String(gl.getParameter(dbgExt.UNMASKED_RENDERER_WEBGL))
          : String(gl.getParameter(gl.RENDERER));
        seasonalEngine.setSoftwareRendererDetected(isSoftwareWebGLRenderer(glRendererStr));
      } catch {
        seasonalEngine.setSoftwareRendererDetected(false);
      }

      const applyQualityRenderScale = (q: QualityLevel) => {
        if (!renderer || q === 'static') return;
        const nextScale = getQualityRenderScale(q, window.devicePixelRatio || 1);
        if (nextScale > 0 && Math.abs(nextScale - appliedRenderScale) > 0.005) {
          appliedRenderScale = nextScale;
          renderer.setPixelRatio(appliedRenderScale);
          renderer.setSize(stageW, stageH, false);
        }
      };

      let disposed = false;
      let isInView = true;
      let stageW = initW;
      let stageH = initH;
      let lastFrameCtx: EngineFrameContext | null = null;
      let isWireframe = false;
      let lastCompositeCalls = 0;
      let lastCompositeTriangles = 0;
      let manualGoatGaze: GoatGazeOverride | null = null;
      let cachedAnchors: ResolvedHeroAnchors | null = null;
      let lastAnchorSig = '';
      const entrance = new EntranceChoreographyController(sessionEntranceSettled);

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setGlError(true);
        setCanvasVisible(false);
        onWebglFailedRef.current?.(true);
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
        wallDtSec: 0,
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

      const resolveCurrentAnchors = (forceRefresh = false): ResolvedHeroAnchors => {
        const camPos = landscapePass.camera.position;
        const sig = `${stageW}:${stageH}:${landscapePass.getCameraPreset()}:${camPos.x.toFixed(3)}:${camPos.y.toFixed(3)}:${camPos.z.toFixed(3)}`;
        if (!forceRefresh && cachedAnchors && sig === lastAnchorSig) {
          return cachedAnchors;
        }
        lastAnchorSig = sig;
        cachedAnchors = resolveHeroSceneAnchors(stageW, stageH, {
          cameraPreset: landscapePass.getCameraPreset(),
          projectWorld: (pt) => landscapePass.projectWorld(pt),
        });
        return cachedAnchors;
      };

      const emitResolvedAnchors = (): ResolvedHeroAnchors => {
        const anchors = resolveCurrentAnchors(true);
        onAnchorsResolvedRef.current?.(anchors);
        return anchors;
      };

      const applyStageFrame = (
        ctx: EngineFrameContext,
        anchors: ResolvedHeroAnchors,
        snapGoat = false,
      ) => {
        const allReady =
          landscapePass.isReady() &&
          dragonOverlay.isReady() &&
          phoenixOverlay.isReady() &&
          goatOverlay.isReady();
        const entSnap = entrance.step({
          dtSec: ctx.dtSec,
          wallDtSec: ctx.wallDtSec,
          isVisible: isInView,
          isHidden: document.hidden,
          isReducedMotion: ctx.isReducedMotion,
          effectsEnabled: ctx.config.enabled,
          isStaticQuality: ctx.config.quality === 'static',
          heroExitProgress: ctx.heroExitProgress,
          allReady,
          anchors,
          viewportW: window.innerWidth || stageW,
        });
        if (entSnap.state === 'AMBIENT') {
          sessionEntranceSettled = true;
        }
        landscapePass.update(ctx, entSnap);
        const liveAnchors = resolveCurrentAnchors(false);
        onEntranceFrameRef.current?.(entSnap, liveAnchors);
        dragonOverlay.update(ctx, entSnap.dragon);
        phoenixOverlay.update(ctx, entSnap.phoenix);
        goatOverlay.update(ctx, liveAnchors, manualGoatGaze ?? entSnap.goatGaze, snapGoat);
        renderComposite();
        return entSnap;
      };

      const landscapePass = new HeroLandscapePass(
        renderer,
        initW,
        initH,
        () => {
          if (disposed) return;
          const ctx = lastFrameCtx ?? buildFallbackCtx();
          const anchors = emitResolvedAnchors();
          applyStageFrame(ctx, anchors, true);
          setCanvasVisible(true);
          onLandscapeGpuActiveRef.current?.(true);
        },
        () => {
          if (disposed) return;
          setGlError(true);
          setCanvasVisible(false);
          onLandscapeGpuActiveRef.current?.(false);
        },
      );

      const dragonOverlay = new DragonWebGLOverlay(
        renderer,
        initW,
        initH,
        () => {
          if (disposed) return;
          const ctx = lastFrameCtx ?? buildFallbackCtx();
          applyStageFrame(ctx, resolveCurrentAnchors(), true);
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
          applyStageFrame(ctx, resolveCurrentAnchors(), true);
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
          applyStageFrame(ctx, resolveCurrentAnchors(), true);
          setCanvasVisible(true);
          onGoatGpuActiveRef.current?.(true);
        },
        () => {
          if (disposed) return;
          onGoatGpuActiveRef.current?.(false);
        },
      );

      // Mutating QA / Visual Proof handle strictly gated to DEV or explicit test-only build (`VITE_LX_QA=1`)!
      if (ENABLE_QA_HOOKS) {
        (window as unknown as Record<string, unknown>).__LX_HERO_DEBUG__ = {
          setCameraPreset: (preset: HeroCameraPreset) => {
            landscapePass.setCameraPreset(preset);
            const anchors = emitResolvedAnchors();
            applyStageFrame(lastFrameCtx ?? buildFallbackCtx(), anchors, true);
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
            goatOverlay.update(ctx, resolveCurrentAnchors(true), manualGoatGaze, true);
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
            goatOverlay.update(ctx, resolveCurrentAnchors(true), manualGoatGaze, true);
            renderComposite();
            return goatOverlay.getTelemetry();
          },
          seekEntrance: (activeSec: number) => {
            const anchors = resolveCurrentAnchors(true);
            const ctx = lastFrameCtx ?? buildFallbackCtx();
            const entSnap = entrance.seekForQA(activeSec, anchors, window.innerWidth || stageW);
            landscapePass.update(ctx, entSnap);
            onEntranceFrameRef.current?.(entSnap, anchors);
            dragonOverlay.update(ctx, entSnap.dragon);
            phoenixOverlay.update(ctx, entSnap.phoenix);
            goatOverlay.update(ctx, anchors, manualGoatGaze ?? entSnap.goatGaze, true);
            renderComposite();
            return {
              state: entSnap.state,
              introActiveSec: entSnap.introActiveSec,
              progress: entSnap.progress,
              playCount: entSnap.playCount,
              targets: entSnap.targets,
              goat: goatOverlay.getTelemetry(),
            };
          },
          triggerContextLoss: () => {
            onContextLost(new Event('webglcontextlost'));
            return true;
          },
          getEntranceState: () => {
            const meta = entrance.getLastSnapshotMeta();
            const isIntro = meta.state === 'INTRO';
            const t = meta.introActiveSec;
            const dragonEmergenceVfxWeight =
              isIntro && t >= 0.15 && t <= 2.8 ? Number(Math.sin(((t - 0.15) / 2.65) * Math.PI).toFixed(3)) : 0;
            const phoenixTakeoffVfxWeight =
              isIntro && t >= 1.9 && t <= 3.85 ? Number(Math.sin(((t - 1.9) / 1.95) * Math.PI).toFixed(3)) : 0;
            return {
              ...meta,
              dragonEmergenceVfxWeight,
              phoenixTakeoffVfxWeight,
            };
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
            entranceState: entrance.getState(),
            entranceActiveSec: Number(entrance.getIntroActiveSec().toFixed(3)),
            entrancePlayCount: entrance.getPlayCount(),
          }),
        };
      }

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !renderer || disposed) return;
        // Guard against collapsed/hidden 0x0 host during breakpoint/static transitions (prevents stale 320x320 anchors!)
        if (entry.contentRect.width < 120 || entry.contentRect.height < 120) return;
        stageW = Math.max(320, Math.round(entry.contentRect.width));
        stageH = Math.max(320, Math.round(entry.contentRect.height));
        appliedRenderScale = getQualityRenderScale(seasonalEngine.getConfig().quality, window.devicePixelRatio || 1) || 1;
        renderer.setPixelRatio(appliedRenderScale);
        renderer.setSize(stageW, stageH);
        landscapePass.setSize(stageW, stageH);
        dragonOverlay.setSize(stageW, stageH);
        phoenixOverlay.setSize(stageW, stageH);
        goatOverlay.setSize(stageW, stageH);
        const anchors = emitResolvedAnchors();
        if (lastFrameCtx) {
          applyStageFrame({ ...lastFrameCtx, dtSec: 0, wallDtSec: 0 }, anchors, true);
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
        applyQualityRenderScale(cfg.quality);
        landscapePass.setVisibleFromConfig(cfg.layers.landscape);
        dragonOverlay.setVisibleFromConfig(cfg.layers.dragon);
        phoenixOverlay.setVisibleFromConfig(cfg.layers.phoenix);
        goatOverlay.setVisibleFromConfig(cfg.layers.landscape);
        if (lastFrameCtx) {
          const updatedCtx: EngineFrameContext = { ...lastFrameCtx, dtSec: 0, wallDtSec: 0, config: cfg };
          lastFrameCtx = updatedCtx;
          applyStageFrame(updatedCtx, resolveCurrentAnchors(false), false);
        }
      });

      replayHandlerRef.current = () => {
        if (disposed) return;
        sessionEntranceSettled = false;
        manualGoatGaze = null;
        entrance.requestReplay();
        const ctx = lastFrameCtx ?? buildFallbackCtx();
        const anchors = resolveCurrentAnchors(true);
        applyStageFrame({ ...ctx, dtSec: 0, wallDtSec: 0 }, anchors, true);
      };

      const unsub = seasonalEngine.subscribeFrame((ctx) => {
        if (disposed || !renderer || !isInView || document.hidden) return;
        lastFrameCtx = ctx;
        applyStageFrame(ctx, resolveCurrentAnchors(false), false);
      });

      return () => {
        disposed = true;
        replayHandlerRef.current = null;
        if (ENABLE_QA_HOOKS) {
          delete (window as unknown as Record<string, unknown>).__LX_HERO_DEBUG__;
        }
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
