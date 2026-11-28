/**
 * Deterministic Unit Test for LX-V2-WIND-01 + BLOSSOM-01 + LANTERN-01 (HANDOFF-04 Stage C).
 * Run with: node docs/evidence/loc-xuan-v2/LX-V2-WIND-BLOSSOM-LANTERN-01/tools/test-wind-field.mjs
 */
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
    throw new Error(`Unexpected import: ${id}`);
  };
  const fn = new Function('exports', 'module', 'require', out.outputText);
  fn(mod.exports, mod, req);
  return mod.exports;
}

const windMod = loadTsModule('animation/environment/WindField.ts');
const botMod = loadTsModule('animation/environment/BotanicalAndLanternMotion.ts', {
  './WindField': windMod,
});
const petalMod = loadTsModule('animation/environment/PetalParticleSystem.ts', {
  './WindField': windMod,
});
const cfgMod = loadTsModule('animation/engine/sceneConfig.ts');

const { sampleWindField } = windMod;
const { evaluateBotanicalAndLanternPose } = botMod;
const { PetalParticleSystem } = petalMod;
const { createSceneConfig } = cfgMod;

function makeFrameCtx(elapsedSec, overrides = {}) {
  const quality = overrides.quality ?? 'high';
  const enabled = overrides.enabled ?? quality !== 'static';
  const config = createSceneConfig(quality, enabled);
  if (typeof overrides.windMultiplier === 'number') {
    config.lighting.windMultiplier = overrides.windMultiplier;
  }
  return {
    nowMs: elapsedSec * 1000,
    dtSec: overrides.dtSec ?? 0.016,
    wallDtSec: overrides.dtSec ?? 0.016,
    elapsedSec,
    timeline: {
      cycleTime: elapsedSec % 30,
      normalized: (elapsedSec % 30) / 30,
      phase: 'harmony',
      phaseProgress: 0.5,
      dragonState: 'SerpentineFlight',
      phoenixState: 'Flapping',
      reunionIntensity: 0.25,
      blessingIntensity: 0.15,
      windGust: 0.4 + 0.35 * Math.sin(elapsedSec * 0.4),
    },
    pointer: {
      normalizedX: 0,
      normalizedY: 0,
      viewportX: 50,
      viewportY: 50,
      velocityX: 0,
      velocityY: 0,
      isInsideHero: false,
      isActive: false,
    },
    viewport: { width: 1440, height: 900, isMobile: false, isTablet: false, hasFinePointer: true, devicePixelRatio: 1 },
    heroExitProgress: 0,
    config,
    isReducedMotion: overrides.isReducedMotion ?? false,
  };
}

// 1. Determinism: identical timestamp + coordinate + options produce identical wind sample
const wA = sampleWindField(12.345, 0.15, 0.25, { timelineGust: 0.42, windMultiplier: 1.0 });
const wB = sampleWindField(12.345, 0.15, 0.25, { timelineGust: 0.42, windMultiplier: 1.0 });
assert.deepEqual(wA, wB, 'WindField must be 100% deterministic for identical inputs');
assert.ok(wA.strength > 0, 'Active wind strength must be positive');

// 2. Spatial travelling gust lag: left coordinate (0.05) and right coordinate (0.95) differ coherently in phase
let maxSpatialDelta = 0;
let peakTimeLeft = 0;
let peakValLeft = -Infinity;
let peakTimeRight = 0;
let peakValRight = -Infinity;
for (let t = 0; t <= 18.5; t += 0.1) {
  const wl = sampleWindField(t, 0.05, 0.2, { timelineGust: 0, windMultiplier: 1 });
  const wr = sampleWindField(t, 0.95, 0.2, { timelineGust: 0, windMultiplier: 1 });
  maxSpatialDelta = Math.max(maxSpatialDelta, Math.abs(wl.vx - wr.vx));
  if (wl.gust > peakValLeft) {
    peakValLeft = wl.gust;
    peakTimeLeft = t;
  }
  if (wr.gust > peakValRight) {
    peakValRight = wr.gust;
    peakTimeRight = t;
  }
}
assert.ok(maxSpatialDelta > 0.15, `Expected noticeable spatial travelling gust delta, got ${maxSpatialDelta}`);

// 3. Bounded amplitudes across 120s sweep + independent tassel lag + coordinate-tracked light shift
let maxPeachMain = 0;
let maxApricotMain = 0;
let maxLanternL = 0;
let maxLanternR = 0;
let maxTasselLagDiff = 0;
let maxLightShiftX = 0;
let maxLightShiftY = 0;

for (let t = 0; t <= 120; t += 0.2) {
  const pose = evaluateBotanicalAndLanternPose(makeFrameCtx(t), 1.0);
  maxPeachMain = Math.max(maxPeachMain, Math.abs(pose.peachTopMainDeg), Math.abs(pose.peachBottomMainDeg));
  maxApricotMain = Math.max(maxApricotMain, Math.abs(pose.apricotTopMainDeg), Math.abs(pose.apricotBottomMainDeg));
  maxLanternL = Math.max(maxLanternL, Math.abs(pose.leftLanternSwingDeg));
  maxLanternR = Math.max(maxLanternR, Math.abs(pose.rightLanternSwingDeg));
  maxTasselLagDiff = Math.max(maxTasselLagDiff, Math.abs(pose.leftTasselDelayDeg - pose.leftLanternSwingDeg));
  maxLightShiftX = Math.max(maxLightShiftX, Math.abs(pose.leftLightShiftPx.x));
  maxLightShiftY = Math.max(maxLightShiftY, Math.abs(pose.leftLightShiftPx.y));
}

assert.ok(maxPeachMain >= 1.0 && maxPeachMain <= 3.0, `Peach root sway must stay in 1..3deg, got ${maxPeachMain}`);
assert.ok(maxApricotMain >= 1.0 && maxApricotMain <= 3.0, `Apricot root sway must stay in 1..3deg, got ${maxApricotMain}`);
assert.ok(maxLanternL >= 3.0 && maxLanternL <= 5.0, `Left lantern pendulum must stay in 3..5deg, got ${maxLanternL}`);
assert.ok(maxLanternR >= 3.0 && maxLanternR <= 5.0, `Right lantern pendulum must stay in 3..5deg, got ${maxLanternR}`);
assert.ok(maxTasselLagDiff > 1.2, `Expected independent tassel lag diff > 1.2deg, got ${maxTasselLagDiff}`);
assert.ok(maxLightShiftX > 7.0, `Expected localized light shift X > 7px following lantern arc, got ${maxLightShiftX}`);

// 4. Reduced motion & static quality rest: exact 0 deg, warm resting lantern glow preserved
const reducedPose = evaluateBotanicalAndLanternPose(makeFrameCtx(14.5, { isReducedMotion: true }), 1.0);
assert.equal(reducedPose.leftLanternSwingDeg, 0);
assert.equal(reducedPose.rightLanternSwingDeg, 0);
assert.equal(reducedPose.peachTopMainDeg, 0);
assert.equal(reducedPose.leftLightShiftPx.x, 0);
assert.ok(reducedPose.leftLanternGlow >= 0.9, 'Resting static/reduced lantern must stay warmly lit');

const staticPose = evaluateBotanicalAndLanternPose(makeFrameCtx(14.5, { quality: 'static', enabled: false }), 1.0);
assert.equal(staticPose.leftLanternSwingDeg, 0);
assert.equal(staticPose.apricotTopMainDeg, 0);
assert.ok(staticPose.rightLanternGlow >= 0.9);

// 5. Branch-origin petal emission proof (every newly respawned peach petal from left corner, apricot from right corner!)
const petals = new PetalParticleSystem();
petals.resize(1440, 900);
const dummyCanvasCtx = {
  clearRect() {},
  save() {},
  restore() {},
  translate() {},
  rotate() {},
  scale() {},
  beginPath() {},
  moveTo() {},
  bezierCurveTo() {},
  ellipse() {},
  arc() {},
  fill() {},
  createRadialGradient() {
    return { addColorStop() {} };
  },
  globalAlpha: 1,
  fillStyle: '',
};

let observedPeachRespawns = 0;
let observedApricotRespawns = 0;
const prevLifetimes = petals.getPoolSnapshot().map((p) => p.lifetime);
for (let step = 0; step < 360; step++) {
  petals.stepAndRender(dummyCanvasCtx, makeFrameCtx(step * 0.05, { dtSec: 0.05 }));
  const snap = petals.getPoolSnapshot();
  for (let i = 0; i < 20; i++) {
    const p = snap[i];
    if (p.lifetime < prevLifetimes[i]) {
      // Freshly spawned petal right after respawn!
      if (p.kind === 'peach') {
        observedPeachRespawns += 1;
        assert.ok(p.x <= 1440 * 0.19, `Peach petal must emit from left branch zone, got x=${p.x.toFixed(1)}`);
      } else if (p.kind === 'apricot') {
        observedApricotRespawns += 1;
        assert.ok(p.x >= 1440 * 0.81, `Apricot petal must emit from right branch zone, got x=${p.x.toFixed(1)}`);
      }
    }
    prevLifetimes[i] = p.lifetime;
  }
}
assert.ok(observedPeachRespawns >= 5, `Expected >=5 peach branch respawns, got ${observedPeachRespawns}`);
assert.ok(observedApricotRespawns >= 5, `Expected >=5 apricot branch respawns, got ${observedApricotRespawns}`);

console.log(
  JSON.stringify(
    {
      status: 'WIND_BLOSSOM_LANTERN_UNIT_PASS',
      deterministicIdentical: true,
      maxSpatialDelta: Number(maxSpatialDelta.toFixed(3)),
      peakTimeLeftSec: Number(peakTimeLeft.toFixed(2)),
      peakTimeRightSec: Number(peakTimeRight.toFixed(2)),
      maxPeachMainDeg: Number(maxPeachMain.toFixed(2)),
      maxApricotMainDeg: Number(maxApricotMain.toFixed(2)),
      maxLanternLeftDeg: Number(maxLanternL.toFixed(2)),
      maxLanternRightDeg: Number(maxLanternR.toFixed(2)),
      maxTasselLagDiffDeg: Number(maxTasselLagDiff.toFixed(2)),
      maxLightShiftPx: { x: Number(maxLightShiftX.toFixed(2)), y: Number(maxLightShiftY.toFixed(2)) },
      branchRespawnsVerified: { peach: observedPeachRespawns, apricot: observedApricotRespawns },
      reducedAndStaticRestVerified: true,
    },
    null,
    2,
  ),
);
