/**
 * Deterministic Unit Test Suite — LX-V2-UNBOX-01 Continuous Reversible Gift Unboxing (v2.6.0)
 * Verifies:
 *  1. Continuous monotonic opening 0% -> 25% -> 50% -> 75% -> 100% (ZERO 0->0.65->1 jump!)
 *  2. Smooth reverse closing 100% -> 0% and mid-motion interruption (reverse from exact current progress!)
 *  3. Mid-close re-entry reverses smoothly back to 100% without dwell stall or reset
 *  4. Hover dwell (280ms), leave before dwell cancels cleanly, leave after open closes after grace
 *  5. Clicking while hover-open or hover-opening LOCKS OPEN (never closes unexpectedly!)
 *  6. Clicking while already locked open closes & suppresses hover re-open until pointer leaves
 *  7. Keyboard focus-within keeps open; blur closes only if unlocked & unhovered
 *  8. Reduced motion / static mode snaps immediately & stably to 0 or 1 (zero forced animation)
 *  9. Choreography sub-phase ordering: clasp (0..0.18) -> lid hinge (0.10..0.90) -> seam glow -> tray highlight
 * 10. Exact catalog 6/8/10/12 specialty ID parity with manifest_product01.json
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

const ROOT = path.resolve(process.cwd());

function loadTsModule(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const mod = { exports: {} };
  const fn = new vm.Script(`(function(exports, require, module) { ${transpiled} })`).runInThisContext();
  fn(mod.exports, () => {
    throw new Error('Unexpected require in pure unit test');
  }, mod);
  return mod.exports;
}

const {
  GiftUnboxingStateMachine,
  evaluateUnboxingChoreography,
  UNBOXING_MAX_LID_RAD,
  UNBOXING_MAX_CLASP_RAD,
} = loadTsModule('animation/product/GiftUnboxingStateMachine.ts');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runTests() {
  // 1. Continuous monotonic opening (0 -> 25 -> 50 -> 75 -> 100%), zero discontinuous jump!
  {
    const sm = new GiftUnboxingStateMachine(true, 40, { openDurationSec: 1.2, closeDurationSec: 0.8, leaveGraceMs: 30 });
    const visualLog = [];
    const semanticLog = [];
    sm.subscribe((s) => semanticLog.push(s.state));
    sm.subscribeVisualProgress((p) => visualLog.push(p));

    sm.toggleClickOpen();
    assert.equal(sm.getSnapshot().state, 'Opening');
    assert.equal(sm.getSnapshot().isLockedOpen, true);
    assert.equal(sm.getVisualProgress(), 0, 'Must start at 0.0, NEVER jump to 0.65!');

    const checkpoints = [];
    for (let i = 0; i < 40; i++) {
      sm.step(0.03, false); // 40 * 0.03 = 1.2s
      checkpoints.push(sm.getVisualProgress());
    }
    // Strictly non-decreasing monotonic curve with smooth intermediate values around 25/50/75%
    for (let i = 1; i < checkpoints.length; i++) {
      assert.ok(checkpoints[i] >= checkpoints[i - 1], `Expected monotonic increase at step ${i}`);
      assert.ok(checkpoints[i] - checkpoints[i - 1] < 0.08, `No discontinuous jump allowed: delta=${checkpoints[i] - checkpoints[i - 1]}`);
    }
    assert.ok(checkpoints.some((v) => v > 0.15 && v < 0.35), 'Passes cleanly through ~25%');
    assert.ok(checkpoints.some((v) => v > 0.42 && v < 0.58), 'Passes cleanly through ~50%');
    assert.ok(checkpoints.some((v) => v > 0.68 && v < 0.85), 'Passes cleanly through ~75%');
    assert.equal(sm.getVisualProgress(), 1, 'Reaches 100% cleanly');
    assert.equal(sm.getSnapshot().state, 'Opened');
    // Zero 60fps React re-renders: semantic emissions ONLY on initial + Opening + Opened (3 total, NOT 40!)
    assert.ok(semanticLog.length <= 4, `Semantic listener fired too often (${semanticLog.length} times)`);
    sm.destroy();
  }

  // 2. Mid-motion interruption & smooth reversible closing (no snap/reset!)
  {
    const sm = new GiftUnboxingStateMachine(true, 40, { openDurationSec: 1.0, closeDurationSec: 1.0, leaveGraceMs: 20 });
    sm.toggleClickOpen();
    for (let i = 0; i < 16; i++) sm.step(0.03, false); // ~0.48s -> visual ~0.46
    const midOpen = sm.getVisualProgress();
    assert.ok(midOpen > 0.30 && midOpen < 0.65, `Expected mid-open progress, got ${midOpen}`);

    // Interrupt mid-open -> forceClose reverses smoothly from midOpen!
    sm.forceClose();
    assert.equal(sm.getSnapshot().state, 'Closing');
    assert.equal(sm.getVisualProgress(), midOpen, 'Must NOT snap to 0 or 1 on mid-motion interrupt!');

    sm.step(0.03, false);
    const afterOneStep = sm.getVisualProgress();
    assert.ok(afterOneStep < midOpen && afterOneStep > midOpen - 0.12, 'Must reverse smoothly downward');

    // Re-open mid-close -> reverses smoothly back upward from current progress!
    sm.toggleClickOpen();
    assert.equal(sm.getSnapshot().state, 'Opening');
    assert.equal(sm.getVisualProgress(), afterOneStep, 'Must resume from exact interrupted progress');
    sm.step(0.03, false);
    assert.ok(sm.getVisualProgress() > afterOneStep, 'Resumes smoothly upward');

    for (let i = 0; i < 40; i++) sm.step(0.03, false);
    assert.equal(sm.getVisualProgress(), 1);
    sm.destroy();
  }

  // 3. Hover dwell -> leave before dwell cancels; hover past dwell opens -> click LOCKS OPEN (NOT close!)
  {
    const sm = new GiftUnboxingStateMachine(true, 55, { openDurationSec: 0.6, closeDurationSec: 0.5, leaveGraceMs: 40 });
    sm.onPointerEnter();
    assert.equal(sm.getSnapshot().state, 'HoverArmed');
    await sleep(20);
    sm.onPointerLeave();
    assert.equal(sm.getSnapshot().state, 'Closed');
    await sleep(60);
    assert.equal(sm.getSnapshot().state, 'Closed', 'Leave before dwell must not open later');

    // Now hover past dwell
    sm.onPointerEnter();
    await sleep(75);
    assert.equal(sm.getSnapshot().state, 'Opening');
    assert.equal(sm.getSnapshot().isLockedOpen, false);
    for (let i = 0; i < 12; i++) sm.step(0.03, false);
    const pHover = sm.getVisualProgress();
    assert.ok(pHover > 0.4, 'Hover dwell opened box continuously');

    // CRITICAL REQUIREMENT: Clicking while hover-open/opening LOCKS OPEN instead of closing!
    sm.toggleClickOpen();
    assert.equal(sm.getSnapshot().isLockedOpen, true, 'Click on hover-open box MUST lock open!');
    assert.equal(sm.getSnapshot().targetOpen, 1);

    // Leaving pointer while locked open MUST KEEP IT OPEN!
    sm.onPointerLeave();
    await sleep(65);
    assert.equal(sm.getSnapshot().targetOpen, 1);
    assert.equal(sm.getSnapshot().isLockedOpen, true);

    // Re-enter and click again while ALREADY locked -> closes & sets suppressHoverUntilLeave!
    sm.onPointerEnter();
    sm.toggleClickOpen();
    assert.equal(sm.getSnapshot().isLockedOpen, false);
    assert.equal(sm.getSnapshot().targetOpen, 0);
    assert.equal(sm.getSnapshot().suppressHoverUntilLeave, true, 'Must suppress immediate hover re-open until pointer leaves');

    for (let i = 0; i < 25; i++) sm.step(0.03, false);
    assert.equal(sm.getSnapshot().state, 'Closed');

    // Pointer still inside -> re-enter call should stay closed until leave
    sm.onPointerEnter();
    await sleep(75);
    assert.equal(sm.getSnapshot().state, 'Closed');

    // Leave clears suppression -> subsequent enter works normally
    sm.onPointerLeave();
    assert.equal(sm.getSnapshot().suppressHoverUntilLeave, false);
    sm.destroy();
  }

  // 4. Focus-within keeps open; blur closes when unlocked & unhovered
  {
    const sm = new GiftUnboxingStateMachine(true, 30, { openDurationSec: 0.4, closeDurationSec: 0.4, leaveGraceMs: 25 });
    sm.onPointerEnter();
    await sleep(50);
    for (let i = 0; i < 20; i++) sm.step(0.03, false);
    assert.equal(sm.getSnapshot().state, 'Opened');

    sm.setFocusWithin(true);
    sm.onPointerLeave();
    await sleep(45);
    assert.equal(sm.getSnapshot().targetOpen, 1, 'Interior keyboard focus must hold box open after pointer leave');

    sm.setFocusWithin(false);
    assert.equal(sm.getSnapshot().targetOpen, 0, 'Blurring interior focus closes unlocked unhovered box');
    sm.destroy();
  }

  // 5. Reduced Motion / Static Mode: immediate stable 0 <-> 1, zero forced animation
  {
    const sm = new GiftUnboxingStateMachine(false, 280);
    sm.configure(false, 280, true);
    sm.toggleClickOpen();
    assert.equal(sm.getVisualProgress(), 1);
    assert.equal(sm.getSnapshot().state, 'Opened');
    sm.toggleClickOpen();
    assert.equal(sm.getVisualProgress(), 0);
    assert.equal(sm.getSnapshot().state, 'Closed');
    sm.destroy();
  }

  // 6. Choreography sub-phase curves: clasp unlatches first -> lid hinge opens -> seam glow -> tray highlight
  {
    const p0 = evaluateUnboxingChoreography(0);
    const p12 = evaluateUnboxingChoreography(0.12);
    const p50 = evaluateUnboxingChoreography(0.5);
    const p100 = evaluateUnboxingChoreography(1);

    assert.equal(p0.claspRelease, 0);
    assert.equal(p0.lidOpenNorm, 0);
    assert.equal(p0.stripFrameIndex, 0);

    assert.ok(p12.claspRelease > 0.5 && p12.lidOpenNorm < 0.05, 'Clasp must release before lid opens substantially');
    assert.ok(p50.claspRelease === 1 && p50.lidOpenNorm > 0.4 && p50.lidOpenNorm < 0.6);
    assert.ok(p50.seamWarmGlow > 0.5);

    assert.equal(p100.claspRad, UNBOXING_MAX_CLASP_RAD);
    assert.equal(p100.lidRad, UNBOXING_MAX_LID_RAD);
    assert.equal(p100.trayHighlight, 1);
    assert.equal(p100.stripFrameIndex, 11);
  }

  // 7. Exact 6/8/10/12 specialty ID parity between manifest_product01.json & catalogData.ts
  {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'docs/evidence/loc-xuan-v2/LX-V2-PRODUCT-01/manifest_product01.json'), 'utf8'),
    );
    const catalogSrc = fs.readFileSync(path.join(ROOT, 'src/services/catalogData.ts'), 'utf8');
    const expectedCounts = { 'son-son': 6, 'ngoc-bich': 8, 'hoang-kim': 10, 'tram-huong': 12 };
    assert.equal(manifest.editions.length, 4);
    for (const ed of manifest.editions) {
      assert.equal(ed.qa.qaPass, true, `${ed.id} QA must pass`);
      assert.equal(ed.qa.groundedZZero, true, `${ed.id} must rest on Z=0`);
      assert.equal(ed.itemCount, expectedCounts[ed.id]);
      assert.equal(ed.specialties.length, expectedCounts[ed.id]);
      for (const sp of ed.specialties) {
        assert.ok(catalogSrc.includes(`'${sp.specialtyId}'`), `Specialty ${sp.specialtyId} must exist in catalogData.ts`);
      }
    }
  }

  console.log('UNBOX_01_UNIT_PASS (all 7 continuous reversible unboxing & catalog parity assertions passed!)');
}

runTests().catch((err) => {
  console.error('UNBOX_01_UNIT_FAIL:', err);
  process.exit(1);
});
