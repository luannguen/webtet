import * as THREE from 'three';
import { worldAtUV, shorelineMask } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/river-occlusion-reference.mjs';
import { contactShadow, moteAt } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/effects-resource-265/effect-motion.mjs';
import { activeWingWakes, type WingWakeEvent } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/wing-wake.mjs';
import { sceneFxAt, type SceneFxEvent } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/scene-fx.mjs';
import { splitMistAt } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/cinematic-vfx-266/vfx-math.mjs';
import type { CombinedDragonState } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/combined-creatures.mjs';
import mistURL from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/effects-resource-265/valley-mist-1024x192.png?url';
import moteURL from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/effects-resource-265/golden-mote-128.png?url';
import wakeURL from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/effects-resource-265/wing-wake-512x128.png?url';
import shadowURL from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/effects-resource-265/contact-shadow-256.png?url';

export interface CinematicFxStats {
  wisps: number;
  bank: number;
  roof: number;
  wingWakes: number;
  maskBuilds: number;
}

export interface CinematicFxDrawArgs {
  t: number;
  camera: THREE.Camera;
  model: THREE.Object3D;
  rootNode: THREE.Object3D;
  contact: THREE.Vector3;
  phoenixScale: number;
  dragon: CombinedDragonState | null;
  wingWakeEvents: WingWakeEvent[];
  sceneFxEvents: SceneFxEvent[];
  mobile: boolean;
  reduced: boolean;
  effectsEnabled: boolean;
  dragonVisible: boolean;
  maskScale: number;
}

interface FxImageSet {
  mist: HTMLImageElement;
  mote: HTMLImageElement;
  wake: HTMLImageElement;
  shadow: HTMLImageElement;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`FX image load failed: ${url}`));
    img.src = url;
  });
}

/**
 * Synchronized 2D FX compositing pass for Hero Cinematic 266 (zero extra rAF loop).
 * Renders river-masked reactive bank/roof mist, perch contact shadow, takeoff motes, and wing-tip wakes.
 */
export class Cinematic266FxOverlay {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly groundFxCanvas = document.createElement('canvas');
  private readonly riverMaskCanvas = document.createElement('canvas');
  private readonly tmpV = new THREE.Vector3();
  private readonly rightVec = new THREE.Vector3();
  private readonly worldVecA = new THREE.Vector3();
  private readonly worldVecB = new THREE.Vector3();

  private width = 1;
  private height = 1;
  private images: FxImageSet | null = null;
  private maskWorldPairs: Array<[THREE.Vector3, THREE.Vector3]> | null = null;
  private cachedRiverKey = '';
  private maskBuilds = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  public async loadAssets(): Promise<void> {
    const [mist, mote, wake, shadow] = await Promise.all([
      loadImage(mistURL),
      loadImage(moteURL),
      loadImage(wakeURL),
      loadImage(shadowURL),
    ]);
    if (this.disposed) return;
    this.images = { mist, mote, wake, shadow };
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (this.width === w && this.height === h) return;
    this.width = w;
    this.height = h;
    // Soft mist/wake/mote overlay scales smoothly at capped backing resolution to hold 60fps on 1080p+.
    const backingScale = w > 1100 ? 0.5 : w > 640 ? 0.75 : 1;
    const bw = Math.max(1, Math.round(w * backingScale));
    const bh = Math.max(1, Math.round(h * backingScale));
    this.canvas.width = bw;
    this.canvas.height = bh;
    if (this.ctx) {
      this.ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
    }
    this.cachedRiverKey = '';
  }

  private project(p: THREE.Vector3, camera: THREE.Camera): [number, number, number] {
    this.tmpV.copy(p).project(camera);
    return [(this.tmpV.x + 1) * this.width * 0.5, (1 - this.tmpV.y) * this.height * 0.5, this.tmpV.z];
  }

  private drawImageCentered(
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number,
    alpha: number,
    rotation = 0,
  ): void {
    if (!this.ctx || alpha <= 0.002) return;
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    this.ctx.translate(x, y);
    if (rotation !== 0) this.ctx.rotate(rotation);
    this.ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
    this.ctx.restore();
  }

  private ensureRiverMask(camera: THREE.Camera, maskScale: number): void {
    const effectiveScale = Math.min(0.28, Math.max(0.18, maskScale * 0.5));
    const mw = Math.max(1, Math.round(this.width * effectiveScale));
    const mh = Math.max(1, Math.round(this.height * effectiveScale));
    // Quantize camera position/rotation so gentle intro camera drift doesn't rebuild Canvas2D blur every frame.
    const pos = camera.position;
    const qx = Math.round(pos.x * 12);
    const qy = Math.round(pos.y * 12);
    const qz = Math.round(pos.z * 12);
    const rx = Math.round(camera.rotation.x * 30);
    const ry = Math.round(camera.rotation.y * 30);
    const key = `${this.width}x${this.height}:${mw}x${mh}:${qx},${qy},${qz}:${rx},${ry}`;
    if (key === this.cachedRiverKey) return;

    if (this.riverMaskCanvas.width !== mw || this.riverMaskCanvas.height !== mh) {
      this.riverMaskCanvas.width = mw;
      this.riverMaskCanvas.height = mh;
    }
    const g = this.riverMaskCanvas.getContext('2d');
    if (!g) return;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, mw, mh);
    g.setTransform(mw / this.width, 0, 0, mh / this.height, 0, 0);
    this.maskBuilds += 1;

    if (!this.maskWorldPairs) {
      const pairs: Array<[THREE.Vector3, THREE.Vector3]> = [];
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const v = 0.02 + 0.9 * (i / steps);
        let uL = 0.08;
        let uR = 0.92;
        for (let u = 0.04; u <= 0.45; u += 0.02) {
          if (shorelineMask(u, v) >= 0.01) {
            uL = Math.max(0.04, u - 0.02);
            break;
          }
        }
        for (let u = 0.96; u >= 0.55; u -= 0.02) {
          if (shorelineMask(u, v) >= 0.01) {
            uR = Math.min(0.96, u + 0.02);
            break;
          }
        }
        const pL = worldAtUV(uL, v);
        const pR = worldAtUV(uR, v);
        pairs.push([new THREE.Vector3(...pL), new THREE.Vector3(...pR)]);
      }
      this.maskWorldPairs = pairs;
    }

    const leftPts: Array<[number, number, number]> = [];
    const rightPts: Array<[number, number, number]> = [];
    for (const [pL, pR] of this.maskWorldPairs) {
      leftPts.push(this.project(pL, camera));
      rightPts.push(this.project(pR, camera));
    }

    g.save();
    g.filter = `blur(${Math.max(1, Math.round(12 * effectiveScale))}px)`;
    g.fillStyle = 'rgba(0,0,0,1)';
    g.beginPath();
    leftPts.forEach((pt, idx) => (idx === 0 ? g.moveTo(pt[0], pt[1]) : g.lineTo(pt[0], pt[1])));
    for (let i = rightPts.length - 1; i >= 0; i--) {
      g.lineTo(rightPts[i][0], rightPts[i][1]);
    }
    g.closePath();
    g.fill();

    const nearL = leftPts[0];
    const nearR = rightPts[0];
    g.beginPath();
    g.moveTo(nearL[0], nearL[1]);
    g.lineTo(nearR[0], nearR[1]);
    g.lineTo(nearR[0] + this.width * 0.04, this.height + 20);
    g.lineTo(nearL[0] - this.width * 0.04, this.height + 20);
    g.closePath();
    g.fill();
    g.restore();

    this.cachedRiverKey = key;
  }

  public render(args: CinematicFxDrawArgs): CinematicFxStats {
    const stats: CinematicFxStats = { wisps: 0, bank: 0, roof: 0, wingWakes: 0, maskBuilds: this.maskBuilds };
    if (!this.ctx || !this.images || this.disposed) return stats;

    this.ctx.clearRect(0, 0, this.width, this.height);
    if (!args.effectsEnabled) return stats;

    const { t, camera, model, rootNode, contact, phoenixScale, dragon, mobile, reduced } = args;

    // 1. River-masked reactive bank & roof mist wisps
    const fxState = sceneFxAt(args.sceneFxEvents, t, {
      mobile,
      reducedMotion: reduced,
      dragonVisible: args.dragonVisible,
    });
    const splitWisps = args.dragonVisible ? splitMistAt(dragon, t, { mobile, reduced }) : [];
    const wisps = [...fxState.wisps, ...splitWisps];

    if (wisps.length > 0) {
      // Soft mist wisps composite at half resolution (4x fewer pixels per frame, smooth bilinear upscale).
      const fxScale = 0.5;
      const gw = Math.max(1, Math.round(this.width * fxScale));
      const gh = Math.max(1, Math.round(this.height * fxScale));
      if (this.groundFxCanvas.width !== gw || this.groundFxCanvas.height !== gh) {
        this.groundFxCanvas.width = gw;
        this.groundFxCanvas.height = gh;
      }
      const g = this.groundFxCanvas.getContext('2d');
      if (g) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, gw, gh);
        g.setTransform(gw / this.width, 0, 0, gh / this.height, 0, 0);
        this.rightVec.set(1, 0, 0).applyQuaternion(camera.quaternion);
        for (const w of wisps) {
          this.worldVecA.set(w.p[0], w.p[1], w.p[2]);
          const a = this.project(this.worldVecA, camera);
          this.worldVecB.copy(this.worldVecA).addScaledVector(this.rightVec, w.width);
          const b = this.project(this.worldVecB, camera);
          this.worldVecB.set(w.p[0] + w.dir[0], w.p[1] + w.dir[1], w.p[2] + w.dir[2]);
          const end = this.project(this.worldVecB, camera);

          if (a[2] <= -1 || a[2] >= 1 || b[2] <= -1 || b[2] >= 1 || end[2] <= -1 || end[2] >= 1) continue;
          const size = Math.abs(b[0] - a[0]);
          if (size < 1 || a[0] + size < 0 || a[0] - size > this.width || a[1] + size < 0 || a[1] - size > this.height) {
            continue;
          }
          const angle = Math.atan2(end[1] - a[1], end[0] - a[0]);
          const tilt = Math.atan(Math.tan(angle)) * 0.45;
          g.save();
          g.translate(a[0], a[1]);
          g.rotate(tilt);
          g.globalAlpha = w.opacity;
          const img = w.kind === 'bank' ? this.images.mist : this.images.wake;
          const drawH = size * (w.kind === 'bank' ? 0.23 : 0.2);
          g.drawImage(img, -size * 0.5, -drawH * 0.5, size, drawH);
          g.restore();
          stats.wisps += 1;
          stats[w.kind] += 1;
        }
        this.ensureRiverMask(camera, args.maskScale);
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'destination-out';
        g.globalAlpha = 1;
        g.drawImage(this.riverMaskCanvas, 0, 0, gw, gh);
        g.restore();
        this.ctx.drawImage(this.groundFxCanvas, 0, 0, this.width, this.height);
      }
    }

    // 2. Phoenix perch contact shadow & restrained takeoff dawn motes
    const [cx, cy, cz] = this.project(contact, camera);
    if (cz > -1 && cz < 1) {
      const height = Math.max(0, (rootNode.position.y + 0.035) * phoenixScale);
      const s = contactShadow(height);
      const scaleFactor = Math.max(0.55, Math.min(1.15, this.width / 1280));
      this.drawImageCentered(
        this.images.shadow,
        cx,
        cy + 2 * scaleFactor,
        26 * s.scale * scaleFactor,
        7 * s.scale * scaleFactor,
        s.opacity,
      );

      if (!reduced) {
        const age = t - 1.45;
        const cap = mobile ? 8 : 24;
        for (let i = 0; i < cap; i++) {
          const m = moteAt(i, age, { mobile });
          if (m.visible) {
            this.drawImageCentered(
              this.images.mote,
              cx + m.x * 90 * scaleFactor,
              cy - m.y * 90 * scaleFactor,
              5 * scaleFactor,
              5 * scaleFactor,
              m.opacity,
            );
          }
        }
      }
    }

    // 3. Stroke-driven wing wakes projected from actual GLB WingTip joints
    for (const wake of activeWingWakes(args.wingWakeEvents, t, { mobile, reducedMotion: reduced })) {
      this.worldVecA.set(wake.p[0], wake.p[1], wake.p[2]).applyMatrix4(model.matrixWorld);
      this.worldVecB.set(wake.end[0], wake.end[1], wake.end[2]).applyMatrix4(model.matrixWorld);
      const a = this.project(this.worldVecA, camera);
      const b = this.project(this.worldVecB, camera);
      if (a[2] <= -1 || a[2] >= 1 || b[2] <= -1 || b[2] >= 1) continue;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const size = Math.hypot(dx, dy);
      if (size < 0.5) continue;
      const w = Math.min(this.width * 0.12, (size * wake.width) / 0.26);
      this.drawImageCentered(this.images.wake, a[0], a[1], w, w * 0.25, wake.opacity, Math.atan2(dy, dx));
      stats.wingWakes += 1;
    }

    stats.maskBuilds = this.maskBuilds;
    return stats;
  }

  public dispose(): void {
    this.disposed = true;
    this.images = null;
    this.maskWorldPairs = null;
    this.groundFxCanvas.width = 0;
    this.groundFxCanvas.height = 0;
    this.riverMaskCanvas.width = 0;
    this.riverMaskCanvas.height = 0;
  }
}
