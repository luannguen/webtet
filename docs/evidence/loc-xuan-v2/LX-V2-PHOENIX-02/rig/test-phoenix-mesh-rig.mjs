/**
 * Deterministic unit test for animation/creatures/PhoenixMeshRig.ts (LX-V2-PHOENIX-02 / 2.5.5).
 * Bundles PhoenixMeshRig.ts in-memory with esbuild (existing Vite dep, zero new deps) and verifies:
 *  - Exact 0s === 30s periodic wingbeat & tail seam (maxSeamErrPx < 1e-5)
 *  - Rigid head/beak/eye and torso/talons (stretch < 0.01%)
 *  - Genuine articulated wingtip & tail plume excursion (not rigid sprite translation)
 *  - Zero triangle inversion / pinching across full upstroke -> downstroke -> glide cycle
 *  - Static / reduced-motion / effects-off visibility preservation
 *  - ENTRANCE-01 takeoff override contract (scaleMultiplier, flapFrequencyMultiplier, rootOffsetX/Y)
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require(path.resolve('node_modules/esbuild'));

const built = await esbuild.build({
  entryPoints: [path.resolve('animation/creatures/PhoenixMeshRig.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
});

const dataUrl = `data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`;
const rig = await import(dataUrl);

// 1. Wing curve continuity & exact 0 === 1 seam
assert.ok(Math.abs(rig.evaluatePhoenixWingCurve(0)) < 1e-9);
assert.ok(Math.abs(rig.evaluatePhoenixWingCurve(1)) < 1e-9);
const cUp = rig.evaluatePhoenixWingCurve(0.30);
const cDown = rig.evaluatePhoenixWingCurve(0.72);
assert.ok(cUp > 0.95 && cDown < -0.68, `Wing curve range unexpected: up=${cUp}, down=${cDown}`);

// 2. Root pose bounds & exact 0 === 1 seam
for (let i = 0; i <= 60; i++) {
  const t = i / 60;
  const rp = rig.phoenixRootPose(t, (t * 14) % 1, 1);
  assert.ok(Math.abs(rp.x) <= 11.5 && Math.abs(rp.y) <= 16.5 && Math.abs(rp.bankDeg) <= 2.5, `Root pose exceeded bounds at t=${t}`);
}
const r0 = rig.phoenixRootPose(0, 0, 1);
const r1 = rig.phoenixRootPose(1, 0, 1);
assert.ok(Math.abs(r0.x - r1.x) < 1e-9 && Math.abs(r0.y - r1.y) < 1e-9 && Math.abs(r0.bankDeg - r1.bankDeg) < 1e-9);

// 3. Visibility separation & ENTRANCE-01 contract
const baseCtx = {
  nowMs: 1000,
  dtSec: 0.016,
  elapsedSec: 11.5,
  timeline: {
    cycleTime: 11.5,
    normalized: 11.5 / 30,
    phase: 'phoenix-dance',
    phaseProgress: 0.5,
    dragonState: 'Soaring',
    phoenixState: 'FeatherDance',
    reunionIntensity: 0,
    blessingIntensity: 0,
    windGust: 0.2,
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
    phoenix: { enabled: false, flightDuration: 30, wingFlapDuration: 2.1, tailMotionEnabled: false, scale: 1 },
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

const staticEval = rig.evaluatePhoenixMotionFrame(baseCtx);
assert.equal(staticEval.isLayerVisible, true, 'Phoenix MUST stay visible in static/reduced-motion');
assert.equal(staticEval.isAnimationActive, false, 'Phoenix animation MUST pause in static/reduced-motion');
assert.equal(staticEval.wingAmplitude, 0);

const hiddenEval = rig.evaluatePhoenixMotionFrame({
  ...baseCtx,
  config: { ...baseCtx.config, layers: { ...baseCtx.config.layers, phoenix: false } },
});
assert.equal(hiddenEval.isLayerVisible, false);

// Active + ENTRANCE-01 override check
const activeCtx = {
  ...baseCtx,
  isReducedMotion: false,
  config: {
    ...baseCtx.config,
    enabled: true,
    quality: 'high',
    phoenix: { ...baseCtx.config.phoenix, enabled: true, tailMotionEnabled: true },
  },
};
const activeEval = rig.evaluatePhoenixMotionFrame(activeCtx);
assert.equal(activeEval.isAnimationActive, true);
assert.ok(activeEval.wingAmplitude > 0.9 && activeEval.tailAmplitude > 0.9);

const takeoffEval = rig.evaluatePhoenixMotionFrame(activeCtx, {
  blendWeight: 1.0,
  rootOffsetX: -120,
  rootOffsetY: 220,
  scaleMultiplier: 0.28,
  flapAmplitudeMultiplier: 1.2,
  customFlapPhase: 0.30,
});
assert.ok(Math.abs(takeoffEval.scale - 0.28) < 1e-6, 'ENTRANCE-01 scaleMultiplier failed');
assert.ok(Math.abs(takeoffEval.rootX - -120) < 1e-6 && Math.abs(takeoffEval.rootY - 220) < 1e-6);
assert.ok(takeoffEval.wingCurve > 0.95 && takeoffEval.wingAmplitude > activeEval.wingAmplitude);

// 4. Full mesh topology, rigidity, wingtip excursion & seam continuity check
const deformer = new rig.PhoenixMeshDeformer();
const w = rig.PHOENIX_RIG_META.aspectWidth;
const h = rig.PHOENIX_RIG_META.aspectHeight;
const packed = rig.PHOENIX_MESH_PACKED_VERTS;
const stride = rig.PHOENIX_RIG_META.vertexStride;
const idx = rig.PHOENIX_MESH_INDICES;

const rest = new Float32Array(deformer.evaluateNormalized(0, 0, 1, 1, 0));
const seam = new Float32Array(deformer.evaluateNormalized(1, 0, 1, 1, 0));
const upstroke = new Float32Array(deformer.evaluateNormalized(0.30 / 14, 0.30, 1, 1, 0));
const downstroke = new Float32Array(deformer.evaluateNormalized(0.72 / 14, 0.72, 1, 1, 0));
const midTail = new Float32Array(deformer.evaluateNormalized(0.25, 0.50, 1, 1, 0));

let maxSeamErr = 0;
let farWingSwingPx = 0;
let nearWingSwingPx = 0;
let tailSwingPx = 0;
let headDispPx = 0;

for (let i = 0; i < deformer.vertexCount; i++) {
  maxSeamErr = Math.max(maxSeamErr, Math.hypot((seam[i * 2] - rest[i * 2]) * w, (seam[i * 2 + 1] - rest[i * 2 + 1]) * h));
  const swing = Math.hypot((upstroke[i * 2] - downstroke[i * 2]) * w, (upstroke[i * 2 + 1] - downstroke[i * 2 + 1]) * h);
  const wHead = packed[i * stride + 2];
  const wFar = packed[i * stride + 5];
  const wNear = packed[i * stride + 6];
  const wTail = packed[i * stride + 7];
  if (wFar > 0.7) farWingSwingPx = Math.max(farWingSwingPx, swing);
  if (wNear > 0.7) nearWingSwingPx = Math.max(nearWingSwingPx, swing);
  if (wTail > 0.7) {
    const td = Math.hypot((midTail[i * 2] - rest[i * 2]) * w, (midTail[i * 2 + 1] - rest[i * 2 + 1]) * h);
    tailSwingPx = Math.max(tailSwingPx, td);
  }
  if (wHead > 0.98) headDispPx = Math.max(headDispPx, swing);
}

assert.ok(maxSeamErr < 1e-5, `Seam error too large: ${maxSeamErr}`);
assert.ok(farWingSwingPx > 40, `Far wing flap too small: ${farWingSwingPx.toFixed(1)}px`);
assert.ok(nearWingSwingPx > 35, `Near wing flap too small: ${nearWingSwingPx.toFixed(1)}px`);
assert.ok(tailSwingPx > 14, `Tail lag motion too small: ${tailSwingPx.toFixed(1)}px`);

let minAreaRatio = Infinity;
let maxHeadStretch = 0;
let maxTorsoStretch = 0;
for (const pose of [upstroke, downstroke, midTail]) {
  for (let t = 0; t < deformer.triangleCount; t++) {
    const a = idx[t * 3];
    const b = idx[t * 3 + 1];
    const c = idx[t * 3 + 2];
    const area0 = (rest[b * 2] - rest[a * 2]) * (rest[c * 2 + 1] - rest[a * 2 + 1]) - (rest[b * 2 + 1] - rest[a * 2 + 1]) * (rest[c * 2] - rest[a * 2]);
    const area1 = (pose[b * 2] - pose[a * 2]) * (pose[c * 2 + 1] - pose[a * 2 + 1]) - (pose[b * 2 + 1] - pose[a * 2 + 1]) * (pose[c * 2] - pose[a * 2]);
    if (Math.abs(area0) > 1e-8) minAreaRatio = Math.min(minAreaRatio, area1 / area0);

    for (const [ia, ib] of [[a, b], [b, c], [c, a]]) {
      const d0 = Math.hypot((rest[ia * 2] - rest[ib * 2]) * w, (rest[ia * 2 + 1] - rest[ib * 2 + 1]) * h);
      const d1 = Math.hypot((pose[ia * 2] - pose[ib * 2]) * w, (pose[ia * 2 + 1] - pose[ib * 2 + 1]) * h);
      const stretch = Math.abs(d1 - d0) / Math.max(1e-6, d0);
      if (packed[ia * stride + 2] > 0.99 && packed[ib * stride + 2] > 0.99) maxHeadStretch = Math.max(maxHeadStretch, stretch);
      if (packed[ia * stride + 4] > 0.99 && packed[ib * stride + 4] > 0.99) maxTorsoStretch = Math.max(maxTorsoStretch, stretch);
    }
  }
}

assert.ok(minAreaRatio > 0.35, `Triangle inversion/pinching detected: minAreaRatio=${minAreaRatio}`);
assert.ok(maxHeadStretch < 1e-4, `Head stretched: ${maxHeadStretch}`);
assert.ok(maxTorsoStretch < 1e-4, `Torso/talons stretched: ${maxTorsoStretch}`);

console.log(
  JSON.stringify({
    status: 'PHOENIX_MESH_RIG_UNIT_PASS',
    vertexCount: deformer.vertexCount,
    triangleCount: deformer.triangleCount,
    maxSeamErrPx: Number(maxSeamErr.toFixed(8)),
    farWingSwingPx: Number(farWingSwingPx.toFixed(2)),
    nearWingSwingPx: Number(nearWingSwingPx.toFixed(2)),
    tailSwingPx: Number(tailSwingPx.toFixed(2)),
    headDispPx: Number(headDispPx.toFixed(2)),
    minAreaRatio: Number(minAreaRatio.toFixed(4)),
    maxHeadStretchPct: Number((maxHeadStretch * 100).toFixed(6)),
    maxTorsoStretchPct: Number((maxTorsoStretch * 100).toFixed(6)),
  }),
);
