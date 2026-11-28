export interface TiltPose {
  rotateXDeg: number;
  rotateYDeg: number;
  spotlightX: number; // 0..100%
  spotlightY: number; // 0..100%
  spotlightOpacity: number;
  scale: number;
}

/**
 * Smooth 2.5D/3D Product Tilt & Metallic Spotlight Controller (§15).
 * Max RotateX: ±4 deg | Max RotateY: ±6 deg | Perspective: 1100px.
 * Automatically flattens when box is open or on coarse/touch pointers.
 */
export class ProductTiltController {
  private currentX = 0;
  private currentY = 0;
  private targetX = 0;
  private targetY = 0;
  private spotX = 50;
  private spotY = 50;
  private isHovered = false;

  public setPointerLocal(normX: number, normY: number, isInside: boolean): void {
    this.isHovered = isInside;
    if (!isInside) {
      this.targetX = 0;
      this.targetY = 0;
      return;
    }
    this.targetY = Math.max(-4.2, Math.min(4.2, normX * 4.2));
    this.targetX = Math.max(-2.4, Math.min(2.4, -normY * 2.4));
    this.spotX = Math.max(0, Math.min(100, (normX * 0.5 + 0.5) * 100));
    this.spotY = Math.max(0, Math.min(100, (normY * 0.5 + 0.5) * 100));
  }

  public step(dtSec: number, dampened: boolean): TiltPose {
    const goalX = dampened ? 0 : this.targetX;
    const goalY = dampened ? 0 : this.targetY;
    const alpha = 1 - Math.exp(-Math.max(0.016, dtSec) * 8);
    this.currentX += (goalX - this.currentX) * alpha;
    this.currentY += (goalY - this.currentY) * alpha;

    return {
      rotateXDeg: this.currentX,
      rotateYDeg: this.currentY,
      spotlightX: this.spotX,
      spotlightY: this.spotY,
      spotlightOpacity: this.isHovered && !dampened ? 0.14 : 0,
      scale: this.isHovered && !dampened ? 1.012 : 1,
    };
  }
}
