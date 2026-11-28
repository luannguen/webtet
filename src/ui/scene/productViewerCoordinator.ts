export type ProductViewerSlot = 'hero' | 'chapter-04' | null;

type ViewerSlotListener = (activeSlot: ProductViewerSlot) => void;

/**
 * Lightweight single-owner guard ensuring AT MOST ONE `GiftBox3DCanvas` WebGL product
 * viewer is mounted across the entire page at any moment (preventing duplicate WebGL
 * contexts & redundant GPU memory between Hero and Chapter 04).
 */
class ProductViewerCoordinator {
  private activeSlot: ProductViewerSlot = null;
  private readonly listeners = new Set<ViewerSlotListener>();

  public getActiveSlot(): ProductViewerSlot {
    return this.activeSlot;
  }

  public claim(slot: Exclude<ProductViewerSlot, null>): void {
    if (this.activeSlot === slot) return;
    this.activeSlot = slot;
    this.emit();
  }

  public release(slot: Exclude<ProductViewerSlot, null>): void {
    if (this.activeSlot !== slot) return;
    this.activeSlot = null;
    this.emit();
  }

  public subscribe(fn: ViewerSlotListener): () => void {
    this.listeners.add(fn);
    fn(this.activeSlot);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(): void {
    for (const fn of this.listeners) fn(this.activeSlot);
  }
}

export const productViewerCoordinator = new ProductViewerCoordinator();
