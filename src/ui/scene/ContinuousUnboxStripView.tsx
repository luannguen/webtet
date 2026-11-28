import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  evaluateUnboxingChoreography,
  sharedUnboxStripCache,
  type UnboxingVisualListener,
} from '@animation/index';

interface ContinuousUnboxStripViewProps {
  /** High-res 840x840 same-model closed render (0%) */
  closedSrc: string;
  /** High-res 840x840 same-model open render (100%) */
  openedSrc: string;
  /** Lazy-loaded 4x3 same-model 12-frame sequence strip (0% -> 100%) */
  stripSrc: string;
  /** Accessible alt description */
  alt: string;
  /** Static / controlled progress (used when subscribeVisualProgress is not supplied, e.g. Chapter 04) */
  progress: number;
  /** Whether the user has hovered/armed/interacted so the 12-frame strip should lazy-load */
  shouldLoadStrip: boolean;
  /** Optional 60fps imperative subscription (ZERO React re-renders per frame in Hero!) */
  subscribeVisualProgress?: (fn: UnboxingVisualListener) => () => void;
  /** Optional class applied to the outer wrapper */
  className?: string;
}

type StripLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

const COLS = 4;
const ROWS = 3;
const LAST_FRAME = COLS * ROWS - 1; // 11 (12 discrete Cycles frames: 0..11)

function frameBgPosition(idx: number): string {
  const clamped = Math.max(0, Math.min(LAST_FRAME, idx));
  const col = clamped % COLS;
  const row = Math.floor(clamped / COLS);
  const px = (col / (COLS - 1)) * 100;
  const py = (row / (ROWS - 1)) * 100;
  return `${px.toFixed(4)}% ${py.toFixed(4)}%`;
}

/**
 * Hardened Same-Model 12-Frame Unboxing Renderer (LX-V2-HANDOFF-06 Stage A):
 * - Enforces an explicit 1:1 `aspect-square` inner canvas so `closedSrc`, `openedSrc`, and the 4x3
 *   square-cell strip ALWAYS preserve identical aspect ratio & pixel framing (zero stretching).
 * - Uses crisp SINGLE-LAYER discrete nearest-frame stepping across the 12 source Cycles frames (honest
 *   12-frame sequence — NEVER claims 12 source frames equal 60 unique animation frames, and eliminates
 *   the double-lid ghosting caused by stacking two semi-opaque alpha frames!).
 * - Binds load/decode/error status strictly to the CURRENT `stripSrc` URL (eliminates stale ready flash
 *   when switching editions), waits for `img.decode()` before painting, handles `onerror` gracefully,
 *   and stores decoded references inside `sharedUnboxStripCache` (bounded LRU max 2 strips).
 * - While strip is loading or errored, holds crisp opaque `closedSrc` / `openedSrc` endpoints cleanly —
 *   NEVER crossfades two conflicting endpoint opacities on top of each other!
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
    const [loadState, setLoadState] = useState<{ url: string; status: StripLoadStatus }>(() => ({
      url: stripSrc,
      status: sharedUnboxStripCache.has(stripSrc) ? 'ready' : 'idle',
    }));

    // Synchronously bound readiness to CURRENT `stripSrc` — zero stale atlas from previous edition!
    const isCached = sharedUnboxStripCache.has(stripSrc);
    const currentStatus: StripLoadStatus = isCached
      ? 'ready'
      : loadState.url === stripSrc
        ? loadState.status
        : shouldLoadStrip
          ? 'loading'
          : 'idle';
    const isCurrentStripReady = currentStatus === 'ready';

    const closedRef = useRef<HTMLImageElement>(null);
    const openedRef = useRef<HTMLImageElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const seamGlowRef = useRef<HTMLDivElement>(null);
    const rootRef = useRef<HTMLDivElement>(null);

    const readyUrlRef = useRef<string | null>(isCurrentStripReady ? stripSrc : null);
    readyUrlRef.current = isCurrentStripReady ? stripSrc : null;
    const currentStripSrcRef = useRef(stripSrc);
    currentStripSrcRef.current = stripSrc;
    const latestProgressRef = useRef(progress);
    if (!subscribeVisualProgress) {
      latestProgressRef.current = progress;
    }

    // Lazy-load & explicitly decode 12-frame strip strictly on hover/click/scroll approach
    useEffect(() => {
      if (sharedUnboxStripCache.has(stripSrc)) {
        sharedUnboxStripCache.get(stripSrc); // refresh LRU recency
        setLoadState((prev) =>
          prev.url === stripSrc && prev.status === 'ready' ? prev : { url: stripSrc, status: 'ready' },
        );
        return;
      }

      if (!shouldLoadStrip) {
        setLoadState((prev) =>
          prev.url === stripSrc && prev.status === 'idle' ? prev : { url: stripSrc, status: 'idle' },
        );
        return;
      }

      let cancelled = false;
      setLoadState({ url: stripSrc, status: 'loading' });

      const img = new Image();
      img.decoding = 'async';

      const commitReady = () => {
        if (cancelled || currentStripSrcRef.current !== stripSrc) return;
        if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
          sharedUnboxStripCache.delete(stripSrc);
          setLoadState({ url: stripSrc, status: 'error' });
          return;
        }
        sharedUnboxStripCache.set(stripSrc, {
          url: stripSrc,
          width: img.naturalWidth,
          height: img.naturalHeight,
          image: img,
        });
        setLoadState({ url: stripSrc, status: 'ready' });
      };

      const commitError = () => {
        if (cancelled) return;
        sharedUnboxStripCache.delete(stripSrc);
        if (currentStripSrcRef.current === stripSrc) {
          setLoadState({ url: stripSrc, status: 'error' });
        }
      };

      img.onload = () => {
        if (cancelled) return;
        if (typeof img.decode === 'function') {
          img
            .decode()
            .then(commitReady)
            .catch(() => {
              // Some headless/legacy builds reject decode() even when naturalWidth > 0; validate pixels cleanly
              if (img.naturalWidth > 0) commitReady();
              else commitError();
            });
        } else {
          commitReady();
        }
      };
      img.onerror = commitError;
      img.src = stripSrc;

      return () => {
        cancelled = true;
        img.onload = null;
        img.onerror = null;
      };
    }, [stripSrc, shouldLoadStrip]);

    const applyVisualProgress = useCallback((pRaw: number) => {
      const p = Math.max(0, Math.min(1, pRaw));
      latestProgressRef.current = p;
      const pose = evaluateUnboxingChoreography(p);
      const ready = readyUrlRef.current === currentStripSrcRef.current;

      if (seamGlowRef.current) {
        const gOp = pose.seamWarmGlow * (1 - p * 0.22) * 0.56;
        seamGlowRef.current.style.opacity = gOp.toFixed(3);
      }

      // Honest static endpoint hold while strip is loading or failed: NEVER ghost-blend closed + opened!
      if (!ready) {
        const showOpenedEndpoint = p >= 0.5;
        if (closedRef.current) closedRef.current.style.opacity = showOpenedEndpoint ? '0' : '1';
        if (openedRef.current) openedRef.current.style.opacity = showOpenedEndpoint ? '1' : '0';
        if (frameRef.current) frameRef.current.style.opacity = '0';
        if (rootRef.current) rootRef.current.dataset.unboxFrame = showOpenedEndpoint ? '11' : '0';
        return;
      }

      if (p <= 0.008) {
        if (closedRef.current) closedRef.current.style.opacity = '1';
        if (openedRef.current) openedRef.current.style.opacity = '0';
        if (frameRef.current) frameRef.current.style.opacity = '0';
        if (rootRef.current) rootRef.current.dataset.unboxFrame = '0';
        return;
      }

      if (p >= 0.992) {
        if (closedRef.current) closedRef.current.style.opacity = '0';
        if (openedRef.current) openedRef.current.style.opacity = '1';
        if (frameRef.current) frameRef.current.style.opacity = '0';
        if (rootRef.current) rootRef.current.dataset.unboxFrame = String(LAST_FRAME);
        return;
      }

      // Single crisp nearest-frame step across 12 Cycles renders (0% double-lid ghosting!)
      const frameIdx = Math.min(LAST_FRAME, Math.max(0, Math.round(pose.stripFrameFloat)));
      if (closedRef.current) closedRef.current.style.opacity = '0';
      if (openedRef.current) openedRef.current.style.opacity = '0';
      if (frameRef.current) {
        frameRef.current.style.backgroundPosition = frameBgPosition(frameIdx);
        frameRef.current.style.opacity = '1';
      }
      if (rootRef.current) rootRef.current.dataset.unboxFrame = String(frameIdx);
    }, []);

    // Imperative 60fps binding when driven by GiftUnboxingStateMachine (Hero)
    useEffect(() => {
      if (!subscribeVisualProgress) return;
      return subscribeVisualProgress((p) => {
        applyVisualProgress(p);
      });
    }, [subscribeVisualProgress, applyVisualProgress, isCurrentStripReady, stripSrc]);

    // Controlled prop binding when driven by scroll/slider (Chapter 04 / Collection) or strip readiness change
    useEffect(() => {
      if (subscribeVisualProgress) {
        applyVisualProgress(latestProgressRef.current);
        return;
      }
      applyVisualProgress(progress);
    }, [progress, subscribeVisualProgress, applyVisualProgress, isCurrentStripReady, stripSrc]);

    const spriteStyle: React.CSSProperties = isCurrentStripReady
      ? {
          backgroundImage: `url(${stripSrc})`,
          backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
          backgroundRepeat: 'no-repeat',
        }
      : {};

    return (
      <div
        ref={rootRef}
        className={`relative flex h-full w-full items-center justify-center select-none ${className}`}
        data-unbox-strip-ready={isCurrentStripReady ? 'true' : 'false'}
        data-unbox-strip-state={currentStatus}
        data-unbox-frame="0"
      >
        {/* Strict 1:1 square inner stage guarantees identical aspect framing across endpoints & 4x3 strip */}
        <div className="relative aspect-square h-full max-h-full w-full max-w-full">
          {/* Warm interior seam glow rising smoothly at 60fps as lid opens */}
          <div
            ref={seamGlowRef}
            className="pointer-events-none absolute inset-[12%] rounded-full mix-blend-screen"
            style={{
              opacity: 0,
              background:
                'radial-gradient(ellipse 68% 48% at 50% 56%, rgba(255, 224, 140, 0.56) 0%, rgba(233, 184, 77, 0.16) 54%, transparent 78%)',
            }}
            aria-hidden="true"
          />

          {/* High-res Closed Endpoint (0%) */}
          <img
            ref={closedRef}
            src={closedSrc}
            alt={alt}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(16,2,4,0.58)]"
            style={{ opacity: 1 }}
            draggable={false}
            decoding="async"
          />

          {/* Single Crisp 12-Frame Strip Layer (ZERO double-lid ghosting!) */}
          <div
            ref={frameRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_16px_28px_rgba(16,2,4,0.60)]"
            style={{ ...spriteStyle, opacity: 0 }}
          />

          {/* High-res Opened Endpoint (100%) */}
          <img
            ref={openedRef}
            src={openedSrc}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-contain drop-shadow-[0_18px_32px_rgba(233,184,77,0.26)]"
            style={{ opacity: 0 }}
            draggable={false}
            decoding="async"
          />
        </div>
      </div>
    );
  },
);
ContinuousUnboxStripView.displayName = 'ContinuousUnboxStripView';
