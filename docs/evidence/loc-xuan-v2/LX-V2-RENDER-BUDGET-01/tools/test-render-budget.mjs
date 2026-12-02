import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');

function loadTs(relPath, mocks = {}) {
  const full = path.join(repoRoot, relPath);
  const src = fs.readFileSync(full, 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const mod = { exports: {} };
  const req = (id) => {
    if (id in mocks) return mocks[id];
    throw new Error(`Unexpected import: ${id}`);
  };
  new Function('exports', 'module', 'require', out.outputText)(mod.exports, mod, req);
  return mod.exports;
}

const budgetMod = loadTs('animation/engine/renderBudget.ts');
const anchorsMod = loadTs('animation/environment/HeroSceneAnchors.ts', {
  './BronzeDrumMotion': { BRONZE_PLINTH_ANCHOR: { stageNormalizedCenter: { x: 0.67, y: 0.72 } } },
});
const dragonData = loadTs('animation/creatures/dragonRigData.ts');
const phoenixData = loadTs('animation/creatures/phoenixRigData.ts');
const entranceMod = loadTs('animation/engine/EntranceChoreography.ts', {
  '../creatures/dragonRigData': dragonData,
  '../creatures/phoenixRigData': phoenixData,
  '../environment/HeroSceneAnchors': anchorsMod,
});

// 1. Quality-aware render scales strictly decrease fill-rate across high -> balanced -> low -> static
const sHigh1 = budgetMod.getQualityRenderScale('high', 1);
const sBal1 = budgetMod.getQualityRenderScale('balanced', 1);
const sLow1 = budgetMod.getQualityRenderScale('low', 1);
const sStat1 = budgetMod.getQualityRenderScale('static', 1);
assert.ok(sHigh1 > sBal1 && sBal1 > sLow1 && sLow1 > 0 && sStat1 === 0);
assert.equal(budgetMod.getQualityRenderScale('high', 2), 1.5, 'Retina high capped cleanly at 1.5x');

// 2. Software WebGL renderer detector
assert.equal(budgetMod.isSoftwareWebGLRenderer('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'), true);
assert.equal(budgetMod.isSoftwareWebGLRenderer('llvmpipe (LLVM 15.0.7, 256 bits)'), true);
assert.equal(budgetMod.isSoftwareWebGLRenderer('ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11)'), false);

// 3. AdaptiveBudgetGuard hysteresis, tab-resume immunity, software fallback & user manual override respect
const guard = new budgetMod.AdaptiveBudgetGuard();
guard.setSoftwareRenderer(true);
// Tab resume spike (>1200ms) MUST NOT trigger downgrade
assert.equal(guard.sample(3500, 10000, 'high'), null);
// Sustained 250ms frames over ~2.75s downgrades high -> balanced
let nextQ = null;
for (let i = 0; i < 12; i++) {
  const res = guard.sample(250, 10000 + i * 250, 'high');
  if (res) { nextQ = res; break; }
}
assert.equal(nextQ, 'balanced');
// Immediately inside cooldown (<6.5s): no oscillation!
assert.equal(guard.sample(250, 13000, 'balanced'), null);
// After cooldown, sustained overload downgrades balanced -> low -> static on software renderer
let lowQ = null;
for (let i = 0; i < 14; i++) {
  const res = guard.sample(250, 21000 + i * 250, 'balanced');
  if (res) { lowQ = res; break; }
}
assert.equal(lowQ, 'low');
let staticQ = null;
for (let i = 0; i < 14; i++) {
  const res = guard.sample(250, 32000 + i * 250, 'low');
  if (res) { staticQ = res; break; }
}
assert.equal(staticQ, 'static');
// User manual override locks adaptive downgrade completely!
guard.setManualOverride(true);
for (let i = 0; i < 20; i++) {
  assert.equal(guard.sample(500, 50000 + i * 500, 'high'), null);
}

// 4. Wall-clock entrance duration under 2 FPS (500ms/frame): MUST NOT stretch to 80-120s!
const anchors = anchorsMod.resolveHeroSceneAnchors(1440, 900);
const slowCtrl = new entranceMod.EntranceChoreographyController();
let slowFrames = 0;
let slowSnap;
for (let f = 0; f < 20; f++) {
  slowFrames++;
  slowSnap = slowCtrl.step({
    dtSec: 0.033, // clamped physics dt
    wallDtSec: 0.5, // real 2fps wall-clock elapsed
    isVisible: true,
    isHidden: false,
    isReducedMotion: false,
    effectsEnabled: true,
    isStaticQuality: false,
    heroExitProgress: 0,
    allReady: true,
    anchors,
    viewportW: 1440,
  });
  if (slowSnap.state === 'AMBIENT') break;
}
assert.equal(slowSnap.state, 'AMBIENT');
assert.ok(slowFrames <= 6, `2fps sustained overload must settle safely in <=6 frames (~2-3s), took ${slowFrames}`);
assert.equal(slowSnap.skipReason, 'sustained-low-fps-settle');

// 5. Normal 15-60fps device finishes cleanly in ~8.0s wall-clock & ZERO catch-up after hidden tab!
const normCtrl = new entranceMod.EntranceChoreographyController();
let wallSec = 0;
let snap;
for (let i = 0; i < 200; i++) {
  const isTabReturn = i === 40;
  const wdt = isTabReturn ? 0 : 0.05; // 20fps smooth playback
  wallSec += wdt;
  snap = normCtrl.step({
    dtSec: 0.033,
    wallDtSec: wdt,
    isVisible: true,
    isHidden: false,
    isReducedMotion: false,
    effectsEnabled: true,
    isStaticQuality: false,
    heroExitProgress: 0,
    allReady: true,
    anchors,
    viewportW: 1440,
  });
  if (snap.state === 'AMBIENT') break;
}
assert.equal(snap.state, 'AMBIENT');
assert.ok(wallSec >= 7.9 && wallSec <= 8.2, `Expected ~8.0s active wall time, got ${wallSec.toFixed(2)}s`);

console.log(
  JSON.stringify(
    {
      status: 'RENDER_BUDGET_UNIT_PASS',
      scalesAtDpr1: { high: sHigh1, balanced: sBal1, low: sLow1, static: sStat1 },
      lowPixelReductionPct: Number(((1 - sLow1 * sLow1) * 100).toFixed(1)),
      adaptiveDowngradePath: ['high', nextQ, lowQ, staticQ],
      slow2fpsSettleFrames: slowFrames,
      normalWallDurationSec: Number(wallSec.toFixed(2)),
    },
    null,
    2,
  ),
);
