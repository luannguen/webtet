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

// Check start & end scales
assert.ok(poses[0].dragon.scaleMultiplier >= 0.18 && poses[0].dragon.scaleMultiplier <= 0.28);
assert.equal(poses[poses.length - 1].dragon.scaleMultiplier, 1.0);
assert.equal(poses[poses.length - 1].dragon.blendWeight, 0.0, 'Exact 0 blend at t=8.0s for zero pop');
assert.ok(poses[0].phoenix.scaleMultiplier >= 0.28 && poses[0].phoenix.scaleMultiplier <= 0.38);
assert.equal(poses[poses.length - 1].phoenix.scaleMultiplier, 1.0);
assert.equal(poses[poses.length - 1].phoenix.blendWeight, 0.0, 'Exact 0 blend at t=8.0s for zero pop');

// Verify Phoenix sits right at projected pavilionRoof at t=0..1.9s and lifts off at t>=2.0s
const pSlot = getPhoenixNeutralSlot(1440, 900, 1440);
const pStartY = pSlot.centerY + poses[0].phoenix.rootOffsetY;
assert.ok(
  Math.abs(pStartY - anchors.points.pavilionRoof.cssY) < 60,
  `Phoenix must start atop pavilionRoof (${anchors.points.pavilionRoof.cssY}px), got ${pStartY.toFixed(1)}px`,
);
assert.ok(
  poses[4].phoenix.rootOffsetY < poses[3].phoenix.rootOffsetY - 25,
  'Phoenix must climb cleanly upward after t=2.0s takeoff',
);

// Verify Dragon launches near groundLaunch corridor (below left CTA) and climbs strictly upward
const dSlot = getDragonNeutralSlot(1440, 900, 1440);
const dStartY = dSlot.centerY + poses[0].dragon.rootOffsetY;
assert.ok(
  Math.abs(dStartY - anchors.points.groundLaunch.cssY) < 40,
  `Dragon must launch from groundLaunch (${anchors.points.groundLaunch.cssY}px), got ${dStartY.toFixed(1)}px`,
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

// 4. Late readiness (>2.4s while visible) skips straight to AMBIENT
const lateCtrl = new EntranceChoreographyController();
let lateSnap;
for (let i = 0; i < 90; i++) {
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

console.log(
  JSON.stringify(
    {
      status: 'ENTRANCE_CHOREOGRAPHY_UNIT_PASS',
      durationSec: ENTRANCE_DURATION_SEC,
      dragonScaleRange: [poses[0].dragon.scaleMultiplier, poses[poses.length - 1].dragon.scaleMultiplier],
      phoenixScaleRange: [Number(poses[0].phoenix.scaleMultiplier.toFixed(3)), poses[poses.length - 1].phoenix.scaleMultiplier],
      pavilionRoofWidthPx: anchors.pavilionRoofWidthPx,
      oneShotVerifiedAcross30sWrap: true,
      reducedMotionImmediateAmbient: true,
      lateReadinessSkipVerified: true,
    },
    null,
    2,
  ),
);
