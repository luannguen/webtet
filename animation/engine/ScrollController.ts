import type { ScrollSceneProgress } from './types';

export interface RegisteredScrollScene {
  id: string;
  element: HTMLElement;
  progress: ScrollSceneProgress;
  isInView: boolean;
  onUpdate?: (progress: ScrollSceneProgress, direction: 1 | -1, isInView: boolean) => void;
}

/**
 * Native-scroll-friendly progress tracker (0..1 per registered scene).
 * Zero scroll hijacking; updates passively via Scroll + Resize events.
 */
export class ScrollController {
  private readonly scenes = new Map<string, RegisteredScrollScene>();
  private lastScrollY = 0;
  private direction: 1 | -1 = 1;
  private rafScheduled = false;
  private boundHandleScroll: () => void;
  private boundHandleResize: () => void;
  private active = false;

  constructor() {
    this.boundHandleScroll = () => this.scheduleMeasure();
    this.boundHandleResize = () => this.refreshLayout();
  }

  public initialize(): void {
    if (this.active || typeof window === 'undefined') return;
    this.active = true;
    this.lastScrollY = window.scrollY;
    window.addEventListener('scroll', this.boundHandleScroll, { passive: true });
    window.addEventListener('resize', this.boundHandleResize, { passive: true });
    this.measureAll();
  }

  public registerScene(
    id: string,
    element: HTMLElement,
    onUpdate?: (progress: ScrollSceneProgress, direction: 1 | -1, isInView: boolean) => void,
  ): void {
    this.scenes.set(id, {
      id,
      element,
      progress: 0,
      isInView: false,
      onUpdate,
    });
    this.measureSingle(this.scenes.get(id)!);
  }

  public unregisterScene(id: string): void {
    this.scenes.delete(id);
  }

  public getProgress(id: string): ScrollSceneProgress {
    return this.scenes.get(id)?.progress ?? 0;
  }

  public getDirection(): 1 | -1 {
    return this.direction;
  }

  public refreshLayout(): void {
    this.scheduleMeasure();
  }

  private scheduleMeasure(): void {
    if (this.rafScheduled || typeof window === 'undefined') return;
    this.rafScheduled = true;
    window.requestAnimationFrame(() => {
      this.rafScheduled = false;
      this.measureAll();
    });
  }

  private measureAll(): void {
    if (typeof window === 'undefined') return;
    const y = window.scrollY;
    if (y !== this.lastScrollY) {
      this.direction = y > this.lastScrollY ? 1 : -1;
      this.lastScrollY = y;
    }
    for (const scene of this.scenes.values()) {
      this.measureSingle(scene);
    }
  }

  private measureSingle(scene: RegisteredScrollScene): void {
    if (typeof window === 'undefined') return;
    const rect = scene.element.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    const totalTravel = vh + rect.height;
    const rawProgress = totalTravel > 0 ? (vh - rect.top) / totalTravel : 0;
    const clamped = Math.min(1, Math.max(0, rawProgress));
    const isInView = rect.bottom > -80 && rect.top < vh + 80;
    scene.progress = clamped;
    scene.isInView = isInView;
    scene.onUpdate?.(clamped, this.direction, isInView);
  }

  public destroy(): void {
    if (!this.active || typeof window === 'undefined') return;
    this.active = false;
    window.removeEventListener('scroll', this.boundHandleScroll);
    window.removeEventListener('resize', this.boundHandleResize);
    this.scenes.clear();
  }
}
