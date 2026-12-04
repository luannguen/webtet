import React, { useEffect, useRef, useState } from 'react';
import {
  seasonalEngine,
  type EngineFrameContext,
  type ResolvedHeroAnchors,
} from '@animation/index';
import {
  Cinematic266Runtime,
  type Cinematic266Telemetry,
} from './cinematic266/cinematic266Runtime';

export interface CinematicQaHandle {
  getTelemetry: () => Cinematic266Telemetry;
  seek: (seconds: number) => Cinematic266Telemetry;
  setPaused: (paused: boolean) => Cinematic266Telemetry;
  replay: () => Cinematic266Telemetry;
}

declare global {
  interface Window {
    __LX_CINEMATIC_QA__?: CinematicQaHandle;
  }
}

interface HeroCinematicStageProps {
  className?: string;
  isStaticFallback: boolean;
  isMobileViewport?: boolean;
  initialSeekSec?: number | null;
  startPaused?: boolean;
  replayNonce?: number;
  onWebglFailedChange?: (failed: boolean) => void;
  onLandscapeGpuActiveChange?: (active: boolean) => void;
  onDragonGpuActiveChange?: (active: boolean) => void;
  onPhoenixGpuActiveChange?: (active: boolean) => void;
  onGoatGpuActiveChange?: (active: boolean) => void;
  onAnchorsResolved?: (anchors: ResolvedHeroAnchors) => void;
  onPhaseChange?: (state: 'WAIT_READY' | 'INTRO' | 'AMBIENT', playCount: number) => void;
}

function buildInitialFrameContext(): EngineFrameContext {
  const cycleTime = seasonalEngine.getCurrentCycleTime();
  const cfg = seasonalEngine.getConfig();
  return {
    nowMs: performance.now(),
    dtSec: 0,
    wallDtSec: 0,
    elapsedSec: cycleTime,
    timeline: {
      cycleTime,
      normalized: (cycleTime % 30) / 30,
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
    config: cfg,
    isReducedMotion: seasonalEngine.accessibility.isReducedMotion() || !cfg.enabled,
  };
}

/**
 * Lazy-loaded Hero Cinematic 266 WebGL + FX stage mounted inside the live website Hero (`/?cinematic=266`).
 * Strictly driven by seasonalEngine's single rAF clock, pauses offscreen/hidden, and disposes cleanly.
 */
export const HeroCinematicStage: React.FC<HeroCinematicStageProps> = React.memo(
  ({
    className = '',
    isStaticFallback,
    isMobileViewport = false,
    initialSeekSec = null,
    startPaused = false,
    replayNonce = 0,
    onWebglFailedChange,
    onLandscapeGpuActiveChange,
    onDragonGpuActiveChange,
    onPhoenixGpuActiveChange,
    onGoatGpuActiveChange,
    onAnchorsResolved,
    onPhaseChange,
  }) => {
    const hostRef = useRef<HTMLDivElement>(null);
    const glCanvasRef = useRef<HTMLCanvasElement>(null);
    const fxCanvasRef = useRef<HTMLCanvasElement>(null);
    const runtimeRef = useRef<Cinematic266Runtime | null>(null);
    const prevReplayRef = useRef(replayNonce);

    const onWebglFailedRef = useRef(onWebglFailedChange);
    const onLandscapeActiveRef = useRef(onLandscapeGpuActiveChange);
    const onDragonActiveRef = useRef(onDragonGpuActiveChange);
    const onPhoenixActiveRef = useRef(onPhoenixGpuActiveChange);
    const onGoatActiveRef = useRef(onGoatGpuActiveChange);
    const onAnchorsRef = useRef(onAnchorsResolved);
    const onPhaseRef = useRef(onPhaseChange);

    onWebglFailedRef.current = onWebglFailedChange;
    onLandscapeActiveRef.current = onLandscapeGpuActiveChange;
    onDragonActiveRef.current = onDragonGpuActiveChange;
    onPhoenixActiveRef.current = onPhoenixGpuActiveChange;
    onGoatActiveRef.current = onGoatGpuActiveChange;
    onAnchorsRef.current = onAnchorsResolved;
    onPhaseRef.current = onPhaseChange;

    const [stageVisible, setStageVisible] = useState(false);
    const [glFailed, setGlFailed] = useState(false);

    useEffect(() => {
      if (replayNonce > prevReplayRef.current) {
        prevReplayRef.current = replayNonce;
        if (!isStaticFallback) {
          runtimeRef.current?.replay();
        }
      }
    }, [replayNonce, isStaticFallback]);

    useEffect(() => {
      if (isStaticFallback) {
        setStageVisible(false);
        onWebglFailedRef.current?.(false);
        onLandscapeActiveRef.current?.(false);
        onDragonActiveRef.current?.(false);
        onPhoenixActiveRef.current?.(false);
        onGoatActiveRef.current?.(false);
        return;
      }

      const host = hostRef.current;
      const glCanvas = glCanvasRef.current;
      const fxCanvas = fxCanvasRef.current;
      if (!host || !glCanvas || !fxCanvas) return;

      setGlFailed(false);
      onWebglFailedRef.current?.(false);

      let disposed = false;
      let isInView = true;

      const initW = Math.max(320, host.clientWidth || (isMobileViewport ? 390 : 1280));
      const initH = Math.max(180, host.clientHeight || (isMobileViewport ? 220 : 820));

      const runtime = new Cinematic266Runtime(glCanvas, fxCanvas, {
        width: initW,
        height: initH,
        isMobileViewport,
        initialQuality: seasonalEngine.getConfig().quality,
        initialSeekSec,
        startPaused,
        callbacks: {
          onReady: (anchors) => {
            if (disposed) return;
            runtime.stepFrame(buildInitialFrameContext(), true);
            setStageVisible(true);
            onLandscapeActiveRef.current?.(true);
            onDragonActiveRef.current?.(true);
            onPhoenixActiveRef.current?.(true);
            onAnchorsRef.current?.(anchors);
          },
          onError: () => {
            if (disposed) return;
            setGlFailed(true);
            setStageVisible(false);
            onWebglFailedRef.current?.(true);
            onLandscapeActiveRef.current?.(false);
            onDragonActiveRef.current?.(false);
            onPhoenixActiveRef.current?.(false);
            onGoatActiveRef.current?.(false);
          },
          onGoatReadyChange: (active) => {
            if (!disposed) onGoatActiveRef.current?.(active);
          },
          onAnchorsResolved: (anchors) => {
            if (!disposed) onAnchorsRef.current?.(anchors);
          },
          onPhaseChange: (state, playCount) => {
            if (!disposed) onPhaseRef.current?.(state, playCount);
          },
          onSoftwareRendererDetected: (isSoftware) => {
            if (!disposed) seasonalEngine.setSoftwareRendererDetected(isSoftware);
          },
        },
      });
      runtimeRef.current = runtime;

      window.__LX_CINEMATIC_QA__ = {
        getTelemetry: () => runtime.getTelemetry(),
        seek: (seconds: number) => {
          runtime.seek(seconds);
          return runtime.getTelemetry();
        },
        setPaused: (paused: boolean) => {
          runtime.setPaused(paused);
          return runtime.getTelemetry();
        },
        replay: () => {
          runtime.replay();
          return runtime.getTelemetry();
        },
      };

      void runtime.initialize();

      const ro = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (!rect || disposed) return;
        if (rect.width < 120 || rect.height < 120) return;
        runtime.resize(rect.width, rect.height);
      });
      ro.observe(host);

      const io = new IntersectionObserver(
        (entries) => {
          isInView = Boolean(entries[0]?.isIntersecting);
        },
        { rootMargin: '120px' },
      );
      io.observe(host);

      const unsubCfg = seasonalEngine.subscribeConfig((cfg) => {
        if (!disposed) runtime.setQuality(cfg.quality);
      });

      const unsubFrame = seasonalEngine.subscribeFrame((ctx) => {
        if (disposed || !isInView || document.hidden) return;
        runtime.stepFrame(ctx, false);
      });

      return () => {
        disposed = true;
        runtimeRef.current = null;
        if (window.__LX_CINEMATIC_QA__) {
          delete window.__LX_CINEMATIC_QA__;
        }
        onLandscapeActiveRef.current?.(false);
        onDragonActiveRef.current?.(false);
        onPhoenixActiveRef.current?.(false);
        onGoatActiveRef.current?.(false);
        unsubFrame();
        unsubCfg();
        ro.disconnect();
        io.disconnect();
        runtime.dispose();
      };
    }, [isStaticFallback, isMobileViewport, initialSeekSec, startPaused]);

    return (
      <div
        ref={hostRef}
        data-cinematic-stage="266"
        className={`pointer-events-none relative h-full w-full ${className}`}
        aria-hidden="true"
      >
        {!isStaticFallback && !glFailed && (
          <div
            className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-300"
            style={{ opacity: stageVisible ? 1 : 0 }}
          >
            <canvas
              ref={glCanvasRef}
              className="pointer-events-none absolute inset-0 block h-full w-full"
              style={{ filter: 'saturate(1.035) contrast(1.025)' }}
            />
            <canvas
              ref={fxCanvasRef}
              className="pointer-events-none absolute inset-0 block h-full w-full"
            />
          </div>
        )}
      </div>
    );
  },
);
HeroCinematicStage.displayName = 'HeroCinematicStage';
