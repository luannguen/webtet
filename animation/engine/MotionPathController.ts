import type { Vec2 } from './types';

export interface PathSample {
  x: number;
  y: number;
  tx: number; // unit tangent x
  ty: number; // unit tangent y
  angleRad: number;
}

/**
 * Uniform arc-length parameterized closed/open Catmull-Rom spline evaluator.
 * Guarantees continuous smooth flight paths with zero teleportation and accurate tangent headings.
 */
export class MotionPathController {
  private readonly samples: PathSample[] = [];
  private readonly closed: boolean;

  constructor(points: readonly Vec2[], closed = true, resolutionPerSegment = 24) {
    this.closed = closed;
    if (points.length < 2) {
      this.samples.push({ x: 0, y: 0, tx: 1, ty: 0, angleRad: 0 });
      return;
    }

    const raw: Vec2[] = [];
    const segCount = closed ? points.length : points.length - 1;
    for (let i = 0; i < segCount; i++) {
      const p0 = points[this.wrapIndex(i - 1, points.length)];
      const p1 = points[this.wrapIndex(i, points.length)];
      const p2 = points[this.wrapIndex(i + 1, points.length)];
      const p3 = points[this.wrapIndex(i + 2, points.length)];
      for (let s = 0; s < resolutionPerSegment; s++) {
        const t = s / resolutionPerSegment;
        raw.push(this.catmullRom(p0, p1, p2, p3, t));
      }
    }
    if (!closed) {
      raw.push(points[points.length - 1]);
    }

    // Arc-length table for uniform velocity sampling
    const cumLen: number[] = [0];
    let total = 0;
    for (let i = 1; i < raw.length; i++) {
      total += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
      cumLen.push(total);
    }
    if (closed) {
      total += Math.hypot(raw[0].x - raw[raw.length - 1].x, raw[0].y - raw[raw.length - 1].y);
    }

    const totalSamples = Math.max(64, segCount * resolutionPerSegment);
    for (let i = 0; i < totalSamples; i++) {
      const targetDist = (i / (closed ? totalSamples : totalSamples - 1)) * total;
      const pt = this.sampleByDistance(raw, cumLen, targetDist, total);
      const ahead = this.sampleByDistance(
        raw,
        cumLen,
        closed ? (targetDist + total * 0.004) % total : Math.min(total, targetDist + total * 0.004),
        total,
      );
      const dx = ahead.x - pt.x;
      const dy = ahead.y - pt.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len;
      const ty = dy / len;
      this.samples.push({
        x: pt.x,
        y: pt.y,
        tx,
        ty,
        angleRad: Math.atan2(ty, tx),
      });
    }
  }

  private wrapIndex(idx: number, len: number): number {
    if (this.closed) return ((idx % len) + len) % len;
    return Math.min(len - 1, Math.max(0, idx));
  }

  private catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
    const t2 = t * t;
    const t3 = t2 * t;
    return {
      x:
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      y:
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
    };
  }

  private sampleByDistance(raw: readonly Vec2[], cumLen: readonly number[], dist: number, total: number): Vec2 {
    if (dist <= 0) return raw[0];
    if (dist >= total) return this.closed ? raw[0] : raw[raw.length - 1];
    let lo = 0;
    let hi = cumLen.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cumLen[mid] <= dist) lo = mid;
      else hi = mid - 1;
    }
    const nextIdx = (lo + 1) % raw.length;
    const d0 = cumLen[lo];
    const d1 = nextIdx === 0 ? total : cumLen[nextIdx];
    const alpha = d1 > d0 ? (dist - d0) / (d1 - d0) : 0;
    return {
      x: raw[lo].x + (raw[nextIdx].x - raw[lo].x) * alpha,
      y: raw[lo].y + (raw[nextIdx].y - raw[lo].y) * alpha,
    };
  }

  public sampleAt(u: number): PathSample {
    const n = this.samples.length;
    const wrapped = this.closed ? ((u % 1) + 1) % 1 : Math.min(1, Math.max(0, u));
    const exact = wrapped * (this.closed ? n : n - 1);
    const i0 = Math.floor(exact) % n;
    const i1 = this.closed ? (i0 + 1) % n : Math.min(n - 1, i0 + 1);
    const frac = exact - Math.floor(exact);
    const a = this.samples[i0];
    const b = this.samples[i1];
    const tx = a.tx + (b.tx - a.tx) * frac;
    const ty = a.ty + (b.ty - a.ty) * frac;
    return {
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      tx,
      ty,
      angleRad: Math.atan2(ty, tx),
    };
  }
}
