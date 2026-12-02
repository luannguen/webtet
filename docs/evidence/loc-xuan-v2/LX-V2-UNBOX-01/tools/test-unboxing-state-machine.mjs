/**
 * Deterministic Unit Test Suite — LX-V2-UNBOX-01 + GIFT-HOVER-FOCUS-01 (v2.6.3)
 * Verifies:
 *  1. Continuous monotonic opening 0% -> 25% -> 50% -> 75% -> 100% (ZERO discontinuous jump)
 *  2. Smooth reverse closing 100% -> 0% and rapid mid-motion interruption/reversal
 *  3. MANDATORY GIFT-HOVER-FOCUS-01 Hero `'click-only'` policy:
 *     - Hover on closed gift sets `isPreviewFocused=true`, `holdEnlarged=true`, strictly `lidProgress=0`,
 *       `targetOpen=0`, `state='Closed'` even after >2.2s dwell (ZERO accidental hover opening!)
 *     - Pointer leave while closed cleanly returns `holdEnlarged=false`
 *     - Keyboard focus sets `isPreviewFocused=true` / `holdEnlarged=true`, NEVER opens lid
 *     - Explicit click/Enter/Space starts continuous opening, locks open, keeps `holdEnlarged=true`
 *       even after pointer leaves!
 *     - Explicit close / second click / forceClose reverses lid while KEEPING `holdEnlarged=true`
 *       throughout Closing until lid settles strictly Closed (`progress === 0`), THEN resolves
 *       `holdEnlarged` from actual pointer/focus!
 *     - Hover re-entry during Closing NEVER reverses Closing back to Open!
 *  4. Reduced motion / static mode snaps immediately & stably to 0 or 1
 *  5. Choreography sub-phase ordering: clasp (0..0.18) -> lid hinge (0.10..0.90) -> seam glow -> tray highlight
 *  6. Exact catalog 6/8/10/12 specialty ID parity with manifest_product01.json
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
  fn(
    mod.exports,
    () => {
      throw new Error('Unexpected require in pure unit test');
    },
    mod,
  );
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
    const sm = new GiftUnboxingStateMachine(false, 280, {
      openPolicy: 'click-only',
      openDurationSec: 1.2,
      closeDurationSec: 0.8,
    });
    const semanticLog = [];
    sm.subscribe((s) => semanticLog.push(s.state));

    assert.equal(sm.getSnapshot().openPolicy, 'click-only');
    assert.equal(sm.getSnapshot().holdEnlarged, false);

    sm.toggleClickOpen();
    assert.equal(sm.getSnapshot().state, 'Opening');
    assert.equal(sm.getSnapshot().isLockedOpen, true);
    assert.equal(sm.getSnapshot().holdEnlarged, true);
    assert.equal(sm.getVisualProgress(), 0, 'Must start at 0.0, NEVER jump to 0.65!');

    const checkpoints = [];
    for (let i = 0; i < 40; i++) {
      sm.step(0.03, false);
      checkpoints.push(sm.getVisualProgress());
    }
    for (let i = 1; i < checkpoints.length; i++) {
      assert.ok(checkpoints[i] >= checkpoints[i - 1], `Expected monotonic increase at step ${i}`);
      assert.ok(checkpoints[i] - checkpoints[i - 1] < 0.08, `No discontinuous jump allowed`);
    }
    assert.ok(checkpoints.some((v) => v > 0.15 && v < 0.35), 'Passes cleanly through ~25%');
    assert.ok(checkpoints.some((v) => v > 0.42 && v < 0.58), 'Passes cleanly through ~50%');
    assert.ok(checkpoints.some((v) => v > 0.68 && v < 0.85), 'Passes cleanly through ~75%');
    assert.equal(sm.getVisualProgress(), 1, 'Reaches 100% cleanly');
    assert.equal(sm.getSnapshot().state, 'Opened');
    assert.ok(semanticLog.length <= 4, `Semantic listener fired too often (${semanticLog.length} times)`);
    sm.destroy();
  }

  // 2. Mid-motion rapid click interruption & smooth reversal (no snap!)
  {
    const sm = new GiftUnboxingStateMachine(false, 280, {
      openPolicy: 'click-only',
      openDurationSec: 1.0,
      closeDurationSec: 1.0,
    });
    sm.toggleClickOpen();
    for (let i = 0; i < 16; i++) sm.step(0.03, false);
    const midOpen = sm.getVisualProgress();
    assert.ok(midOpen > 0.3 && midOpen < 0.65);

    // Rapid second click mid-open reverses smoothly from exact progress
    sm.toggleClickOpen();
    assert.equal(sm.getSnapshot().state, 'Closing');
    assert.equal(sm.getSnapshot().targetOpen, 0);
    assert.equal(sm.getSnapshot().holdEnlarged, true, 'Must stay enlarged while Closing!');
    assert.equal(sm.getVisualProgress(), midOpen);

    sm.step(0.03, false);
    const afterOneStep = sm.getVisualProgress();
    assert.ok(afterOneStep < midOpen && afterOneStep > midOpen - 0.12);

    // Rapid click again mid-close resumes smoothly upward!
    sm.toggleClickOpen();
    assert.equal(sm.getSnapshot().state, 'Opening');
    assert.equal(sm.getVisualProgress(), afterOneStep);
    sm.step(0.03, false);
    assert.ok(sm.getVisualProgress() > afterOneStep);
    sm.destroy();
  }

  // 3. MANDATORY GIFT-HOVER-FOCUS-01 ('click-only' Hero contract)
  {
    const sm = new GiftUnboxingStateMachine(false, 40, {
      openPolicy: 'click-only',
      openDurationSec: 0.6,
      closeDurationSec: 0.5,
    });

    // Rest state
    assert.equal(sm.getSnapshot().state, 'Closed');
    assert.equal(sm.getSnapshot().holdEnlarged, false);
    assert.equal(sm.getSnapshot().isPreviewFocused, false);

    // Hover closed box -> preview focus ONLY, even well past old dwell duration!
    sm.onPointerEnter();
    assert.equal(sm.getSnapshot().isHovered, true);
    assert.equal(sm.getSnapshot().isPreviewFocused, true);
    assert.equal(sm.getSnapshot().holdEnlarged, true);
    assert.equal(sm.getSnapshot().state, 'Closed');
    assert.equal(sm.getSnapshot().targetOpen, 0);
    assert.equal(sm.getVisualProgress(), 0);

    await sleep(140);
    for (let i = 0; i < 40; i++) sm.step(0.05, false); // +2.0s active frames while hovered!
    assert.equal(sm.getSnapshot().state, 'Closed', 'Hover MUST NEVER open lid even after >2s!');
    assert.equal(sm.getSnapshot().targetOpen, 0);
    assert.equal(sm.getVisualProgress(), 0);
    assert.equal(sm.getSnapshot().holdEnlarged, true);

    // Pointer leave while closed -> returns smoothly to resting scale
    sm.onPointerLeave();
    assert.equal(sm.getSnapshot().isPreviewFocused, false);
    assert.equal(sm.getSnapshot().holdEnlarged, false);
    assert.equal(sm.getVisualProgress(), 0);

    // Keyboard focus -> preview enlarge only, NEVER opens lid
    sm.setFocusWithin(true);
    assert.equal(sm.getSnapshot().isPreviewFocused, true);
    assert.equal(sm.getSnapshot().holdEnlarged, true);
    assert.equal(sm.getSnapshot().targetOpen, 0);
    sm.setFocusWithin(false);
    assert.equal(sm.getSnapshot().holdEnlarged, false);

    // Explicit click opens & locks open; pointer leave MUST keep open & enlarged!
    sm.onPointerEnter();
    sm.toggleClickOpen();
    assert.equal(sm.getSnapshot().state, 'Opening');
    assert.equal(sm.getSnapshot().isLockedOpen, true);
    assert.equal(sm.getSnapshot().holdEnlarged, true);
    for (let i = 0; i < 25; i++) sm.step(0.03, false);
    assert.equal(sm.getSnapshot().state, 'Opened');
    assert.equal(sm.getVisualProgress(), 1);

    sm.onPointerLeave();
    for (let i = 0; i < 15; i++) sm.step(0.03, false);
    assert.equal(sm.getSnapshot().state, 'Opened', 'Pointer leave MUST keep opened box open!');
    assert.equal(sm.getSnapshot().holdEnlarged, true, 'Pointer leave while opened MUST hold enlarged scale!');

    // Explicit close -> reverses lid while HOLDING enlarged scale until settled completely Closed!
    sm.forceClose();
    assert.equal(sm.getSnapshot().state, 'Closing');
    assert.equal(sm.getSnapshot().targetOpen, 0);
    assert.equal(sm.getSnapshot().holdEnlarged, true, 'Must keep enlarged scale at start of Closing!');

    // Step halfway through Closing: STILL holds enlarged!
    for (let i = 0; i < 8; i++) sm.step(0.03, false);
    assert.equal(sm.getSnapshot().state, 'Closing');
    assert.ok(sm.getVisualProgress() > 0.1 && sm.getVisualProgress() < 0.9);
    assert.equal(sm.getSnapshot().holdEnlarged, true, 'Must NOT shrink mid-close!');

    // Hover re-entry mid-close MUST NOT re-open the box!
    sm.onPointerEnter();
    assert.equal(sm.getSnapshot().targetOpen, 0, 'Hover re-entry during Closing must NEVER re-open!');
    assert.equal(sm.getSnapshot().state, 'Closing');
    sm.onPointerLeave();

    // Finish closing -> settles Closed -> NOW resolves holdEnlarged to false (since unhovered & unfocused)!
    for (let i = 0; i < 25; i++) sm.step(0.03, false);
    assert.equal(sm.getSnapshot().state, 'Closed');
    assert.equal(sm.getVisualProgress(), 0);
    assert.equal(sm.getSnapshot().holdEnlarged, false, 'Resolves to rest scale cleanly once lid settles closed!');

    // Verify if pointer IS still hovering when lid finishes closing, it resolves to hover enlarged (lid=0)
    sm.onPointerEnter();
    sm.toggleClickOpen();
    for (let i = 0; i < 25; i++) sm.step(0.03, false);
    sm.toggleClickOpen(); // close while hovered
    for (let i = 0; i < 25; i++) sm.step(0.03, false);
    assert.equal(sm.getSnapshot().state, 'Closed');
    assert.equal(sm.getVisualProgress(), 0);
    assert.equal(sm.getSnapshot().holdEnlarged, true, 'Stays enlarged while pointer remains on closed box');
    sm.onPointerLeave();
    assert.equal(sm.getSnapshot().holdEnlarged, false, 'Returns to rest once pointer leaves');
    sm.destroy();
  }

  // 4. Reduced Motion / Static Mode: immediate stable 0 <-> 1, zero forced animation
  {
    const sm = new GiftUnboxingStateMachine(false, 280, { openPolicy: 'click-only' });
    sm.configure(false, 280, true, 'click-only');
    sm.toggleClickOpen();
    assert.equal(sm.getVisualProgress(), 1);
    assert.equal(sm.getSnapshot().state, 'Opened');
    sm.toggleClickOpen();
    assert.equal(sm.getVisualProgress(), 0);
    assert.equal(sm.getSnapshot().state, 'Closed');
    sm.destroy();
  }

  // 5. Choreography sub-phase curves
  {
    const p0 = evaluateUnboxingChoreography(0);
    const p12 = evaluateUnboxingChoreography(0.12);
    const p50 = evaluateUnboxingChoreography(0.5);
    const p100 = evaluateUnboxingChoreography(1);

    assert.equal(p0.claspRelease, 0);
    assert.equal(p0.lidOpenNorm, 0);
    assert.equal(p0.stripFrameIndex, 0);
    assert.ok(p12.claspRelease > 0.5 && p12.lidOpenNorm < 0.05);
    assert.ok(p50.claspRelease === 1 && p50.lidOpenNorm > 0.4 && p50.lidOpenNorm < 0.6);
    assert.ok(p50.seamWarmGlow > 0.5);
    assert.equal(p100.claspRad, UNBOXING_MAX_CLASP_RAD);
    assert.equal(p100.lidRad, UNBOXING_MAX_LID_RAD);
    assert.equal(p100.trayHighlight, 1);
    assert.equal(p100.stripFrameIndex, 11);
  }

  // 6. Exact 6/8/10/12 specialty ID parity between manifest_product01.json & catalogData.ts
  {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'docs/evidence/loc-xuan-v2/LX-V2-PRODUCT-01/manifest_product01.json'), 'utf8'),
    );
    const catalogSrc = fs.readFileSync(path.join(ROOT, 'src/services/catalogData.ts'), 'utf8');
    const expectedCounts = { 'son-son': 6, 'ngoc-bich': 8, 'hoang-kim': 10, 'tram-huong': 12 };
    assert.equal(manifest.editions.length, 4);
    for (const ed of manifest.editions) {
      assert.equal(ed.qa.qaPass, true);
      assert.equal(ed.qa.groundedZZero, true);
      assert.equal(ed.itemCount, expectedCounts[ed.id]);
      assert.equal(ed.specialties.length, expectedCounts[ed.id]);
      for (const sp of ed.specialties) {
        assert.ok(catalogSrc.includes(`'${sp.specialtyId}'`));
      }
    }
  }

  console.log('UNBOX_01_AND_GIFT_HOVER_FOCUS_01_UNIT_PASS');
}

runTests().catch((err) => {
  console.error('UNBOX_01_UNIT_FAIL:', err);
  process.exit(1);
});
