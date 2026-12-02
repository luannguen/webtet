/**
 * LX-V2-HANDOFF-06 Stage A Unit Suite:
 * Verifies exact 3D-to-2D projected seat calibration across all 4 editions & progress 0..1,
 * bounded LRU strip cache eviction, and canonical product presentation resolver consistency.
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
  vm.runInNewContext(transpiled, { exports: mod.exports, module: mod, require: localRequire, console, Math, Map, Set, Number, Array, Object });
  return mod.exports;
}

const seatMod = loadTsModule('animation/product/productSeatCalibration.ts');
const cacheMod = loadTsModule('animation/product/unboxStripCache.ts');

// 1. Verify exact Blender 56mm / 36mm FOV match (eliminating strip <-> 3D scale pop)
assert.ok(Math.abs(seatMod.BLENDER_PRODUCT_FOV_DEG - 35.6378) < 0.01, `Unexpected FOV: ${seatMod.BLENDER_PRODUCT_FOV_DEG}`);

// 2. Verify projected base contact lock across all 4 editions & progress 0..1
const editions = ['son-son', 'ngoc-bich', 'hoang-kim', 'tram-huong'];
const seatReport = {};
for (const ed of editions) {
  const poses = [0, 0.25, 0.5, 0.75, 1].map((p) => seatMod.evaluateProductSeatPose(ed, p));
  for (const pose of poses) {
    // Locked front contact Y after translation MUST equal targetBoxFrontContactNormY (0.800) within 0.001!
    const lockedFrontY = pose.frontRightMaxY + pose.seatTranslateYPct / 100;
    assert.ok(
      Math.abs(lockedFrontY - seatMod.BRONZE_PLINTH_SEAT_GEOMETRY.targetBoxFrontContactNormY) < 0.0015,
      `${ed}: lockedFrontY drift ${lockedFrontY}`,
    );
    // Locked horizontal base center MUST equal 0.500 within 0.001!
    const lockedCenterX = pose.baseCenterNormX + pose.seatTranslateXPct / 100;
    assert.ok(
      Math.abs(lockedCenterX - seatMod.BRONZE_PLINTH_SEAT_GEOMETRY.targetBoxCenterNormX) < 0.0015,
      `${ed}: lockedCenterX drift ${lockedCenterX}`,
    );
    // Projected contact shadow must sit strictly on the bronze tympanum (65%..85% of stage height)
    assert.ok(pose.shadowCenterYPct >= 65 && pose.shadowCenterYPct <= 85, `${ed}: shadowCenterYPct out of bounds ${pose.shadowCenterYPct}`);
  }
  seatReport[ed] = {
    closedTyPct: poses[0].seatTranslateYPct,
    openTyPct: poses[4].seatTranslateYPct,
    closedBaseSpanW: poses[0].baseSpanNormW,
    openBaseSpanW: poses[4].baseSpanNormW,
  };
}

// 3. Verify BoundedStripCache LRU eviction (max 2 strips, refreshes recency on get)
const lru = new cacheMod.BoundedStripCache(2);
lru.set('strip-a', { url: 'strip-a', width: 1760, height: 1320 });
lru.set('strip-b', { url: 'strip-b', width: 1760, height: 1320 });
assert.equal(lru.size, 2);
// Touch strip-a so strip-b becomes LRU
lru.get('strip-a');
const evicted1 = lru.set('strip-c', { url: 'strip-c', width: 1760, height: 1320 });
assert.deepEqual(Array.from(evicted1), ['strip-b']);
assert.equal(lru.size, 2);
assert.equal(lru.has('strip-a'), true);
assert.equal(lru.has('strip-b'), false);
assert.equal(lru.has('strip-c'), true);
lru.delete('strip-a');
assert.equal(lru.size, 1);
lru.clear();
assert.equal(lru.size, 0);

// 4. Verify Canonical Product Presentation Resolver across all 6 surfaces
const mockRegistry = {
  ASSET_REGISTRY: {
    product: {
      editions: {
        'son-son': 'concept-son-son.webp',
        'ngoc-bich': 'concept-ngoc-bich.webp',
        'hoang-kim': 'concept-hoang-kim.webp',
        'tram-huong': 'concept-tram-huong.webp',
      },
      studioClosedEditions: {
        'son-son': 'studio-closed-son-son.webp',
        'ngoc-bich': 'studio-closed-ngoc-bich.webp',
        'hoang-kim': 'studio-closed-hoang-kim.webp',
        'tram-huong': 'studio-closed-tram-huong.webp',
      },
      openedEditions: {
        'son-son': 'opened-son-son.webp',
        'ngoc-bich': 'opened-ngoc-bich.webp',
        'hoang-kim': 'opened-hoang-kim.webp',
        'tram-huong': 'opened-tram-huong.webp',
      },
      unboxStrips: {
        'son-son': 'unbox-strip-son-son.webp',
        'ngoc-bich': 'unbox-strip-ngoc-bich.webp',
        'hoang-kim': 'unbox-strip-hoang-kim.webp',
        'tram-huong': 'unbox-strip-tram-huong.webp',
      },
    },
    models3D: {
      giftBox: 'gift-box-son-son.glb',
      giftBoxEditions: {
        'son-son': 'gift-box-son-son.glb',
        'ngoc-bich': 'gift-box-ngoc-bich.glb',
        'hoang-kim': 'gift-box-hoang-kim.glb',
        'tram-huong': 'gift-box-tram-huong.glb',
      },
    },
  },
};
const presMod = loadTsModule('src/services/productPresentation.ts', { '@asset/assetRegistry': mockRegistry });
const sampleEd = {
  id: 'ngoc-bich',
  name: 'Ngọc Bích An Khang',
  itemCount: 8,
  imageClosed: 'concept-ngoc-bich.webp',
  imageStudioClosed: 'studio-closed-ngoc-bich.webp',
  imageOpened: 'opened-ngoc-bich.webp',
  unboxStrip: 'unbox-strip-ngoc-bich.webp',
};

const surfaces = [
  'hero-stage',
  'collection-spotlight',
  'collection-card',
  'chapter-04-unboxing',
  'closing-preview',
  'letter-receipt',
];
for (const s of surfaces) {
  const res = presMod.resolveProductPresentation(sampleEd, s);
  assert.equal(res.representation, 'model-render', `Surface ${s} must default to model-render`);
  assert.equal(res.primarySrc, 'studio-closed-ngoc-bich.webp', `Surface ${s} must resolve canonical studioClosed`);
  assert.equal(res.conceptArtworkSrc, 'concept-ngoc-bich.webp', `Original concept art must remain preserved`);
}
// Concept override allowed ONLY when explicitly requested on collection-spotlight
const explicitConcept = presMod.resolveProductPresentation(sampleEd, 'collection-spotlight', 'concept-artwork');
assert.equal(explicitConcept.representation, 'concept-artwork');
assert.equal(explicitConcept.primarySrc, 'concept-ngoc-bich.webp');
assert.ok(explicitConcept.disclosureLabelVi.includes('ý tưởng'), 'Concept override must carry explicit concept label');

// Hero stage MUST refuse concept-artwork override so interactive box never silently switches designs
const blockedOverride = presMod.resolveProductPresentation(sampleEd, 'hero-stage', 'concept-artwork');
assert.equal(blockedOverride.representation, 'model-render');

console.log(
  JSON.stringify(
    {
      status: 'STAGE_A_PRODUCT_COMPOSITION_UNIT_PASS',
      blenderFovDeg: Number(seatMod.BLENDER_PRODUCT_FOV_DEG.toFixed(4)),
      editionsCalibrated: 4,
      lruCapacity: 2,
      surfacesUnified: surfaces.length,
      seatReport,
    },
    null,
    2,
  ),
);
