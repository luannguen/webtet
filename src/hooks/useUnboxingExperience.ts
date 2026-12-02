import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GiftUnboxingStateMachine,
  seasonalEngine,
  type UnboxingSnapshot,
  type UnboxingVisualListener,
} from '@animation/index';

const ENABLE_QA_HOOKS = Boolean(import.meta.env.DEV || import.meta.env.VITE_LX_QA === '1');

/**
 * Hero Gift Box Continuous Reversible Unboxing Hook (LX-V2-UNBOX-01).
 * - Steps `GiftUnboxingStateMachine` strictly inside `seasonalEngine.subscribeFrame(...)`
 *   (ZERO extra requestAnimationFrame loops, ZERO 60fps React re-renders!).
 * - Respects modal Escape precedence: never closes underlying Gift Box while `<dialog open>`
 *   (e.g., `OrderLetterDialog`) is the topmost overlay!
 */
export function useUnboxingExperience(
  hoverEnabled: boolean,
  hoverDwellMs: number,
  isMotionActive: boolean,
  validSpecialtyIds?: readonly string[],
) {
  const machineRef = useRef<GiftUnboxingStateMachine | null>(null);
  if (!machineRef.current) {
    // GIFT-HOVER-FOCUS-01 (v2.6.3): Hero strictly enforces click-only opening!
    // Hover / focus enlarges closed gift preview ONLY; explicit click/tap/Enter/Space opens the lid.
    machineRef.current = new GiftUnboxingStateMachine(false, hoverDwellMs, {
      openPolicy: 'click-only',
    });
  }

  const [snapshot, setSnapshot] = useState<UnboxingSnapshot>(() =>
    machineRef.current!.getSnapshot(),
  );

  // Never keep a stale inspected specialty when switching catalog editions (6/8/10/12 items)
  useEffect(() => {
    if (validSpecialtyIds) {
      machineRef.current?.syncValidItemIds(validSpecialtyIds);
    }
  }, [validSpecialtyIds]);

  useEffect(() => {
    const machine = machineRef.current!;
    const unsubSemantic = machine.subscribe(setSnapshot);

    // Step continuous reversible 0..1 unboxing strictly inside the single SeasonalExperienceEngine loop!
    const unsubFrame = seasonalEngine.subscribeFrame((ctx) => {
      const reduced = ctx.isReducedMotion || !ctx.config.enabled || ctx.config.quality === 'static';
      machine.step(ctx.dtSec, reduced);
    });

    // Capture-phase listener guarantees strict topmost-only Escape precedence:
    // OrderLetterDialog (loaded/loading/error) > Mobile Nav Drawer > Hero Gift Box!
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (
        typeof document !== 'undefined' &&
        document.querySelector('dialog[open], [data-lx-topmost-modal="true"], #mobile-nav-drawer')
      ) {
        return;
      }
      const cur = machine.getSnapshot();
      if (cur.state !== 'Closed' || cur.openProgress > 0) {
        machine.forceClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    // Scoped QA unboxing harness strictly gated behind DEV / VITE_LX_QA=1 (absent in clean prod dist!)
    if (ENABLE_QA_HOOKS) {
      (window as unknown as Record<string, unknown>).__LX_UNBOX_DEBUG__ = {
        getSnapshot: () => machine.getSnapshot(),
        getVisualProgress: () => machine.getVisualProgress(),
        seekProgress: (p: number) => machine.seekProgress(p),
        step: (dtSec: number, reduced = false) => machine.step(dtSec, reduced),
        toggleClickOpen: () => machine.toggleClickOpen(),
        forceClose: () => machine.forceClose(),
        pointerEnter: () => machine.onPointerEnter(),
        pointerLeave: () => machine.onPointerLeave(),
      };
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      unsubFrame();
      unsubSemantic();
      if (ENABLE_QA_HOOKS) {
        delete (window as unknown as Record<string, unknown>).__LX_UNBOX_DEBUG__;
      }
      machine.destroy();
    };
  }, []);

  useEffect(() => {
    const cfg = seasonalEngine.getConfig();
    const reduced = !isMotionActive || !cfg.enabled || cfg.quality === 'static';
    // Keep Hero strictly on 'click-only' openPolicy regardless of legacy hoverEnabled flag
    machineRef.current?.configure(false, hoverDwellMs, reduced, 'click-only');
  }, [hoverEnabled, hoverDwellMs, isMotionActive]);

  const handlePointerEnter = useCallback(() => {
    machineRef.current?.onPointerEnter();
  }, []);

  const handlePointerLeave = useCallback(() => {
    machineRef.current?.onPointerLeave();
  }, []);

  const handleToggleOpen = useCallback(() => {
    machineRef.current?.toggleClickOpen();
  }, []);

  const handleClose = useCallback(() => {
    machineRef.current?.forceClose();
  }, []);

  const handleInspectItem = useCallback((id: string | null) => {
    machineRef.current?.inspectItem(id);
  }, []);

  const handleFocusChange = useCallback((focused: boolean) => {
    machineRef.current?.setFocusWithin(focused);
  }, []);

  const getVisualProgress = useCallback(
    () => machineRef.current?.getVisualProgress() ?? 0,
    [],
  );

  const subscribeVisualProgress = useCallback((fn: UnboxingVisualListener) => {
    if (!machineRef.current) return () => undefined;
    return machineRef.current.subscribeVisualProgress(fn);
  }, []);

  const isOpen =
    snapshot.state === 'Opening' ||
    snapshot.state === 'Opened' ||
    snapshot.targetOpen === 1;

  return {
    snapshot,
    isOpen,
    handlePointerEnter,
    handlePointerLeave,
    handleToggleOpen,
    handleClose,
    handleInspectItem,
    handleFocusChange,
    getVisualProgress,
    subscribeVisualProgress,
  };
}
