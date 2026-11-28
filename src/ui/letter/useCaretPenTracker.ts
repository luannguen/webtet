import { useCallback, useEffect, useRef } from 'react';
import { LETTER_PEN_ANCHOR } from '@asset/letterAssets';

const MIRROR_STYLE_PROPS = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'lineHeight',
  'letterSpacing',
  'wordSpacing',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'boxSizing',
  'textIndent',
  'textAlign',
  'direction',
  'tabSize',
] as const;

interface UseCaretPenTrackerOptions {
  isOpen: boolean;
  isMotionActive: boolean;
  paperRef: React.RefObject<HTMLElement | null>;
  penRef: React.RefObject<HTMLImageElement | null>;
  scrollContainerRef: React.RefObject<HTMLElement | null>;
}

/**
 * Calibrated native DOM caret tracker for the fountain pen overlay (LX-V2-LETTER-IMPLEMENT-01).
 * - Zero permanent rAF polling loop: coalesces measurement to one rAF only on DOM/input/selection/font events.
 * - Uses textContent / Text nodes only (never innerHTML), never persists PII, never mutates value/selection.
 * - Handles explicit newlines (\n), trailing newline, soft wrap, scrollTop/scrollLeft, paste, delete,
 *   Home/End, selection clicks, and IME compositionstart/compositionend.
 * - Positions the rotated nib pixel (11.5, 75.8 of 553x93) directly at the measured caret baseline.
 */
export function useCaretPenTracker({
  isOpen,
  isMotionActive,
  paperRef,
  penRef,
  scrollContainerRef,
}: UseCaretPenTrackerOptions) {
  const rafRef = useRef<number>(0);
  const composingRef = useRef<boolean>(false);

  const hidePen = useCallback(() => {
    const pen = penRef.current;
    if (pen) {
      pen.dataset.visible = 'false';
    }
  }, [penRef]);

  const measureAndPosition = useCallback(() => {
    rafRef.current = 0;
    const pen = penRef.current;
    const paper = paperRef.current;
    if (!pen || !paper || !isOpen || !isMotionActive || composingRef.current) {
      hidePen();
      return;
    }

    if (
      typeof window === 'undefined' ||
      window.matchMedia('(max-width: 768px)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia('(pointer: coarse)').matches
    ) {
      hidePen();
      return;
    }

    const active = document.activeElement;
    if (
      !(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) ||
      !paper.contains(active) ||
      active.type === 'radio' ||
      active.type === 'checkbox' ||
      active.type === 'number' ||
      active.readOnly ||
      active.disabled
    ) {
      hidePen();
      return;
    }

    let caretIndex: number | null = null;
    try {
      caretIndex = active.selectionEnd;
    } catch {
      caretIndex = null;
    }
    if (caretIndex === null) {
      hidePen();
      return;
    }

    const cs = window.getComputedStyle(active);
    const box = active.getBoundingClientRect();
    const paperRect = paper.getBoundingClientRect();
    const isTextarea = active instanceof HTMLTextAreaElement;

    const borderLeft = parseFloat(cs.borderLeftWidth) || 0;
    const borderRight = parseFloat(cs.borderRightWidth) || 0;
    const contentBoxWidth = active.clientWidth + borderLeft + borderRight;

    const mirror = document.createElement('div');
    mirror.setAttribute('aria-hidden', 'true');
    Object.assign(mirror.style, {
      position: 'fixed',
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${contentBoxWidth}px`,
      height: 'auto',
      margin: '0',
      visibility: 'hidden',
      pointerEvents: 'none',
      whiteSpace: isTextarea ? 'pre-wrap' : 'pre',
      overflowWrap: isTextarea ? 'break-word' : 'normal',
      wordBreak: 'normal',
      overflow: 'visible',
      zIndex: '-1',
    });

    for (const prop of MIRROR_STYLE_PROPS) {
      mirror.style[prop] = cs[prop];
    }

    const before = active.value.slice(0, caretIndex);
    const after = active.value.slice(caretIndex);

    mirror.appendChild(document.createTextNode(before));
    const sentinel = document.createElement('span');
    // Zero-width space guarantees exact line box height even directly after an explicit '\n'
    sentinel.textContent = '\u200b';
    mirror.appendChild(sentinel);
    mirror.appendChild(document.createTextNode(after.length > 0 ? after : '\u200b'));

    document.body.appendChild(mirror);
    const sentinelRect = sentinel.getBoundingClientRect();
    mirror.remove();

    const caretViewportX = sentinelRect.left - active.scrollLeft;
    // Typographic ink baseline sits at ~82% down the line box
    const caretViewportY =
      sentinelRect.top + (sentinelRect.bottom - sentinelRect.top) * 0.82 - active.scrollTop;

    // Hide gracefully if caret scrolled outside visible input bounds
    if (
      caretViewportX < box.left - 4 ||
      caretViewportX > box.right + 4 ||
      caretViewportY < box.top - 2 ||
      caretViewportY > box.bottom + 6
    ) {
      hidePen();
      return;
    }

    const penWidth = pen.offsetWidth || 172;
    const penHeight = pen.offsetHeight || penWidth * (LETTER_PEN_ANCHOR.nativeHeight / LETTER_PEN_ANCHOR.nativeWidth);
    const originX = penWidth * (LETTER_PEN_ANCHOR.originXPct / 100);
    const originY = penHeight * (LETTER_PEN_ANCHOR.originYPct / 100);

    // Since CSS transform-origin IS (originX, originY), rotating around it keeps the nib fixed at (left+originX, top+originY)!
    const localLeft = caretViewportX - paperRect.left - originX;
    const localTop = caretViewportY - paperRect.top - originY;

    pen.style.left = `${localLeft.toFixed(2)}px`;
    pen.style.top = `${localTop.toFixed(2)}px`;
    pen.dataset.visible = 'true';

    // Non-PII numeric calibration coordinates for deterministic QA measurement (<= 3 CSS px check)
    pen.dataset.caretVx = caretViewportX.toFixed(2);
    pen.dataset.caretVy = caretViewportY.toFixed(2);
    pen.dataset.nibVx = (paperRect.left + localLeft + originX).toFixed(2);
    pen.dataset.nibVy = (paperRect.top + localTop + originY).toFixed(2);
  }, [hidePen, isMotionActive, isOpen, paperRef, penRef]);

  const schedule = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(measureAndPosition);
  }, [measureAndPosition]);

  useEffect(() => {
    if (!isOpen || !isMotionActive) {
      hidePen();
      return;
    }

    const onCompStart = () => {
      composingRef.current = true;
      hidePen();
    };
    const onCompEnd = () => {
      composingRef.current = false;
      schedule();
    };

    const events: (keyof DocumentEventMap)[] = [
      'input',
      'keyup',
      'keydown',
      'click',
      'focusin',
      'focusout',
      'selectionchange',
    ];
    for (const ev of events) {
      document.addEventListener(ev, schedule, true);
    }
    document.addEventListener('scroll', schedule, true);
    document.addEventListener('compositionstart', onCompStart, true);
    document.addEventListener('compositionend', onCompEnd, true);
    window.addEventListener('resize', schedule, { passive: true });

    const scrollEl = scrollContainerRef.current;
    scrollEl?.addEventListener('scroll', schedule, { passive: true });

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) schedule();
      });
    }

    return () => {
      cancelled = true;
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      for (const ev of events) {
        document.removeEventListener(ev, schedule, true);
      }
      document.removeEventListener('scroll', schedule, true);
      document.removeEventListener('compositionstart', onCompStart, true);
      document.removeEventListener('compositionend', onCompEnd, true);
      window.removeEventListener('resize', schedule);
      scrollEl?.removeEventListener('scroll', schedule);
    };
  }, [hidePen, isMotionActive, isOpen, schedule, scrollContainerRef]);

  return { schedulePenUpdate: schedule, hidePen };
}
