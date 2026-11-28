import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');

function loadTsModule(relPath, mocks = {}) {
  const full = path.join(repoRoot, relPath);
  const src = fs.readFileSync(full, 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const mod = { exports: {} };
  const req = (id) => {
    if (id in mocks) return mocks[id];
    throw new Error(`Unexpected import in unit test: ${id}`);
  };
  const fn = new Function('exports', 'module', 'require', out.outputText);
  fn(mod.exports, mod, req);
  return mod.exports;
}

const anchorsMod = loadTsModule('animation/environment/HeroSceneAnchors.ts', {
  './BronzeDrumMotion': { BRONZE_PLINTH_ANCHOR: { stageNormalizedCenter: { x: 0.67, y: 0.72 } } },
});
const meshDataMod = loadTsModule('animation/creatures/GoatMeshData.ts');
const goatRigMod = loadTsModule('animation/creatures/GoatMeshRig.ts', {
  '../environment/HeroSceneAnchors': anchorsMod,
  './GoatMeshData': meshDataMod,
});

const {
  GoatMeshDeformer,
  computeGoatGazePitchDeg,
  evaluateGoatMotionFrame,
  GOAT_PITCH_LIMITS_DEG,
  GOAT_MESH_META,
  GOAT_MESH_PACKED_VERTS,
} = goatRigMod;

// 1. Canonical left-facing contract
assert.equal(GOAT_MESH_META.facing, 'screen-left', 'Goat mesh MUST be screen-left');
assert.equal(GOAT_MESH_META.aspectWidth, 441);
assert.equal(GOAT_MESH_META.aspectHeight, 470);
assert.equal(anchorsMod.GOAT_LEFT_CALIBRATION.facing, 'screen-left');

// 2. Verify gaze math for screen-left goat looking up toward Dragon (left-up) & Phoenix (high up)
const eyeX = 1140;
const eyeY = 610;
const neutralPitch = computeGoatGazePitchDeg(eyeX, eyeY, 200, 610);
const dragonPitch = computeGoatGazePitchDeg(eyeX, eyeY, 620, 175);
const phoenixPitch = computeGoatGazePitchDeg(eyeX, eyeY, 1170, 195);

assert.ok(neutralPitch >= GOAT_PITCH_LIMITS_DEG.min && neutralPitch <= 4, `Expected calm neutral pitch, got ${neutralPitch}`);
assert.ok(dragonPitch > 8 && dragonPitch <= GOAT_PITCH_LIMITS_DEG.max, `Expected upward Dragon gaze pitch, got ${dragonPitch}`);
assert.ok(phoenixPitch > dragonPitch && phoenixPitch <= GOAT_PITCH_LIMITS_DEG.max, `Expected higher Phoenix gaze pitch (${phoenixPitch}) > Dragon (${dragonPitch})`);

// Extreme targets remain strictly clamped
assert.equal(computeGoatGazePitchDeg(eyeX, eyeY, eyeX - 10, -5000), GOAT_PITCH_LIMITS_DEG.max);
assert.equal(computeGoatGazePitchDeg(eyeX, eyeY, eyeX - 10, 5000), GOAT_PITCH_LIMITS_DEG.min);

// 3. Verify 0.000px hoof lock, rigid head/horns (<0.001% stretch), upward snout rotation, and breathing life
const deformer = new GoatMeshDeformer();
const verts = GOAT_MESH_PACKED_VERTS;
const stride = GOAT_MESH_META.vertexStride;
const count = GOAT_MESH_META.vertexCount;

// Collect head-rigid indices (wHead === 1) & leg/hoof indices (ny >= 0.635)
const rigidHeadIdx = [];
const legHoofIdx = [];
const breathIdx = [];
let snoutIdx = -1;
let minSnoutX = 999;

for (let i = 0; i < count; i++) {
  const b = i * stride;
  const nx = verts[b];
  const ny = verts[b + 1];
  const wHead = verts[b + 2];
  const wBreath = verts[b + 5];
  if (wHead === 1) {
    rigidHeadIdx.push(i);
    if (nx < minSnoutX && ny < 0.20) {
      minSnoutX = nx;
      snoutIdx = i;
    }
  }
  if (ny >= 0.635) legHoofIdx.push(i);
  if (wBreath > 0.7) breathIdx.push(i);
}

assert.ok(rigidHeadIdx.length >= 25, `Expected rigid head vertices >= 25, got ${rigidHeadIdx.length}`);
assert.ok(legHoofIdx.length >= 80, `Expected grounded leg/hoof vertices >= 80, got ${legHoofIdx.length}`);
assert.ok(snoutIdx >= 0, 'Snout vertex found');

const pitchRad = (18 * Math.PI) / 180;
const earRad = (3.5 * Math.PI) / 180;
const deformed = deformer.evaluateNormalized(pitchRad, earRad, 0.25, 1.0, 0);

// 3a. ALL legs & hooves must move EXACTLY 0.000 px!
let maxHoofDispPx = 0;
for (const idx of legHoofIdx) {
  const b = idx * stride;
  const dxPx = (deformed[idx * 2] - verts[b]) * 441;
  const dyPx = (deformed[idx * 2 + 1] - verts[b + 1]) * 470;
  maxHoofDispPx = Math.max(maxHoofDispPx, Math.hypot(dxPx, dyPx));
}
assert.equal(maxHoofDispPx, 0, `Hooves/legs MUST have exact 0.000px displacement, got ${maxHoofDispPx}`);

// 3b. Rigid head/horns pairwise distance distortion MUST be < 0.001%
let maxHeadStretchPct = 0;
for (let a = 0; a < rigidHeadIdx.length; a++) {
  const i = rigidHeadIdx[a];
  const bi = i * stride;
  for (let bIdx = a + 1; bIdx < rigidHeadIdx.length; bIdx += 3) {
    const j = rigidHeadIdx[bIdx];
    const bj = j * stride;
    const d0 = Math.hypot((verts[bi] - verts[bj]) * 441, (verts[bi + 1] - verts[bj + 1]) * 470);
    if (d0 < 20) continue;
    const d1 = Math.hypot(
      (deformed[i * 2] - deformed[j * 2]) * 441,
      (deformed[i * 2 + 1] - deformed[j * 2 + 1]) * 470,
    );
    const pct = (Math.abs(d1 - d0) / d0) * 100;
    if (pct > maxHeadStretchPct) maxHeadStretchPct = pct;
  }
}
assert.ok(maxHeadStretchPct < 0.001, `Rigid head/horns stretch MUST be < 0.001%, got ${maxHeadStretchPct}`);

// 3c. Positive pitch on screen-left goat MUST lift snout strictly UPWARD (dy < 0 in screen Y-down!)
const snoutRestY = verts[snoutIdx * stride + 1] * 470;
const snoutDefY = deformed[snoutIdx * 2 + 1] * 470;
const snoutDyPx = snoutDefY - snoutRestY;
assert.ok(snoutDyPx < -18, `Snout MUST lift upward (dy < -18px at +18deg), got ${snoutDyPx.toFixed(2)}px`);

// 3d. Breathing visibly expands flank without moving legs
let maxBreathDispPx = 0;
for (const idx of breathIdx) {
  const b = idx * stride;
  const d = Math.hypot((deformed[idx * 2] - verts[b]) * 441, (deformed[idx * 2 + 1] - verts[b + 1]) * 470);
  if (d > maxBreathDispPx) maxBreathDispPx = d;
}
assert.ok(maxBreathDispPx > 0.4 && maxBreathDispPx < 6.0, `Expected gentle breathing (0.4..6px), got ${maxBreathDispPx.toFixed(2)}px`);

// 4. Static / reduced-motion keeps mascot visible with exact rest pose (0deg pitch, 0 blink)
const staticFrame = evaluateGoatMotionFrame(
  {
    timeline: { cycleTime: 10, normalized: 1 / 3, reunionIntensity: 0.5 },
    config: { enabled: true, quality: 'static', layers: { landscape: true } },
    isReducedMotion: true,
  },
  eyeX,
  eyeY,
  1440,
  900,
  { targetNormX: 0.43, targetNormY: 0.2, blendWeight: 1, mode: 'dragon' },
);
assert.equal(staticFrame.isLayerVisible, true);
assert.equal(staticFrame.isAnimationActive, false);
assert.equal(staticFrame.targetHeadPitchDeg, 0);
assert.equal(staticFrame.blinkAmount, 0);

console.log(
  JSON.stringify(
    {
      status: 'GOAT_MESH_RIG_UNIT_PASS',
      facing: GOAT_MESH_META.facing,
      vertices: GOAT_MESH_META.vertexCount,
      triangles: GOAT_MESH_META.triangleCount,
      neutralPitchDeg: Number(neutralPitch.toFixed(2)),
      dragonPitchDeg: Number(dragonPitch.toFixed(2)),
      phoenixPitchDeg: Number(phoenixPitch.toFixed(2)),
      maxHoofDispPx,
      maxHeadStretchPct: Number(maxHeadStretchPct.toFixed(6)),
      snoutLiftPxAt18Deg: Number(snoutDyPx.toFixed(2)),
      maxBreathDispPx: Number(maxBreathDispPx.toFixed(2)),
    },
    null,
    2,
  ),
);
