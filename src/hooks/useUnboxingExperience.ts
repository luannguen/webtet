import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GiftUnboxingStateMachine, type UnboxingSnapshot } from '@animation/index';

export function useUnboxingExperience(hoverEnabled: boolean, dwellMs = 280) {
  const machineRef = useRef<GiftUnboxingStateMachine | null>(null);
  if (!machineRef.current) {
    machineRef.current = new GiftUnboxingStateMachine(dwellMs);
  }

  const [snapshot, setSnapshot] = useState<UnboxingSnapshot>(() =>
    machineRef.current!.getSnapshot(),
  );

  useEffect(() => {
    const machine = machineRef.current!;
    const unsub = machine.subscribe(setSnapshot);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && machine.getSnapshot().state !== 'Idle') {
        machine.forceClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unsub();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    const machine = machineRef.current;
    return () => {
      machine?.destroy();
    };
  }, []);

  const handlePointerEnter = useCallback(() => {
    machineRef.current?.pointerEnter(hoverEnabled);
  }, [hoverEnabled]);

  const handlePointerLeave = useCallback(() => {
    machineRef.current?.pointerLeave();
  }, []);

  const handleToggleOpen = useCallback(() => {
    machineRef.current?.toggleClickOpen();
  }, []);

  const handleOpenLocked = useCallback(() => {
    machineRef.current?.openLocked();
  }, []);

  const handleClose = useCallback(() => {
    machineRef.current?.forceClose();
  }, []);

  const handleInspectItem = useCallback((itemId: string | null) => {
    machineRef.current?.inspectItem(itemId);
  }, []);

  const handleFocusChange = useCallback((focused: boolean) => {
    machineRef.current?.setInteriorFocus(focused);
  }, []);

  const isOpen = useMemo(
    () =>
      snapshot.state === 'Opening' ||
      snapshot.state === 'Opened' ||
      snapshot.state === 'RevealingProducts' ||
      snapshot.state === 'ProductInspecting',
    [snapshot.state],
  );

  return {
    snapshot,
    isOpen,
    handlePointerEnter,
    handlePointerLeave,
    handleToggleOpen,
    handleOpenLocked,
    handleClose,
    handleInspectItem,
    handleFocusChange,
  };
}
