import React, { useEffect, useRef, useState } from 'react';
import {
  evaluateUnboxingChoreography,
  type UnboxingVisualListener,
} from '@animation/index';

interface ContinuousUnboxStripViewProps {
  /** High-res 840x840 same-model closed render (0%) */
  closedSrc: string;
  /** High-res 840x840 same-model open render (100%) */
  openedSrc: string;
  /** Lazy-loaded 4x3 same-model 12-frame continuous strip (0% -> 100%) */
  stripSrc: string;
  /** Accessible alt description */
  alt: string;
  /** Static / controlled progress (used when subscribeVisualProgress is not supplied, e.g. Chapter 04) */
  progress: number;
  /** Whether the user has hovered/armed/interacted so the 12-frame strip should lazy-load */
  shouldLoadStrip: boolean;
  /** Optional 60fps imperative subscription (ZERO React re-renders per frame in Hero!) */
  subscribeVisualProgress?: (fn: UnboxingVisualListener) => () => void;
  className?: string;
}

const COLS = 4;
const ROWS = 3;
const LAST_FRAME = COLS * ROWS - 1; // 11

function frameBgPosition(idx: number): string {
  const clamped = Math.max(0, Math.min(LAST_FRAME, idx));
  const col = clamped % COLS;
  const row = Math.floor(clamped / COLS);
  const px = (col / (COLS - 1)) * 100;
  const py = (row / (ROWS - 1)) * 100;
  return `${px.toFixed(4)}% ${py.toFixed(4)}%`;
}

const loadedStripCache = new Set<string>();

/**
 * Same-Model Continuous 12-Frame Unboxing Renderer (ZERO extra WebGL context, ZERO extra <canvas>,
 * ZERO initial Hero GLB or strip preload!).
 * - At progress === 0: crisp 840x840 `closedSrc` (exact pixel match to strip frame 0).
 * - Across 0 < progress < 1: dual-layer GPU-composited sprite frame cross-interpolation across
 *   frames 0..11 showing real clasp unlatching, rear-hinge rotation, warm seam glow, gentle camera
 *   elevation & seated velvet tray reveal without base sliding.
 * - At progress === 1: seamlessly displays full-res 840x840 `openedSrc` (exact pixel match to frame 11).
 */
export const ContinuousUnboxStripView: React.FC<ContinuousUnboxStripViewProps> = React.memo(
  ({
    closedSrc,
    openedSrc,
    stripSrc,
    alt,
    progress,
    shouldLoadStrip,
    subscribeVisualProgress,
    className = '',
  }) => {
    const [stripReady, setStripReady] = useState<boolean>(() => loadedStripCache.has(stripSrc));

    const closedRef = useRef<HTMLImageElement>(null);
    const openedRef = useRef<HTMLImageElement>(null);
    const frameARef = useRef<HTMLDivElement>(null);
    const frameBRef = useRef<HTMLDivElement>(null);
    const seamGlowRef = useRef<HTMLDivElement>(null);

    const stripReadyRef = useRef(stripReady);
    stripReadyRef.current = stripReady;

    // Lazy-load 12-frame strip strictly on hover/interaction/scroll approach (NEVER on initial Hero idle paint!)
    useEffect(() => {
      if (loadedStripCache.has(stripSrc)) {
        setStripReady(true);
        return;
      }
      setStripReady(false);
      if (!shouldLoadStrip) return;

      let cancelled = false;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        loadedStripCache.add(stripSrc);
        if (!cancelled) setStripReady(true);
      };
      img.src = stripSrc;
      return () => {
        cancelled = true;
      };
    }, [stripSrc, shouldLoadStrip]);

    const applyVisualProgress = (pRaw: number) => {
      const p = Math.max(0, Math.min(1, pRaw));
      const pose = evaluateUnboxingChoreography(p);
      const ready = stripReadyRef.current;

      if (seamGlowRef.current) {
        const gOp = pose.seamWarmGlow * (1 - p * 0.25) * 0.58;
        seamGlowRef.current.style.opacity = gOp.toFixed(3);
      }

      if (!ready) {
        // Graceful fallback while strip finishes its ~100ms lazy decode: smooth continuous opacity transition
        if (closedRef.current) closedRef.current.style.opacity = String(1 - p);
        if (openedRef.current) openedRef.current.style.opacity = String(p);
        if (frameARef.current) frameARef.current.style.opacity = '0';
        if (frameBRef.current) frameBRef.current.style.opacity = '0';
        return;
      }

      if (p <= 0.002) {
        if (closedRef.current) closedRef.current.style.opacity = '1';
        if (openedRef.current) openedRef.current.style.opacity = '0';
        if (frameARef.current) frameARef.current.style.opacity = '0';
        if (frameBRef.current) frameBRef.current.style.opacity = '0';
        return;
      }

      if (p >= 0.998) {
        if (closedRef.current) closedRef.current.style.opacity = '0';
        if (openedRef.current) openedRef.current.style.opacity = '1';
        if (frameARef.current) frameARef.current.style.opacity = '0';
        if (frameBRef.current) frameBRef.current.style.opacity = '0';
        return;
      }

      const fFloat = pose.stripFrameFloat;
      const idxA = Math.floor(fFloat);
      const idxB = Math.min(LAST_FRAME, idxA + 1);
      const frac = fFloat - idxA;

      if (closedRef.current) closedRef.current.style.opacity = '0';
      if (openedRef.current) openedRef.current.style.opacity = '0';
      if (frameARef.current) {
        frameARef.current.style.backgroundPosition = frameBgPosition(idxA);
        frameARef.current.style.opacity = '1';
      }
      if (frameBRef.current) {
        frameBRef.current.style.backgroundPosition = frameBgPosition(idxB);
        frameBRef.current.style.opacity = idxB === idxA ? '0' : frac.toFixed(3);
      }
    };

    // Imperative 60fps binding when driven by GiftUnboxingStateMachine (Hero)
    useEffect(() => {
      if (!subscribeVisualProgress) return;
      return subscribeVisualProgress((p) => {
        applyVisualProgress(p);
      });
    }, [subscribeVisualProgress, stripReady, stripSrc]);

    // Controlled prop binding when driven by scroll/slider (Chapter 04) or initial render
    useEffect(() => {
      if (subscribeVisualProgress) return;
      applyVisualProgress(progress);
    }, [progress, subscribeVisualProgress, stripReady, stripSrc]);

    const spriteBaseStyle: React.CSSProperties = stripReady
      ? {
          backgroundImage: `url(${stripSrc})`,
          backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
          backgroundRepeat: 'no-repeat',
        }
      : {};

    return (
      <div
        className={`relative h-full w-full select-none ${className}`}
        data-unbox-strip-ready={stripReady ? 'true' : 'false'}
      >
        {/* Warm interior seam glow rising gently as lid opens */}
        <div
          ref={seamGlowRef}
          className="pointer-events-none absolute inset-[14%] rounded-full mix-blend-screen"
          style={{
            opacity: 0,
            background:
              'radial-gradient(ellipse 68% 48% at 50% 56%, rgba(255, 222, 138, 0.55) 0%, rgba(233, 184, 77, 0.16) 54%, transparent 78%)',
          }}
          aria-hidden="true"
        />

        {/* High-res Closed Endpoint (0%) */}
        <img
          ref={closedRef}
          src={closedSrc}
          alt={alt}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow-[0_20px_32px_rgba(18,2,4,0.68)]"
          style={{ opacity: 1 }}
          draggable={false}
          decoding="async"
        />

        {/* Interpolated Continuous Hinge Strip Layers (0% < p < 100%) */}
        <div
          ref={frameARef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_22px_36px_rgba(18,2,4,0.68)]"
          style={{ ...spriteBaseStyle, opacity: 0 }}
        />
        <div
          ref={frameBRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_22px_36px_rgba(18,2,4,0.68)]"
          style={{ ...spriteBaseStyle, opacity: 0 }}
        />

        {/* High-res Opened Endpoint (100%) */}
        <img
          ref={openedRef}
          src={openedSrc}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow-[0_24px_38px_rgba(233,184,77,0.28)]"
          style={{ opacity: 0 }}
          draggable={false}
          decoding="async"
        />
      </div>
    );
  },
);
ContinuousUnboxStripView.displayName = 'ContinuousUnboxStripView';
