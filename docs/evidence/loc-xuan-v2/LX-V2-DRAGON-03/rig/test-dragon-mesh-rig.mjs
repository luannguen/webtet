/**
 * Deterministic unit test for animation/creatures/DragonMeshRig.ts (LX-V2-DRAGON-03 / 2.5.0).
 * Bundles DragonMeshRig.ts in-memory with project's existing esbuild (installed via Vite, zero new deps)
 * and verifies mathematical parity with tools/dragon-motion-reference.mjs, anatomical rigidity,
 * seamless 0..1 loop continuity, and static/reduced-motion visibility separation.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require(path.resolve('node_modules/esbuild'));
const refMod = await import(pathToFileURL(path.resolve('docs/prompts/loc-xuan-v2/tools/dragon-motion-reference.mjs')).href);

const built = await esbuild.build({
  entryPoints: [path.resolve('animation/creatures/DragonMeshRig.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
});

const dataUrl = `data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`;
const rig = await import(dataUrl);

// 1. Exact numerical parity with reference kernel tools/dragon-motion-reference.mjs
for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) {
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const a = rig.dragonWarpOffset(u, 1, t, 1);
    const b = refMod.dragonWarpOffset(u, 1, t, 1);
    assert.ok(Math.abs(a.dx - b.dx) < 1e-12 && Math.abs(a.dy - b.dy) < 1e-12, `Warp mismatch at u=${u} t=${t}`);
    assert.ok(Math.abs(a.dx) <= 0.008001 && Math.abs(a.dy) <= 0.052001, 'Warp exceeded spec bounds');
  }
  const seam0 = rig.dragonWarpOffset(u, 1, 0, 1);
  const seam1 = rig.dragonWarpOffset(u, 1, 1, 1);
  assert.deepEqual(seam0, seam1);
}
for (let i = 0; i <= 60; i++) {
  const t = i / 60;
  const rA = rig.dragonRootPose(t, 1);
  const rB = refMod.dragonRootPose(t, 1);
  assert.ok(Math.abs(rA.x - rB.x) < 1e-12 && Math.abs(rA.y - rB.y) < 1e-12 && Math.abs(rA.rotationDeg - rB.rotationDeg) < 1e-12);
  assert.ok(Math.abs(rA.x) <= 12.001 && Math.abs(rA.y) <= 18.001 && Math.abs(rA.rotationDeg) <= 1.201);
}
assert.deepEqual(rig.dragonRootPose(0, 1), rig.dragonRootPose(1, 1));

// 2. Visibility vs animation enable separation (BUG FIX PROOF: static/reduced-motion must NOT hide dragon!)
const baseCtx = {
  nowMs: 1000,
  dtSec: 0.016,
  elapsedSec: 6,
  timeline: {
    cycleTime: 6,
    normalized: 0.2,
    phase: 'dragon-rising',
    phaseProgress: 0.6,
    dragonState: 'Rising',
    phoenixState: 'WingOpening',
    reunionIntensity: 0,
    blessingIntensity: 0,
    windGust: 0,
  },
  pointer: { normalizedX: 0, normalizedY: 0, viewportX: 50, viewportY: 50, velocityX: 0, velocityY: 0, isInsideHero: false, isActive: false },
  viewport: { width: 1440, height: 900, isMobile: false, isTablet: false, hasFinePointer: true, devicePixelRatio: 1 },
  heroExitProgress: 0,
  config: {
    schemaVersion: '2.3.0',
    enabled: false,
    quality: 'static',
    masterCycleSeconds: 30,
    dragon: { enabled: false, flightDuration: 30, bodyWaveAmplitude: 0, segmentCount: 12, interactive: false, scale: 1 },
    phoenix: { enabled: false, flightDuration: 30, wingFlapDuration: 2.4, tailMotionEnabled: false, scale: 1 },
    birds: { enabled: false, maxSwallows: 0, maxLacBirds: 0 },
    petals: { enabled: false, maxParticles: 0, interactiveWind: false, sparkleEnabled: false },
    drum: { enabled: false, rotationDuration: 150, lightSweepEnabled: false },
    unboxing: { enabled: true, hoverEnabled: false, clickEnabled: true, scrollEnabled: false, hoverDwellMs: 320 },
    parallax: { mouseEnabled: false, scrollEnabled: false, intensity: 0, dampingK: 6 },
    lighting: { enabled: true, lanternSpillIntensity: 0.72, lanternSpillRadiusPx: 240, skyRaysIntensity: 0.45, bloomIntensity: 0.25, fogOpacity: 0.4, windMultiplier: 0 },
    layers: { landscape: true, clouds: true, drum: true, dragon: true, phoenix: true, swallows: true, lanterns: true, blossoms: true, vfx: true },
  },
  isReducedMotion: true,
};
const staticEval = rig.evaluateDragonMotionFrame(baseCtx);
assert.equal(staticEval.isLayerVisible, true, 'Dragon MUST stay visible in static/reduced-motion mode');
assert.equal(staticEval.isAnimationActive, false, 'Animation MUST be inactive in static/reduced-motion');
assert.equal(staticEval.warpAmplitude, 0);
assert.equal(staticEval.rootX, 0);
assert.equal(staticEval.rootY, 0);

const hiddenLayerEval = rig.evaluateDragonMotionFrame({
  ...baseCtx,
  config: { ...baseCtx.config, layers: { ...baseCtx.config.layers, dragon: false } },
});
assert.equal(hiddenLayerEval.isLayerVisible, false, 'Dragon MUST hide ONLY when layers.dragon=false');

// 3. Deformer rigidity, non-folding topology, seam perfection & real root-compensated curvature delta
const deformer = new rig.DragonMeshDeformer();
const w = rig.DRAGON_RIG_META.aspectWidth;
const h = rig.DRAGON_RIG_META.aspectHeight;
const rest = new Float32Array(deformer.evaluateNormalized(0, 1, 0, 0));
const seam = new Float32Array(deformer.evaluateNormalized(1, 1, 0, 0));
const peakUp = new Float32Array(deformer.evaluateNormalized(0.05, 1, 0, 0));
const peakDn = new Float32Array(deformer.evaluateNormalized(0.15, 1, 0, 0));

let maxSeamErr = 0;
let maxBodyDispPx = 0;
let tailDispPx = 0;
let headDispPx = 0;
const packed = rig.DRAGON_MESH_PACKED_VERTS;
const stride = rig.DRAGON_RIG_META.vertexStride;
for (let i = 0; i < deformer.vertexCount; i++) {
  const sx = (seam[i * 2] - rest[i * 2]) * w;
  const sy = (seam[i * 2 + 1] - rest[i * 2 + 1]) * h;
  maxSeamErr = Math.max(maxSeamErr, Math.hypot(sx, sy));

  const dx = (peakUp[i * 2] - rest[i * 2]) * w;
  const dy = (peakUp[i * 2 + 1] - rest[i * 2 + 1]) * h;
  const d = Math.hypot(dx, dy);
  maxBodyDispPx = Math.max(maxBodyDispPx, d);
  const u = packed[i * stride + 2];
  if (u > 0.85) tailDispPx = Math.max(tailDispPx, d);
  if (packed[i * stride + 5] > 0.99) headDispPx = Math.max(headDispPx, d);
}
assert.ok(maxSeamErr < 1e-5, `Seam error too large: ${maxSeamErr}`);
assert.ok(tailDispPx > headDispPx * 2.5, `Tail wave (${tailDispPx.toFixed(1)}px) must clearly exceed head (${headDispPx.toFixed(1)}px)`);
assert.ok(maxBodyDispPx > 14 && maxBodyDispPx < 36, `Body displacement out of sweet spot: ${maxBodyDispPx.toFixed(2)}px`);

// Verify zero triangle inversion & rigid headCore edge preservation
const idx = rig.DRAGON_MESH_INDICES;
let minAreaRatio = Infinity;
let maxHeadStretch = 0;
for (const pose of [peakUp, peakDn]) {
  for (let t = 0; t < deformer.triangleCount; t++) {
    const a = idx[t * 3];
    const b = idx[t * 3 + 1];
    const c = idx[t * 3 + 2];
    const area0 = (rest[b * 2] - rest[a * 2]) * (rest[c * 2 + 1] - rest[a * 2 + 1]) - (rest[b * 2 + 1] - rest[a * 2 + 1]) * (rest[c * 2] - rest[a * 2]);
    const area1 = (pose[b * 2] - pose[a * 2]) * (pose[c * 2 + 1] - pose[a * 2 + 1]) - (pose[b * 2 + 1] - pose[a * 2 + 1]) * (pose[c * 2] - pose[a * 2]);
    if (Math.abs(area0) > 1e-8) minAreaRatio = Math.min(minAreaRatio, area1 / area0);

    for (const [ia, ib] of [[a, b], [b, c], [c, a]]) {
      if (packed[ia * stride + 5] > 0.99 && packed[ib * stride + 5] > 0.99) {
        const d0 = Math.hypot((rest[ia * 2] - rest[ib * 2]) * w, (rest[ia * 2 + 1] - rest[ib * 2 + 1]) * h);
        const d1 = Math.hypot((pose[ia * 2] - pose[ib * 2]) * w, (pose[ia * 2 + 1] - pose[ib * 2 + 1]) * h);
        maxHeadStretch = Math.max(maxHeadStretch, Math.abs(d1 - d0) / Math.max(1e-6, d0));
      }
    }
  }
}
assert.ok(minAreaRatio > 0.5, `Triangle inversion/pinching detected: minAreaRatio=${minAreaRatio}`);
assert.ok(maxHeadStretch < 1e-4, `HeadCore stretched: ${maxHeadStretch}`);

console.log(
  JSON.stringify({
    status: 'DRAGON_MESH_RIG_UNIT_PASS',
    vertexCount: deformer.vertexCount,
    triangleCount: deformer.triangleCount,
    maxSeamErrPx: Number(maxSeamErr.toFixed(8)),
    headDispPx: Number(headDispPx.toFixed(2)),
    tailDispPx: Number(tailDispPx.toFixed(2)),
    maxBodyDispPx: Number(maxBodyDispPx.toFixed(2)),
    minAreaRatio: Number(minAreaRatio.toFixed(4)),
    maxHeadStretchPct: Number((maxHeadStretch * 100).toFixed(6)),
  }),
);
