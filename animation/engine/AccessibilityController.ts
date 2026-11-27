const STORAGE_KEY = 'loc-xuan-2027-motion-enabled';

export type MotionPreferenceListener = (state: {
  prefersReducedMotion: boolean;
  userMotionEnabled: boolean;
  effectiveMotionEnabled: boolean;
}) => void;

export class AccessibilityController {
  private mediaQuery: MediaQueryList | null = null;
  private prefersReduced = false;
  private userEnabled = true;
  private readonly listeners = new Set<MotionPreferenceListener>();
  private boundChange: ((e: MediaQueryListEvent) => void) | null = null;

  public initialize(): void {
    if (typeof window === 'undefined') return;
    this.mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.prefersReduced = this.mediaQuery.matches;

    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'false') this.userEnabled = false;
      else if (saved === 'true') this.userEnabled = true;
    } catch {
      // Ignore storage denial in restricted browser contexts
    }

    this.boundChange = (e: MediaQueryListEvent) => {
      this.prefersReduced = e.matches;
      this.emit();
    };
    this.mediaQuery.addEventListener('change', this.boundChange);
    this.applyDomAttribute();
  }

  public isReducedMotion(): boolean {
    return this.prefersReduced || !this.userEnabled;
  }

  public getUserMotionEnabled(): boolean {
    return this.userEnabled;
  }

  public setUserMotionEnabled(enabled: boolean): void {
    this.userEnabled = enabled;
    try {
      window.localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage error
    }
    this.applyDomAttribute();
    this.emit();
  }

  public toggleMotion(): boolean {
    this.setUserMotionEnabled(!this.userEnabled);
    return this.userEnabled;
  }

  public subscribe(listener: MotionPreferenceListener): () => void {
    this.listeners.add(listener);
    listener({
      prefersReducedMotion: this.prefersReduced,
      userMotionEnabled: this.userEnabled,
      effectiveMotionEnabled: !this.isReducedMotion(),
    });
    return () => {
      this.listeners.delete(listener);
    };
  }

  private applyDomAttribute(): void {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.motion = this.isReducedMotion() ? 'reduced' : 'full';
  }

  private emit(): void {
    const payload = {
      prefersReducedMotion: this.prefersReduced,
      userMotionEnabled: this.userEnabled,
      effectiveMotionEnabled: !this.isReducedMotion(),
    };
    for (const fn of this.listeners) fn(payload);
  }

  public destroy(): void {
    if (this.mediaQuery && this.boundChange) {
      this.mediaQuery.removeEventListener('change', this.boundChange);
    }
    this.listeners.clear();
  }
}
