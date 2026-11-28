/**
 * Bounded LRU cache for lazy-loaded 12-frame continuous unboxing strips (LX-V2-HANDOFF-06 Stage A).
 * Caps decoded RGBA bitmap residency across edition switches (max 2 strips ≈ <= 18.6 MB decoded instead of unbounded growth)
 * while keeping recently visited editions instant without redundant re-decodes.
 */
export interface StripCacheEntry {
  url: string;
  width: number;
  height: number;
  image?: HTMLImageElement;
}

export class BoundedStripCache {
  private readonly maxEntries: number;
  private readonly entries = new Map<string, StripCacheEntry>();

  constructor(maxEntries = 2) {
    this.maxEntries = Math.max(1, maxEntries);
  }

  public get size(): number {
    return this.entries.size;
  }

  public get capacity(): number {
    return this.maxEntries;
  }

  public has(url: string): boolean {
    return this.entries.has(url);
  }

  public get(url: string): StripCacheEntry | undefined {
    const found = this.entries.get(url);
    if (!found) return undefined;
    // Refresh recency (LRU)
    this.entries.delete(url);
    this.entries.set(url, found);
    return found;
  }

  public set(url: string, entry: StripCacheEntry): string[] {
    const evicted: string[] = [];
    if (this.entries.has(url)) {
      this.entries.delete(url);
    }
    this.entries.set(url, entry);

    while (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      const oldEntry = this.entries.get(oldestKey);
      this.entries.delete(oldestKey);
      // Release image reference cleanly so browser can reclaim decoded bitmap memory
      if (oldEntry?.image) {
        oldEntry.image.onload = null;
        oldEntry.image.onerror = null;
      }
      evicted.push(oldestKey);
    }
    return evicted;
  }

  public delete(url: string): boolean {
    const existing = this.entries.get(url);
    if (existing?.image) {
      existing.image.onload = null;
      existing.image.onerror = null;
    }
    return this.entries.delete(url);
  }

  public clear(): void {
    for (const entry of this.entries.values()) {
      if (entry.image) {
        entry.image.onload = null;
        entry.image.onerror = null;
      }
    }
    this.entries.clear();
  }

  public keys(): string[] {
    return Array.from(this.entries.keys());
  }
}

export const sharedUnboxStripCache = new BoundedStripCache(2);
