import type { GiftBoxState } from '../engine/types';

export interface UnboxingSnapshot {
  state: GiftBoxState;
  isLockedOpen: boolean;
  isHovered: boolean;
  openProgress: number; // 0 (closed) -> 1 (fully open)
  inspectedItemId: string | null;
}

type UnboxingListener = (snap: UnboxingSnapshot) => void;

/**
 * Conflict-free Gift Box Unboxing Finite State Machine (§14 & §35).
 * - Hover dwell guard (280ms) prevents accidental opens on pointer sweep.
 * - Click/Tap locks open until user explicitly closes or presses Escape.
 * - Leaving pointer does NOT close when click-locked or when an interior item is focused.
 * - Reverses smoothly if pointer leaves mid-opening.
 */
export class GiftUnboxingStateMachine {
  private state: GiftBoxState = 'Idle';
  private isLockedOpen = false;
  private isHovered = false;
  private suppressHoverUntilLeave = false;
  private hasInteriorFocus = false;
  private inspectedItemId: string | null = null;
  private openProgress = 0;

  private dwellTimer: ReturnType<typeof setTimeout> | null = null;
  private revealTimer: ReturnType<typeof setTimeout> | null = null;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly listeners = new Set<UnboxingListener>();
  private readonly dwellMs: number;

  constructor(dwellMs = 280) {
    this.dwellMs = dwellMs;
  }

  public getSnapshot(): UnboxingSnapshot {
    return {
      state: this.state,
      isLockedOpen: this.isLockedOpen,
      isHovered: this.isHovered,
      openProgress: this.openProgress,
      inspectedItemId: this.inspectedItemId,
    };
  }

  public subscribe(fn: UnboxingListener): () => void {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => {
      this.listeners.delete(fn);
    };
  }

  public pointerEnter(hoverEnabled: boolean): void {
    this.isHovered = true;
    this.clearCloseTimer();
    if (!hoverEnabled || this.suppressHoverUntilLeave) {
      this.emit();
      return;
    }
    if (this.state === 'Idle' || this.state === 'Closing' || this.state === 'Reset') {
      this.state = 'Hovered';
      this.emit();
      this.clearDwellTimer();
      this.dwellTimer = setTimeout(() => {
        if (this.isHovered && !this.isLockedOpen && !this.suppressHoverUntilLeave) {
          this.beginOpening(false);
        }
      }, this.dwellMs);
    } else {
      this.emit();
    }
  }

  public pointerLeave(): void {
    this.isHovered = false;
    this.suppressHoverUntilLeave = false;
    this.clearDwellTimer();
    if (this.isLockedOpen || this.hasInteriorFocus) {
      this.emit();
      return;
    }
    if (this.state === 'Hovered') {
      this.state = 'Idle';
      this.openProgress = 0;
      this.emit();
      return;
    }
    if (
      this.state === 'Opening' ||
      this.state === 'Opened' ||
      this.state === 'RevealingProducts' ||
      this.state === 'ProductInspecting'
    ) {
      this.beginClosing();
    }
  }

  public toggleClickOpen(): void {
    const isCurrentlyOpen =
      this.isLockedOpen ||
      this.state === 'Opening' ||
      this.state === 'Opened' ||
      this.state === 'RevealingProducts' ||
      this.state === 'ProductInspecting';
    if (isCurrentlyOpen) {
      this.forceClose();
    } else {
      this.suppressHoverUntilLeave = false;
      this.isLockedOpen = true;
      this.clearDwellTimer();
      this.clearCloseTimer();
      this.beginOpening(true);
    }
  }

  public openLocked(): void {
    this.suppressHoverUntilLeave = false;
    this.isLockedOpen = true;
    this.clearDwellTimer();
    this.clearCloseTimer();
    this.beginOpening(true);
  }

  public forceClose(): void {
    this.isLockedOpen = false;
    this.suppressHoverUntilLeave = this.isHovered;
    this.hasInteriorFocus = false;
    this.inspectedItemId = null;
    this.clearDwellTimer();
    this.clearRevealTimer();
    this.beginClosing();
  }

  public inspectItem(itemId: string | null): void {
    this.inspectedItemId = itemId;
    if (itemId && (this.state === 'Opened' || this.state === 'RevealingProducts')) {
      this.state = 'ProductInspecting';
    } else if (!itemId && this.state === 'ProductInspecting') {
      this.state = 'Opened';
    }
    this.emit();
  }

  public setInteriorFocus(focused: boolean): void {
    this.hasInteriorFocus = focused;
    if (!focused && !this.isHovered && !this.isLockedOpen && this.openProgress > 0) {
      this.beginClosing();
    }
  }

  private beginOpening(immediateReveal: boolean): void {
    this.state = 'Opening';
    this.openProgress = 0.65;
    this.emit();

    this.clearRevealTimer();
    this.revealTimer = setTimeout(() => {
      this.openProgress = 1;
      this.state = 'RevealingProducts';
      this.emit();
      this.revealTimer = setTimeout(() => {
        if (this.state === 'RevealingProducts') {
          this.state = this.inspectedItemId ? 'ProductInspecting' : 'Opened';
          this.emit();
        }
      }, immediateReveal ? 260 : 420);
    }, immediateReveal ? 180 : 320);
  }

  private beginClosing(): void {
    this.clearRevealTimer();
    this.state = 'Closing';
    this.openProgress = 0;
    this.inspectedItemId = null;
    this.emit();
    this.clearCloseTimer();
    this.closeTimer = setTimeout(() => {
      this.state = 'Idle';
      this.emit();
    }, 520);
  }

  private clearDwellTimer(): void {
    if (this.dwellTimer) {
      clearTimeout(this.dwellTimer);
      this.dwellTimer = null;
    }
  }

  private clearRevealTimer(): void {
    if (this.revealTimer) {
      clearTimeout(this.revealTimer);
      this.revealTimer = null;
    }
  }

  private clearCloseTimer(): void {
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) fn(snap);
  }

  public destroy(): void {
    this.clearDwellTimer();
    this.clearRevealTimer();
    this.clearCloseTimer();
    this.listeners.clear();
  }
}
