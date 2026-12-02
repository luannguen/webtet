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

const anchorsMod = loadTsModule('animation/environment/HeroSceneAnchors.ts', {
  './BronzeDrumMotion': { BRONZE_PLINTH_ANCHOR: { stageNormalizedCenter: { x: 0.67, y: 0.72 } } },
});
const dragonDataMod = loadTsModule('animation/creatures/dragonRigData.ts');
const phoenixDataMod = loadTsModule('animation/creatures/phoenixRigData.ts');
const entranceMod = loadTsModule('animation/engine/EntranceChoreography.ts', {
  '../creatures/dragonRigData': dragonDataMod,
  '../creatures/phoenixRigData': phoenixDataMod,
  '../environment/HeroSceneAnchors': anchorsMod,
});

const {
  EntranceChoreographyController,
  ENTRANCE_DURATION_SEC,
  evaluateEntrancePose,
  getDragonNeutralSlot,
  getPhoenixNeutralSlot,
} = entranceMod;

const anchors = anchorsMod.resolveHeroSceneAnchors(1440, 900);
assert.equal(ENTRANCE_DURATION_SEC, 8.0);

// 1. Verify monotonic Dragon & Phoenix scale growth and exact ground / pavilion roof launch origins
const times = [0.0, 0.6, 1.8, 2.0, 3.0, 4.5, 6.0, 6.8, 7.5, 8.0];
const poses = times.map((t) => evaluateEntrancePose(t, anchors, 1440));

for (let i = 1; i < poses.length; i++) {
  assert.ok(
    poses[i].dragon.scaleMultiplier >= poses[i - 1].dragon.scaleMultiplier - 1e-6,
    `Dragon scale MUST grow monotonically: t=${times[i - 1]} (${poses[i - 1].dragon.scaleMultiplier}) -> t=${times[i]} (${poses[i].dragon.scaleMultiplier})`,
  );
  assert.ok(
    poses[i].phoenix.scaleMultiplier >= poses[i - 1].phoenix.scaleMultiplier - 1e-6,
    `Phoenix scale MUST grow monotonically: t=${times[i - 1]} (${poses[i - 1].phoenix.scaleMultiplier}) -> t=${times[i]} (${poses[i].phoenix.scaleMultiplier})`,
  );
}

// Check start & end scales (ENTRANCE-02: Dragon 0.14..0.22 start, Phoenix ~0.8-1.0x roof projected width!)
assert.ok(poses[0].dragon.scaleMultiplier >= 0.14 && poses[0].dragon.scaleMultiplier <= 0.22);
assert.equal(poses[poses.length - 1].dragon.scaleMultiplier, 1.0);
assert.equal(poses[poses.length - 1].dragon.blendWeight, 0.0, 'Exact 0 blend at t=8.0s for zero pop');
assert.ok(poses[0].phoenix.scaleMultiplier >= 0.34 && poses[0].phoenix.scaleMultiplier <= 0.48);
assert.equal(poses[poses.length - 1].phoenix.scaleMultiplier, 1.0);
assert.equal(poses[poses.length - 1].phoenix.blendWeight, 0.0, 'Exact 0 blend at t=8.0s for zero pop');

// Verify Phoenix starts right near projected pavilionRoof ridge & wingspan closely matches projected roof width
const pSlot = getPhoenixNeutralSlot(1440, 900, 1440);
const pStartY = pSlot.centerY + poses[0].phoenix.rootOffsetY;
const pStartWingspanVisPx = pSlot.width * poses[0].phoenix.scaleMultiplier * 0.9459;
const roofWingspanRatio = pStartWingspanVisPx / anchors.pavilionRoofWidthPx;
assert.ok(
  roofWingspanRatio >= 0.78 && roofWingspanRatio <= 1.02,
  `Phoenix initial visible wingspan should match ~0.8-1.0x roof width (${anchors.pavilionRoofWidthPx}px), got ratio ${roofWingspanRatio.toFixed(3)}`,
);
assert.ok(
  Math.abs(pStartY - anchors.points.pavilionRoof.cssY) < 75,
  `Phoenix must start near pavilionRoof (${anchors.points.pavilionRoof.cssY}px), got ${pStartY.toFixed(1)}px`,
);
assert.ok(
  poses[4].phoenix.rootOffsetY < poses[3].phoenix.rootOffsetY - 25,
  'Phoenix must climb cleanly upward after t=1.85..2.0s takeoff',
);

// Verify Dragon launches near groundLaunch corridor (stage x .25-.38, y .77-.88) and climbs strictly upward
const dSlot = getDragonNeutralSlot(1440, 900, 1440);
const dStartX = dSlot.centerX + poses[0].dragon.rootOffsetX;
const dStartY = dSlot.centerY + poses[0].dragon.rootOffsetY;
assert.ok(
  dStartX / 1440 >= 0.25 && dStartX / 1440 <= 0.39,
  `Dragon start normX must be in lower-left corridor [0.25..0.39], got ${(dStartX / 1440).toFixed(3)}`,
);
assert.ok(
  dStartY / 900 >= 0.75 && dStartY / 900 <= 0.89,
  `Dragon start normY must be in lower-left ground corridor [0.75..0.89], got ${(dStartY / 900).toFixed(3)}`,
);

// Verify Goat gaze transitions: neutral (0.0s) -> dragon (1.8s) -> phoenix (3.0..4.5s) -> reunion (6.0s)
assert.equal(poses[0].goatGaze.mode, 'neutral');
assert.equal(poses[2].goatGaze.mode, 'dragon');
assert.equal(poses[4].goatGaze.mode, 'phoenix');
assert.equal(poses[6].goatGaze.mode, 'reunion');

// 2. Verify State Machine One-Shot Guarantee (NEVER repeats at 30s/60s, pauses on hidden, skips on reduced motion)
const ctrl = new EntranceChoreographyController();
assert.equal(ctrl.getState(), 'WAIT_READY');

// Step while hidden: must not start or advance
const hiddenSnap = ctrl.step({
  dtSec: 0.033,
  isVisible: true,
  isHidden: true,
  isReducedMotion: false,
  effectsEnabled: true,
  isStaticQuality: false,
  heroExitProgress: 0,
  allReady: true,
  anchors,
  viewportW: 1440,
});
assert.equal(hiddenSnap.state, 'WAIT_READY');

// Become visible & ready -> transitions WAIT_READY -> INTRO (playCount = 1)
let snap;
for (let step = 0; step < 245; step++) {
  snap = ctrl.step({
    dtSec: 0.033,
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
}
assert.equal(snap.state, 'AMBIENT', 'Must reach AMBIENT right after 8.0s active time');
assert.equal(snap.playCount, 1, 'Intro must play exactly ONCE');
assert.equal(snap.dragon, null, 'Ambient returns null dragon override');
assert.equal(snap.phoenix, null, 'Ambient returns null phoenix override');
assert.equal(snap.goatGaze, null, 'Ambient returns null goat override');

// Simulate 35 more seconds (crossing 30s timeline wrap!) + effects off/on toggle -> MUST stay AMBIENT & playCount === 1!
for (let step = 0; step < 1100; step++) {
  const toggleOff = step >= 300 && step < 320;
  snap = ctrl.step({
    dtSec: 0.033,
    isVisible: true,
    isHidden: false,
    isReducedMotion: false,
    effectsEnabled: !toggleOff,
    isStaticQuality: toggleOff,
    heroExitProgress: 0,
    allReady: true,
    anchors,
    viewportW: 1440,
  });
}
assert.equal(snap.state, 'AMBIENT', 'MUST NEVER restart after 30s wrap or effects toggle!');
assert.equal(snap.playCount, 1);

// 3. Reduced motion skips straight to AMBIENT (playCount = 0)
const rmCtrl = new EntranceChoreographyController();
const rmSnap = rmCtrl.step({
  dtSec: 0.016,
  isVisible: true,
  isHidden: false,
  isReducedMotion: true,
  effectsEnabled: true,
  isStaticQuality: false,
  heroExitProgress: 0,
  allReady: true,
  anchors,
  viewportW: 1440,
});
assert.equal(rmSnap.state, 'AMBIENT');
assert.equal(rmSnap.playCount, 0);
assert.equal(rmSnap.skipReason, 'reduced-motion');

// 4. Cold-load readiness at 3.2s STILL plays INTRO (does NOT prematurely skip on capable desktop!),
//    while extreme late readiness (>6.5s) safely skips straight to AMBIENT.
const warmReadyCtrl = new EntranceChoreographyController();
let warmSnap;
for (let i = 0; i < 96; i++) {
  warmSnap = warmReadyCtrl.step({
    dtSec: 0.033,
    isVisible: true,
    isHidden: false,
    isReducedMotion: false,
    effectsEnabled: true,
    isStaticQuality: false,
    heroExitProgress: 0,
    allReady: i >= 94,
    anchors,
    viewportW: 1440,
  });
}
assert.equal(warmSnap.state, 'INTRO', 'Readiness at ~3.1s must still start visible INTRO on fresh desktop load');
assert.equal(warmSnap.playCount, 1);

const lateCtrl = new EntranceChoreographyController();
let lateSnap;
for (let i = 0; i < 380; i++) {
  lateSnap = lateCtrl.step({
    dtSec: 0.033,
    isVisible: true,
    isHidden: false,
    isReducedMotion: false,
    effectsEnabled: true,
    isStaticQuality: false,
    heroExitProgress: 0,
    allReady: false,
    anchors,
    viewportW: 1440,
  });
}
assert.equal(lateSnap.state, 'AMBIENT');
assert.equal(lateSnap.skipReason, 'late-readiness-cutoff');
assert.equal(lateSnap.playCount, 0);

// 5. Explicit user demo replay (`requestReplay`) restarts from 0 cleanly and still settles permanently into AMBIENT
ctrl.requestReplay();
assert.equal(ctrl.getState(), 'WAIT_READY');
let replaySnap;
for (let step = 0; step < 250; step++) {
  replaySnap = ctrl.step({
    dtSec: 0.033,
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
}
assert.equal(replaySnap.state, 'AMBIENT');
assert.equal(replaySnap.playCount, 1);

console.log(
  JSON.stringify(
    {
      status: 'ENTRANCE_CHOREOGRAPHY_UNIT_PASS',
      durationSec: ENTRANCE_DURATION_SEC,
      dragonScaleRange: [poses[0].dragon.scaleMultiplier, poses[poses.length - 1].dragon.scaleMultiplier],
      phoenixScaleRange: [Number(poses[0].phoenix.scaleMultiplier.toFixed(3)), poses[poses.length - 1].phoenix.scaleMultiplier],
      phoenixRoofWingspanRatio: Number(roofWingspanRatio.toFixed(3)),
      pavilionRoofWidthPx: anchors.pavilionRoofWidthPx,
      oneShotVerifiedAcross30sWrap: true,
      explicitReplayVerified: true,
      reducedMotionImmediateAmbient: true,
      lateReadinessSkipVerified: true,
    },
    null,
    2,
  ),
);
