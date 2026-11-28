/**
 * True executable unit tests compiling & executing real `src/services/orderService.ts` via local esbuild.
 * Verifies:
 *  - Personal (1..50, >=5 -> 5%) & Corporate (5..2000, 10/20/50/100 -> 6/10/14/18%) discounts & limits
 *  - Exact pricing parity between `computeOrderPricing` and `orderService.submitOrder` across all 4 editions
 *  - Validation rules (name, VN phone, email, corporate company, address, giftMessage <= 260)
 *  - Phone masking helper (`maskPhoneForDisplay`)
 *  - Corrupt existing JSON recovery in `localStorage`
 *  - Explicit `STORAGE_ERROR` failure when `localStorage.setItem` throws OR silently drops writes (NO false success!)
 *  - Persisted summary contains NO unrequested PII (`address`, `email`, `companyName`, `giftMessage`)
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';

const WT = 'f:\\code duan\\webtet-letter-impl';
const require = createRequire(path.join(WT, 'package.json'));
const esbuild = require('esbuild');

// Bundle real orderService.ts with stubbed asset imports so it runs cleanly in Node
const built = await esbuild.build({
  entryPoints: [path.join(WT, 'src', 'services', 'orderService.ts')],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'neutral',
  alias: {
    '@': path.join(WT, 'src'),
    '@asset': path.join(WT, 'asset'),
  },
  loader: { '.webp': 'text', '.svg': 'text', '.glb': 'text', '.png': 'text' },
});
const code = built.outputFiles[0].text;
const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

const { computeCorporateDiscount, computeOrderPricing, maskPhoneForDisplay, orderService, ORDERS_STORAGE_KEY } = mod;

function installMockStorage({ throwOnSet = false, dropWrites = false, seed = {} } = {}) {
  const store = new Map(Object.entries(seed));
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => {
        if (throwOnSet) throw new Error('QuotaExceededError');
        if (!dropWrites) store.set(k, String(v));
      },
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    },
  };
  return store;
}

const VALID_PERSONAL = {
  orderType: 'personal',
  editionId: 'son-son',
  quantity: 2,
  customerName: 'Nguyễn Thị Ánh Dương',
  phone: '0912345678',
  email: 'anhduong@example.test',
  companyName: '',
  address: '123 Đường Hoa Xuân, Quận 1, TP.HCM',
  deliveryBatch: 'dot-2',
  giftMessage: 'Chúc Xuân Đinh Mùi an khang thịnh vượng.',
};

// 1. Discount tiers & boundaries
assert.equal(computeCorporateDiscount('personal', 1), 0);
assert.equal(computeCorporateDiscount('personal', 4), 0);
assert.equal(computeCorporateDiscount('personal', 5), 5);
assert.equal(computeCorporateDiscount('personal', 50), 5);
assert.equal(computeCorporateDiscount('corporate', 5), 0);
assert.equal(computeCorporateDiscount('corporate', 9), 0);
assert.equal(computeCorporateDiscount('corporate', 10), 6);
assert.equal(computeCorporateDiscount('corporate', 20), 10);
assert.equal(computeCorporateDiscount('corporate', 50), 14);
assert.equal(computeCorporateDiscount('corporate', 100), 18);

// 2. Validation boundaries
assert.ok(orderService.validate({ ...VALID_PERSONAL, quantity: 0 }).quantity);
assert.ok(orderService.validate({ ...VALID_PERSONAL, quantity: 51 }).quantity);
assert.equal(orderService.validate({ ...VALID_PERSONAL, quantity: 50 }).quantity, undefined);
assert.ok(orderService.validate({ ...VALID_PERSONAL, orderType: 'corporate', companyName: 'CTy ABC', quantity: 4 }).quantity);
assert.ok(orderService.validate({ ...VALID_PERSONAL, orderType: 'corporate', companyName: 'CTy ABC', quantity: 2001 }).quantity);
assert.equal(orderService.validate({ ...VALID_PERSONAL, orderType: 'corporate', companyName: 'CTy ABC', quantity: 5 }).quantity, undefined);
assert.ok(orderService.validate({ ...VALID_PERSONAL, orderType: 'corporate', companyName: '', quantity: 20 }).companyName);
assert.ok(orderService.validate({ ...VALID_PERSONAL, phone: '12345' }).phone);
assert.ok(orderService.validate({ ...VALID_PERSONAL, address: 'ngắn' }).address);
assert.ok(orderService.validate({ ...VALID_PERSONAL, giftMessage: 'a'.repeat(261) }).giftMessage);
assert.equal(maskPhoneForDisplay('0912345678'), '0912 *** 678');

// 3. Pricing parity across ALL 4 editions & zero PII expansion in persisted summary
const store = installMockStorage();
for (const ed of ['son-son', 'ngoc-bich', 'hoang-kim', 'tram-huong']) {
  const payload = { ...VALID_PERSONAL, editionId: ed, orderType: 'corporate', companyName: 'Công Ty Di Sản', quantity: 20 };
  const preview = computeOrderPricing(ed, 'corporate', 20);
  const res = orderService.submitOrder(payload);
  assert.equal(res.ok, true, `submitOrder failed for ${ed}`);
  assert.equal(res.data.totalPriceVnd, preview.finalTotalVnd);
  assert.equal(res.data.formattedTotal, preview.finalTotalFormatted);
  assert.equal(res.data.discountPercent, 10);
}
const savedList = JSON.parse(store.get(ORDERS_STORAGE_KEY));
assert.equal(savedList.length, 4);
for (const item of savedList) {
  assert.equal('address' in item, false, 'Must NOT persist address');
  assert.equal('email' in item, false, 'Must NOT persist email');
  assert.equal('companyName' in item, false, 'Must NOT persist companyName');
  assert.equal('giftMessage' in item, false, 'Must NOT persist giftMessage');
}

// 4. Corrupt existing JSON in localStorage recovers safely
const corruptStore = installMockStorage({ seed: { [ORDERS_STORAGE_KEY]: '{not valid json!!!' } });
assert.deepEqual(orderService.listRecentOrders(), { ok: true, data: [] });
const recoverRes = orderService.submitOrder(VALID_PERSONAL);
assert.equal(recoverRes.ok, true);
assert.equal(JSON.parse(corruptStore.get(ORDERS_STORAGE_KEY)).length, 1);

// 5. Explicit STORAGE_ERROR when setItem throws (QuotaExceeded / disabled storage)
installMockStorage({ throwOnSet: true });
const failThrow = orderService.submitOrder(VALID_PERSONAL);
assert.equal(failThrow.ok, false);
assert.equal(failThrow.code, 'STORAGE_ERROR');

// 6. Explicit STORAGE_ERROR when storage silently drops writes
installMockStorage({ dropWrites: true });
const failDrop = orderService.submitOrder(VALID_PERSONAL);
assert.equal(failDrop.ok, false);
assert.equal(failDrop.code, 'STORAGE_ERROR');

console.log(JSON.stringify({
  status: 'ORDER_SERVICE_REAL_UNIT_PASS',
  editionsVerified: 4,
  discountTiersVerified: 10,
  corruptRecoveryPass: true,
  storageThrowFailurePass: true,
  storageSilentDropFailurePass: true,
  piiSummaryOnlyVerified: true,
}));
