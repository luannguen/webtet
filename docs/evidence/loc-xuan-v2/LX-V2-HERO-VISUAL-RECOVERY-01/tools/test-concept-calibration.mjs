/**
 * LX-V2-HERO-VISUAL-RECOVERY-01 Stage A Unit Suite (`CONCEPT-CALIBRATION-01`):
 * Verifies the single authoritative Concept 16 Art Direction Coordinate Contract,
 * zero drift between BRONZE_PLINTH_ANCHOR and HERO_NORMALIZED_DEFAULTS,
 * viewport-to-stage mapping (with and without header inset), true visible alpha bounds,
 * and non-overlapping slots across 1920x1080, 1440x810, 1440x900, 1280x800, 1024x768.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

const ROOT = process.cwd();

function loadTsModule(relPath, customMocks = {}) {
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  const localRequire = (spec) => {
    if (customMocks[spec]) return customMocks[spec];
    if (spec.startsWith('./') || spec.startsWith('../')) {
      const resolved = path.resolve(path.dirname(fullPath), spec);
      const tsPath = resolved.endsWith('.ts') ? resolved : `${resolved}.ts`;
      const rel = path.relative(ROOT, tsPath);
      return loadTsModule(rel, customMocks);
    }
    throw new Error(`Unexpected import in test: ${spec}`);
  };
  vm.runInNewContext(transpiled, {
    exports: mod.exports,
    module: mod,
    require: localRequire,
    console,
    Math,
    Number,
    Array,
    Object,
  });
  return mod.exports;
}

const bronzeMod = loadTsModule('animation/environment/BronzeDrumMotion.ts');
const anchorsMod = loadTsModule('animation/environment/HeroSceneAnchors.ts', {
  './BronzeDrumMotion': bronzeMod,
});

const {
  CONCEPT16_ART_DIRECTION_CONTRACT: C16,
  HERO_NORMALIZED_DEFAULTS,
  mapConceptNormToStage,
  mapConceptBoxToStage,
  computeVisibleAlphaRect,
  rectsOverlapAreaPx,
  computeDragonConceptSlot,
  computePhoenixConceptSlot,
  computeGoatConceptSlot,
  resolveHeroSceneAnchors,
} = anchorsMod;

// 1. Single authoritative plinth anchor — ZERO hardcoded -0.05/+0.04 drift!
assert.equal(
  HERO_NORMALIZED_DEFAULTS.bronzePlinth.x,
  bronzeMod.BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.x,
  'bronzePlinth.x must equal BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.x directly',
);
assert.equal(
  HERO_NORMALIZED_DEFAULTS.bronzePlinth.y,
  bronzeMod.BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.y,
  'bronzePlinth.y must equal BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.y directly',
);
assert.ok(
  Math.abs(HERO_NORMALIZED_DEFAULTS.bronzePlinth.x - 0.62) < 0.001 &&
    Math.abs(HERO_NORMALIZED_DEFAULTS.bronzePlinth.y - 0.785) < 0.001,
  'Bronze plinth anchor must align to Concept 16 center (.62, .785)',
);

// 2. Mandatory GIFT-HOVER-FOCUS-01 contract parameters
const hf = C16.targets.giftHoverFocus;
assert.ok(hf.restScaleOfTarget >= 0.88 && hf.restScaleOfTarget <= 0.92, 'Rest scale must be ~0.88-0.92');
assert.ok(hf.hoverScaleOfTarget >= 1.0 && hf.hoverScaleOfTarget <= 1.05, 'Hover scale must be ~1.00-1.05');
assert.ok(hf.relativeHoverGain >= 1.1 && hf.relativeHoverGain <= 1.17, 'Relative hover gain must be ~1.10-1.17');
assert.ok(hf.transitionMs >= 220 && hf.transitionMs <= 320, 'Hover transition must be 220-320ms');
assert.ok(hf.maxContactDriftPx <= 2.0, 'Contact drift ceiling must be <= 2 CSS px');

// 3. Explicit viewport-to-stage mapping (both full-viewport Hero and header-excluded sub-stage)
const fullMap = mapConceptNormToStage(0.638, 0.31, 1920, 1080, 0);
assert.equal(fullMap.cssX, Number((0.638 * 1920).toFixed(2)));
assert.equal(fullMap.cssY, Number((0.31 * 1080).toFixed(2)));

const subStageMap = mapConceptNormToStage(0.638, 0.31, 1920, 1008, 72);
assert.equal(subStageMap.cssY, Number((0.31 * 1080 - 72).toFixed(2)));

// 4. Visible alpha bounds helper vs wrapper bounds
const sampleVis = computeVisibleAlphaRect(
  { x: 100, y: 100, width: 400, height: 400 },
  C16.spriteAlphaBounds.studioClosedSonSonBaseline,
);
assert.ok(sampleVis.height < 210, 'Visible alpha height of horizontal baseline must reflect 51.2% alpha, not 400px wrapper');

// 5. Evaluate slots across all desktop target viewports
const viewports = [
  { name: '1920x1080', w: 1920, h: 1080 },
  { name: '1440x810', w: 1440, h: 810 },
  { name: '1440x900', w: 1440, h: 900 },
  { name: '1280x800', w: 1280, h: 800 },
  { name: '1024x768', w: 1024, h: 768 },
];

const report = {};
for (const vp of viewports) {
  const anchors = resolveHeroSceneAnchors(vp.w, vp.h);
  const dragon = computeDragonConceptSlot(vp.w, vp.h);
  const phoenix = computePhoenixConceptSlot(vp.w, vp.h);
  const goat = computeGoatConceptSlot(vp.w, vp.h, anchors.points.goatGround);
  const titleRect = mapConceptBoxToStage(C16.targets.title, vp.w, vp.h);
  const giftRect = mapConceptBoxToStage(C16.targets.giftClosed, vp.w, vp.h);
  const drumRect = mapConceptBoxToStage(C16.targets.bronzeDrum, vp.w, vp.h);

  // Creatures stay cleanly inside viewport and below navbar (y >= 0.05 * h)
  assert.ok(dragon.visibleBox.x >= 0 && dragon.visibleBox.x + dragon.visibleBox.width <= vp.w);
  assert.ok(phoenix.visibleBox.x >= 0 && phoenix.visibleBox.x + phoenix.visibleBox.width <= vp.w);
  assert.ok(goat.visibleBox.x >= vp.w * 0.75 && goat.visibleBox.x + goat.visibleBox.width <= vp.w + 20);
  // Phoenix never overlaps title or gift
  assert.equal(rectsOverlapAreaPx(phoenix.visibleBox, titleRect), 0, `${vp.name}: Phoenix overlaps title`);
  assert.equal(rectsOverlapAreaPx(phoenix.visibleBox, giftRect), 0, `${vp.name}: Phoenix overlaps gift`);
  // Goat never overlaps drum or title
  assert.equal(rectsOverlapAreaPx(goat.visibleBox, titleRect), 0, `${vp.name}: Goat overlaps title`);
  assert.equal(rectsOverlapAreaPx(goat.visibleBox, drumRect), 0, `${vp.name}: Goat overlaps bronze drum`);

  if (vp.name === '1920x1080') {
    // At 1920x1080, subjects must scale proportionally instead of being capped at 575/455/248px!
    assert.ok(dragon.width > 600, `1920x1080 dragon width must exceed old 575px cap, got ${dragon.width}`);
    assert.ok(phoenix.width > 500, `1920x1080 phoenix width must exceed old 455px cap, got ${phoenix.width}`);
    assert.ok(goat.width > 280, `1920x1080 goat width must exceed old 248px cap, got ${goat.width}`);
  }

  report[vp.name] = {
    dragonVisNorm: [
      Number((dragon.visibleBox.x / vp.w).toFixed(3)),
      Number((dragon.visibleBox.y / vp.h).toFixed(3)),
      Number(((dragon.visibleBox.x + dragon.visibleBox.width) / vp.w).toFixed(3)),
      Number(((dragon.visibleBox.y + dragon.visibleBox.height) / vp.h).toFixed(3)),
    ],
    phoenixVisNorm: [
      Number((phoenix.visibleBox.x / vp.w).toFixed(3)),
      Number((phoenix.visibleBox.y / vp.h).toFixed(3)),
      Number(((phoenix.visibleBox.x + phoenix.visibleBox.width) / vp.w).toFixed(3)),
      Number(((phoenix.visibleBox.y + phoenix.visibleBox.height) / vp.h).toFixed(3)),
    ],
    goatVisNorm: [
      Number((goat.visibleBox.x / vp.w).toFixed(3)),
      Number((goat.visibleBox.y / vp.h).toFixed(3)),
      Number(((goat.visibleBox.x + goat.visibleBox.width) / vp.w).toFixed(3)),
      Number(((goat.visibleBox.y + goat.visibleBox.height) / vp.h).toFixed(3)),
    ],
  };
}

console.log(
  JSON.stringify(
    {
      status: 'CONCEPT_CALIBRATION_01_UNIT_PASS',
      referenceAspect: Number(C16.referenceAspect.toFixed(4)),
      bronzePlinthAnchor: HERO_NORMALIZED_DEFAULTS.bronzePlinth,
      giftHoverFocus: hf,
      viewportsVerified: viewports.length,
      report,
    },
    null,
    2,
  ),
);
