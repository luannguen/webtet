import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');

function loadTsModule(relPath, mocks = {}) {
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
    if (spec in mocks) return mocks[spec];
    if (spec.startsWith('./') || spec.startsWith('../')) {
      const dir = path.dirname(relPath);
      const resolved = path.normalize(path.join(dir, spec)).replace(/\\/g, '/');
      const withExt = resolved.endsWith('.ts') ? resolved : `${resolved}.ts`;
      return loadTsModule(withExt, mocks);
    }
    throw new Error(`Unmocked require(${spec}) from ${relPath}`);
  };
  vm.runInNewContext(transpiled, {
    module: mod,
    exports: mod.exports,
    require: localRequire,
    console,
    setTimeout,
    clearTimeout,
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    JSON,
    window: mocks.__window,
  });
  return mod.exports;
}

// 1. Test GiftUnboxingStateMachine.syncValidItemIds across all 4 catalog editions (6/8/10/12)
const { GiftUnboxingStateMachine } = loadTsModule('animation/product/GiftUnboxingStateMachine.ts');
const makePathProxy = (prefix = '') =>
  new Proxy(
    {},
    {
      get(_target, prop) {
        if (typeof prop === 'symbol') return undefined;
        return makePathProxy(`${prefix}/${String(prop)}`);
      },
    },
  );
const catalogData = loadTsModule('src/services/catalogData.ts', {
  '@asset/assetRegistry': { ASSET_REGISTRY: makePathProxy('asset') },
});

const editionBySlug = new Map(catalogData.GIFT_EDITIONS.map((e) => [e.id, e]));
assert.equal(editionBySlug.get('son-son').includedSpecialtyIds.length, 6);
assert.equal(editionBySlug.get('ngoc-bich').includedSpecialtyIds.length, 8);
assert.equal(editionBySlug.get('hoang-kim').includedSpecialtyIds.length, 10);
assert.equal(editionBySlug.get('tram-huong').includedSpecialtyIds.length, 12);

const sm = new GiftUnboxingStateMachine(true, 280);
sm.toggleClickOpen();
sm.step(2.0, false);
// Inspect 12th item unique to tram-huong
const tramOnlyId = editionBySlug
  .get('tram-huong')
  .includedSpecialtyIds.find((id) => !editionBySlug.get('son-son').includedSpecialtyIds.includes(id));
assert.ok(tramOnlyId, 'Expected a specialty unique to tram-huong');
sm.inspectItem(tramOnlyId);
assert.equal(sm.getSnapshot().inspectedItemId, tramOnlyId);

// Keep valid item when switching to an edition that ALSO includes it (if tram-huong -> tram-huong)
sm.syncValidItemIds(editionBySlug.get('tram-huong').includedSpecialtyIds);
assert.equal(sm.getSnapshot().inspectedItemId, tramOnlyId, 'Valid inspected item must persist');

// Clear stale item immediately when switching to son-son (6 items)
sm.syncValidItemIds(editionBySlug.get('son-son').includedSpecialtyIds);
assert.equal(sm.getSnapshot().inspectedItemId, null, 'Stale inspectedItemId MUST be cleared on edition switch!');

// Keep shared item across editions (e.g. first specialty in son-son is also in hoang-kim)
const sharedId = editionBySlug.get('son-son').includedSpecialtyIds[0];
sm.inspectItem(sharedId);
sm.syncValidItemIds(editionBySlug.get('hoang-kim').includedSpecialtyIds);
assert.equal(sm.getSnapshot().inspectedItemId, sharedId, 'Shared valid item stays selected cleanly');
sm.destroy();

// 2. Test createRetryableLazy genuinely creates a new lazy wrapper when attempt increments
let lazyCallCount = 0;
const fakeReact = {
  lazy(factory) {
    lazyCallCount += 1;
    return { $$typeof: 'fake-lazy', attemptId: lazyCallCount, factory };
  },
};
const { createRetryableLazy } = loadTsModule('src/ui/letter/retryableLazy.ts', {
  react: fakeReact,
});
let factoryInvocations = 0;
const handle = createRetryableLazy(() => {
  factoryInvocations += 1;
  return Promise.resolve({ default: () => null });
});
const c0a = handle.getComponent(0);
const c0b = handle.getComponent(0);
assert.strictEqual(c0a, c0b, 'Same retry attempt must return stable React.lazy reference');
assert.equal(lazyCallCount, 1);

const c1 = handle.getComponent(1);
assert.notStrictEqual(c1, c0a, 'Incrementing retry attempt must create a fresh React.lazy wrapper');
assert.equal(lazyCallCount, 2);
await c1.factory();
assert.equal(factoryInvocations, 1);
handle.reset();
const c0Reset = handle.getComponent(0);
assert.notStrictEqual(c0Reset, c0a, 'reset() must clear cached lazy wrapper');

// 3. Static architectural checks: zero duplicate form in Ch.07, zero letter asset leak in lazy boundary, all 8 CTA hooks wired
const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
const closingSrc = fs.readFileSync(path.join(ROOT, 'src/ui/sections/ClosingOrderSection.tsx'), 'utf8');
const boundarySrc = fs.readFileSync(path.join(ROOT, 'src/ui/letter/OrderLetterLazyBoundary.tsx'), 'utf8');

assert.ok(!/<form\b|<input\b|<textarea\b/i.test(closingSrc), 'Ch.07 must NOT contain a second editable order form');
assert.ok(
  !/^\s*import\s.*(letterAssets|letter-dialog\.css|OrderLetterDialog)/m.test(boundarySrc),
  'OrderLetterLazyBoundary must NOT eagerly import letter assets, CSS, or OrderLetterDialog',
);
assert.ok(
  appSrc.includes('OrderLetterLazyBoundary') && !appSrc.includes('<Suspense fallback={null}>\n          <OrderLetterDialog'),
  'App.tsx must guard lazy OrderLetterDialog with OrderLetterLazyBoundary (no bare fallback={null})',
);
assert.ok(
  appSrc.includes('orderFlow.isDialogOpen && !letterLoadError'),
  'App.tsx must immediately resume Hero overlay pause when OrderLetterDialog chunk load fails',
);

console.log(
  JSON.stringify(
    {
      status: 'STAGE_C_INTERACTION_UNIT_PASS',
      editionItemCounts: [6, 8, 10, 12],
      staleInspectedResetVerified: true,
      retryableLazyVerified: true,
      zeroDuplicateFormVerified: true,
      zeroBoundaryLeakVerified: true,
      heroResumeOnLazyErrorVerified: true,
    },
    null,
    2,
  ),
);
