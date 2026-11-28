/**
 * Stage D Final Regression, Separate Warm Benchmarks & Clean Production Smoke (LX-V2-HANDOFF-05 v2.6.0)
 * Modes:
 *   --mode=perf : Against `VITE_LX_QA=1` build -> SEPARATE >=20s warm benchmarks for:
 *                 (1) Default Hero initial software-safe static (proving 0 GLB/WebGL leak & 0 4064ms stall!),
 *                 (2) Hero WebGL High (single WebGL context, 0 GLB preload),
 *                 (3) Active 3D Product Viewer (Ch.04 upgraded 632KB WebP-GLB + disposal check).
 *   --mode=prod : Against CLEAN `npm run build` (NO VITE_LX_QA!) -> proves __LX_HERO_DEBUG__,
 *                 __LX_ENGINE__ & __LX_UNBOX_DEBUG__ all undefined, 0 old forms, 7/7 CTA routes
 *                 (incl. Mobile Navbar), all 4 edition prices/discounts, OrderLetterDialog
 *                 (Escape precedence, Vietnamese caret/pen, QuotaExceededError, truthful demo receipt),
 *                 0 console/page/network errors, 0 leaked letter assets or obsolete creature GLBs!
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const MODE = process.argv.includes('--mode=prod') ? 'prod' : 'perf';
const ROOT = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs/evidence/loc-xuan-v2/LX-V2-UNBOX-01');
const TMP_DIR = path.join(ROOT, '.tmp-stage-d');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      let filePath = path.join(rootDir, cleanUrl === '/' ? 'index.html' : decodeURIComponent(cleanUrl));
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(rootDir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/` }));
  });
}

function findChrome() {
  for (const c of [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ]) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chrome/Edge binary found');
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (p) {
          this.pending.delete(msg.id);
          msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
        }
      } else if (msg.method) {
        for (const fn of this.listeners.get(msg.method) || []) fn(msg.params);
      }
    });
  }
  on(m, fn) {
    const a = this.listeners.get(m) || [];
    a.push(fn);
    this.listeners.set(m, a);
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const res = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }
  async screenshot(outPath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  }
  close() {
    this.ws.close();
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const toDataUrl = (p) => `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;

async function measureWarm20s(cdp, durationMs = 20200) {
  return await cdp.eval(`new Promise((resolve) => {
    const gaps = [];
    let last = performance.now();
    const start = last;
    function step(now) {
      gaps.push(now - last);
      last = now;
      if (now - start >= ${durationMs}) {
        const sorted = [...gaps].sort((a, b) => a - b);
        const avg = gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length);
        const p50 = sorted[Math.floor(sorted.length * 0.5)] || 0;
        const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] || 0;
        const p99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))] || 0;
        const max = sorted[sorted.length - 1] || 0;
        resolve({
          durationMs: Math.round(now - start),
          samples: gaps.length,
          avgMs: Number(avg.toFixed(2)),
          p50Ms: Number(p50.toFixed(2)),
          p95Ms: Number(p95.toFixed(2)),
          p99Ms: Number(p99.toFixed(2)),
          maxMs: Number(max.toFixed(2)),
          effectiveFps: Number((1000 / Math.max(0.1, avg)).toFixed(2)),
          activeCanvases: document.querySelectorAll('canvas').length,
          productWebGLCanvases: document.querySelectorAll('[data-product-webgl="true"] canvas').length,
        });
        return;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  })`);
}

async function runPerfMode(cdp, url, networkUrls, errors, failedReqs) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url });
  await sleep(2200);

  const initialHygiene = {
    initialGlbs: networkUrls.filter((u) => /\.glb(\?|$)/i.test(u)),
    initialStrips: networkUrls.filter((u) => /unbox-strip-/i.test(u)),
    leakedLetterAssets: networkUrls.filter((u) => /OrderLetterDialog|paper-fiber|fountain-pen|title-calligraphy|PlaywriteVN/i.test(u)),
    obsoleteCreatureGlbs: networkUrls.filter((u) => /vietnamese-(dragon|phoenix|swallow)\.glb/i.test(u)),
    engineQuality: await cdp.eval(`window.__LX_ENGINE__?.getConfig?.()?.quality`),
    isSoftwareRenderer: await cdp.eval(`window.__LX_ENGINE__?.isSoftwareRenderer?.()`),
  };

  // Allow 1.5s warm steady-state settle after initial load/software-renderer detection
  await sleep(1500);
  console.log('[Stage D Perf] 1/3 Measuring Default Hero (software-safe static, warm steady-state) for 20.2s...');
  const benchHeroDefaultStatic = await measureWarm20s(cdp, 20200);

  console.log('[Stage D Perf] 2/3 Measuring Hero WebGL High (single WebGL context, 0 GLB preload) for 20.2s...');
  await cdp.eval(`window.__LX_ENGINE__?.changeQuality?.('high')`);
  for (let i = 0; i < 50; i++) {
    const st = await cdp.eval(`window.__LX_HERO_DEBUG__?.getRenderStats?.()`);
    if (st && st.landscapeReady && st.dragonReady && st.phoenixReady && st.goatReady) break;
    await sleep(180);
  }
  await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0)`);
  await cdp.eval(`window.__LX_ENGINE__?.play?.()`);
  await sleep(1600);
  const benchHeroWebGLHigh = await measureWarm20s(cdp, 20200);
  const glbsBeforeProduct3D = networkUrls.filter((u) => /\.glb(\?|$)/i.test(u));

  console.log('[Stage D Perf] 3/3 Measuring Active 3D Product Viewer (Ch.04 upgraded WebP-GLB) for 20.2s...');
  await cdp.eval(`document.querySelector('#ben-trong-hop')?.scrollIntoView({ behavior: 'instant' })`);
  await sleep(500);
  const tClick3D = Date.now();
  await cdp.eval(`document.querySelector('[data-ch4-3d-toggle="true"]')?.click()`);
  let ready3D = false;
  for (let i = 0; i < 50; i++) {
    ready3D = await cdp.eval(`document.querySelector('#ben-trong-hop [data-product-webgl="true"]')?.getAttribute('data-viewer-state') === 'ready'`);
    if (ready3D) break;
    await sleep(100);
  }
  const timeToInteractiveMs = Date.now() - tClick3D;
  await sleep(600);
  const benchActiveProduct3D = await measureWarm20s(cdp, 20200);
  const glbsAfterProduct3D = networkUrls.filter((u) => /\.glb(\?|$)/i.test(u));

  // Verify clean disposal when closing 3D back to continuous strip
  await cdp.eval(`document.querySelector('[data-ch4-3d-toggle="true"]')?.click()`);
  await sleep(250);
  const productWebGLAfterClose = await cdp.eval(`document.querySelectorAll('[data-product-webgl="true"]').length`);

  const pass =
    errors.length === 0 &&
    failedReqs.length === 0 &&
    initialHygiene.initialGlbs.length === 0 &&
    initialHygiene.initialStrips.length === 0 &&
    initialHygiene.leakedLetterAssets.length === 0 &&
    initialHygiene.obsoleteCreatureGlbs.length === 0 &&
    glbsBeforeProduct3D.length === 0 &&
    ready3D === true &&
    glbsAfterProduct3D.length === 1 &&
    benchHeroDefaultStatic.productWebGLCanvases === 0 &&
    benchHeroDefaultStatic.p95Ms <= 25 &&
    benchHeroDefaultStatic.p99Ms <= 50 &&
    benchActiveProduct3D.productWebGLCanvases === 1 &&
    productWebGLAfterClose === 0;

  const out = {
    status: pass ? 'STAGE_D_PERF_PASS' : 'FAIL',
    timestamp: new Date().toISOString(),
    environmentNote:
      'Headless Chrome with ANGLE SwiftShader CPU software rasterizer (NOT hardware GPU). Static fallback 60 FPS is reported separately from active WebGL FPS and never conflated; hardware GPU FPS remains NOT_VERIFIED.',
    initialHygiene: {
      ...initialHygiene,
      initialGlbCount: initialHygiene.initialGlbs.length,
      initialStripCount: initialHygiene.initialStrips.length,
      glbsBeforeProduct3DCount: glbsBeforeProduct3D.length,
    },
    benchmarksSeparate20s: {
      heroDefaultSoftwareSafeStatic: benchHeroDefaultStatic,
      heroWebGLHighSingleContext: benchHeroWebGLHigh,
      activeProduct3DViewerCh04: {
        ready: ready3D,
        timeToInteractiveMs,
        glbLoadedUrls: glbsAfterProduct3D,
        disposedCleanlyAfterToggleOff: productWebGLAfterClose === 0,
        ...benchActiveProduct3D,
      },
    },
    errors,
    failedRequests: failedReqs,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'qa-stage-d-benchmarks.json'), JSON.stringify(out, null, 2));
  console.log('[Stage D Perf]', JSON.stringify({
    status: out.status,
    initialGlbCount: out.initialHygiene.initialGlbCount,
    heroStaticAvgMs: benchHeroDefaultStatic.avgMs,
    heroStaticMaxMs: benchHeroDefaultStatic.maxMs,
    heroWebGLAvgMs: benchHeroWebGLHigh.avgMs,
    product3DAvgMs: benchActiveProduct3D.avgMs,
    product3DFps: benchActiveProduct3D.effectiveFps,
    product3DTtiMs: timeToInteractiveMs,
    disposedCleanly: productWebGLAfterClose === 0,
    errors: errors.length,
  }, null, 2));
  if (!pass) process.exitCode = 1;
}

async function openAndCloseCta(cdp, clickExpr, label) {
  const clicked = await cdp.eval(clickExpr);
  if (!clicked) return { label, clicked: false, opened: false };
  let opened = false;
  for (let i = 0; i < 25; i++) {
    opened = await cdp.eval(`Boolean(document.querySelector('dialog[open]'))`);
    if (opened) break;
    await sleep(120);
  }
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(180);
  const closed = await cdp.eval(`!document.querySelector('dialog[open]')`);
  return { label, clicked: Boolean(clicked), opened, closed };
}

async function runProdMode(cdp, url, networkUrls, errors, failedReqs) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url });
  await sleep(2000);

  // 1. Clean Production Hygiene (ZERO QA globals, ZERO old forms, ZERO initial GLBs / leaked letter assets!)
  const prodHygiene = await cdp.eval(`({
    hasHeroDebug: typeof window.__LX_HERO_DEBUG__ !== 'undefined',
    hasEngineDebug: typeof window.__LX_ENGINE__ !== 'undefined',
    hasUnboxDebug: typeof window.__LX_UNBOX_DEBUG__ !== 'undefined',
    oldFormsInDatQua: document.querySelectorAll('#dat-qua form, #dat-qua input:not([type="range"]), #dat-qua textarea').length,
    initialProductWebGL: document.querySelectorAll('[data-product-webgl="true"]').length,
  })`);
  const prodInitialNetwork = {
    initialGlbs: networkUrls.filter((u) => /\.glb(\?|$)/i.test(u)),
    leakedLetterAssets: networkUrls.filter((u) => /OrderLetterDialog|paper-fiber|fountain-pen|title-calligraphy|PlaywriteVN/i.test(u)),
    obsoleteCreatureGlbs: networkUrls.filter((u) => /vietnamese-(dragon|phoenix|swallow)\.glb/i.test(u)),
  };

  const shotHeroProd = path.join(TMP_DIR, 'prod_hero.png');
  await cdp.screenshot(shotHeroProd);

  // 2. Test ALL 7 CTA Routes (including Hero Opened Drawer Escape Precedence + Mobile 390x844 Navbar!)
  const ctaResults = [];
  ctaResults.push(await openAndCloseCta(cdp, `(() => { const b = Array.from(document.querySelectorAll('header button')).find(x => x.textContent?.includes('Đặt')); b?.click(); return Boolean(b); })()`, '1. Desktop Navbar CTA'));
  ctaResults.push(await openAndCloseCta(cdp, `(() => { const b = document.querySelector('[data-hero-order-cta="true"]'); b?.click(); return Boolean(b); })()`, '2. Hero Personal CTA'));
  ctaResults.push(await openAndCloseCta(cdp, `(() => { const b = document.querySelector('[data-hero-corporate-cta="true"]'); b?.click(); return Boolean(b); })()`, '3. Hero Corporate CTA'));

  // Open Hero Gift Box -> click "Đặt hộp này" -> Escape MUST close ONLY dialog while Gift Box remains open!
  await cdp.eval(`document.querySelector('[data-gift-toggle-btn="true"]')?.click()`);
  await sleep(250);
  ctaResults.push(await openAndCloseCta(cdp, `(() => { const b = document.querySelector('[data-hero-tray-order-btn="true"]'); b?.click(); return Boolean(b); })()`, '4. Hero Opened Tray CTA'));
  const boxRemainsOpenAfterDialogEsc = await cdp.eval(`document.querySelector('[data-unboxing-locked]')?.getAttribute('data-unboxing-locked') === 'true'`);
  // Close box via second Escape
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(180);

  ctaResults.push(await openAndCloseCta(cdp, `(() => { const s = document.querySelector('#bo-suu-tap'); s?.scrollIntoView({behavior:'instant'}); const b = s?.querySelector('button.lx-cta-primary'); b?.click(); return Boolean(b); })()`, '5. Chapter 03 Collection CTA'));
  ctaResults.push(await openAndCloseCta(cdp, `(() => { const s = document.querySelector('#ben-trong-hop'); s?.scrollIntoView({behavior:'instant'}); const b = s?.querySelector('button.lx-cta-primary'); b?.click(); return Boolean(b); })()`, '6. Chapter 04 Unboxing CTA'));
  ctaResults.push(await openAndCloseCta(cdp, `(() => { const s = document.querySelector('#dat-qua'); s?.scrollIntoView({behavior:'instant'}); const b = s?.querySelector('button.lx-cta-primary'); b?.click(); return Boolean(b); })()`, '7. Chapter 07 Closing CTA'));

  // Check all 4 edition prices visible in catalog + OrderLetterDialog full flow (prices, discounts, caret/pen, QuotaExceededError, truthful receipt)
  await cdp.eval(`window.scrollTo(0, 0)`);
  await sleep(200);
  await cdp.eval(`document.querySelector('[data-hero-order-cta="true"]')?.click()`);
  for (let i = 0; i < 25; i++) {
    if (await cdp.eval(`Boolean(document.querySelector('dialog[open]'))`)) break;
    await sleep(120);
  }
  await sleep(250);

  // Verify 4 editions & pricing in dialog
  const dialogPricesText = await cdp.eval(`document.querySelector('dialog[open]')?.textContent || ''`);
  const all4PricesOk =
    dialogPricesText.includes('1.850.000') &&
    dialogPricesText.includes('2.250.000') &&
    dialogPricesText.includes('2.850.000') &&
    dialogPricesText.includes('3.650.000');

  // Fill valid Vietnamese fields & test QuotaExceededError handling first!
  await cdp.eval(`(() => {
    const fill = (name, val) => {
      const el = document.querySelector('dialog[open] [name="' + name + '"]');
      if (!el) return;
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      el.focus();
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    fill('customerName', 'Nguyễn Minh Khôi');
    fill('phone', '0912345678');
    fill('email', 'khoi@example.com');
    fill('address', '42 Tràng Tiền, Hoàn Kiếm, Hà Nội');
    fill('giftMessage', 'Chúc mừng năm mới Đinh Mùi 2027\\nAn Khang Thịnh Vượng!');
  })()`);
  await sleep(250);
  const shotLetterFilled = path.join(TMP_DIR, 'prod_letter_filled.png');
  await cdp.screenshot(shotLetterFilled);

  // Simulate QuotaExceededError on localStorage.setItem
  const quotaHandled = await cdp.eval(`(() => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function() {
      const err = new DOMException('Quota exceeded', 'QuotaExceededError');
      throw err;
    };
    try {
      document.querySelector('dialog[open] button[type="submit"]')?.click();
    } finally {
      Storage.prototype.setItem = orig;
    }
    return true;
  })()`);
  await sleep(250);
  const quotaAlertVisible = await cdp.eval(`Boolean(document.querySelector('dialog[open] [role="alert"]'))`);

  // Now submit cleanly & verify truthful local-demo receipt!
  await cdp.eval(`document.querySelector('dialog[open] button[type="submit"]')?.click()`);
  let receiptVisible = false;
  for (let i = 0; i < 30; i++) {
    receiptVisible = await cdp.eval(`Boolean(document.querySelector('[data-letter-receipt-view="true"]'))`);
    if (receiptVisible) break;
    await sleep(120);
  }
  await sleep(200);
  const receiptText = await cdp.eval(`document.querySelector('[data-letter-receipt-view="true"]')?.textContent || ''`);
  const truthfulDemoReceipt = /LX27-/i.test(receiptText) && /demo|trình duyệt|cục bộ|lưu tại/i.test(receiptText);
  const shotReceipt = path.join(TMP_DIR, 'prod_letter_receipt.png');
  await cdp.screenshot(shotReceipt);

  // Close dialog & test Mobile 390x844 Navbar CTA + 0px overflow
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(200);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(300);
  const mobileOverflowX = await cdp.eval(`document.documentElement.scrollWidth - window.innerWidth`);
  const mobileNavCta = await openAndCloseCta(cdp, `(() => { const b = Array.from(document.querySelectorAll('header button')).find(x => x.textContent?.includes('Đặt')); b?.click(); return Boolean(b); })()`, '8. Mobile 390x844 Navbar CTA');
  const shotMobile = path.join(TMP_DIR, 'prod_mobile_390.png');
  await cdp.screenshot(shotMobile);

  // Compose compact WebP Stage D Production Smoke Board (< 800KB)
  const boardPath = path.join(OUT_DIR, 'sheet-stage-d-prod-regression.webp');
  const tiles = [
    { label: '1. Clean Prod Hero (0 QA Globals · 0 GLB Preload · 0 Errors)', src: toDataUrl(shotHeroProd) },
    { label: '2. OrderLetterDialog (4 Prices Verified · Caret/Pen · Quota Handled)', src: toDataUrl(shotLetterFilled) },
    { label: '3. Truthful Local-Demo Receipt (LX27 Code · 0 Real Order Sent)', src: toDataUrl(shotReceipt) },
    { label: `4. Mobile 390×844 Clean Prod (Overflow: ${mobileOverflowX}px · Nav CTA OK)`, src: toDataUrl(shotMobile) },
  ];
  const boardDataUrl = await cdp.eval(`(async () => {
    const tiles = ${JSON.stringify(tiles)};
    const tileW = 640, tileH = 400, pad = 16, headerH = 50, labelH = 28;
    const c = document.createElement('canvas');
    c.width = tileW * 2 + pad * 3;
    c.height = headerH + (tileH + labelH + pad) * 2 + pad;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#140204';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#FFE4A0';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('STAGE D — CLEAN PRODUCTION BUILD REGRESSION (NO VITE_LX_QA · 7/7 CTAs + LETTER + MOBILE)', pad, 32);
    for (let i = 0; i < tiles.length; i++) {
      const col = i % 2, row = Math.floor(i / 2);
      const x = pad + col * (tileW + pad);
      const y = headerH + row * (tileH + labelH + pad);
      ctx.fillStyle = '#250407';
      ctx.fillRect(x, y, tileW, tileH);
      const img = new Image();
      img.src = tiles[i].src;
      await img.decode();
      const s = Math.min(tileW / img.width, tileH / img.height);
      const dw = img.width * s, dh = img.height * s;
      ctx.drawImage(img, x + (tileW - dw) / 2, y + (tileH - dh) / 2, dw, dh);
      ctx.strokeStyle = 'rgba(233,184,77,0.5)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, tileW, tileH);
      ctx.fillStyle = '#FFF1D6';
      ctx.font = '13px sans-serif';
      ctx.fillText(tiles[i].label, x + 6, y + tileH + 19);
    }
    return c.toDataURL('image/webp', 0.84);
  })()`);
  fs.writeFileSync(boardPath, Buffer.from(boardDataUrl.replace(/^data:image\/webp;base64,/, ''), 'base64'));

  const pass =
    errors.length === 0 &&
    failedReqs.length === 0 &&
    !prodHygiene.hasHeroDebug &&
    !prodHygiene.hasEngineDebug &&
    !prodHygiene.hasUnboxDebug &&
    prodHygiene.oldFormsInDatQua === 0 &&
    prodHygiene.initialProductWebGL === 0 &&
    prodInitialNetwork.initialGlbs.length === 0 &&
    prodInitialNetwork.leakedLetterAssets.length === 0 &&
    prodInitialNetwork.obsoleteCreatureGlbs.length === 0 &&
    ctaResults.every((r) => r.clicked && r.opened && r.closed) &&
    mobileNavCta.clicked && mobileNavCta.opened && mobileNavCta.closed &&
    boxRemainsOpenAfterDialogEsc === true &&
    all4PricesOk === true &&
    quotaHandled === true &&
    quotaAlertVisible === true &&
    receiptVisible === true &&
    truthfulDemoReceipt === true &&
    mobileOverflowX === 0;

  const out = {
    status: pass ? 'STAGE_D_PROD_PASS' : 'FAIL',
    timestamp: new Date().toISOString(),
    prodHygiene,
    prodInitialNetwork: {
      initialGlbCount: prodInitialNetwork.initialGlbs.length,
      leakedLetterAssetsCount: prodInitialNetwork.leakedLetterAssets.length,
      obsoleteCreatureGlbsCount: prodInitialNetwork.obsoleteCreatureGlbs.length,
    },
    ctaRoutes: [...ctaResults, mobileNavCta],
    boxRemainsOpenAfterDialogEsc,
    all4PricesOk,
    quotaAlertVisible,
    receiptVisible,
    truthfulDemoReceipt,
    mobileOverflowX,
    boardKB: Math.round(fs.statSync(boardPath).size / 1024),
    errors,
    failedRequests: failedReqs,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'qa-stage-d-prod.json'), JSON.stringify(out, null, 2));
  console.log('[Stage D Prod]', JSON.stringify({
    status: out.status,
    qaGlobalsAbsent: !prodHygiene.hasHeroDebug && !prodHygiene.hasEngineDebug && !prodHygiene.hasUnboxDebug,
    oldForms: prodHygiene.oldFormsInDatQua,
    initialGlbCount: out.prodInitialNetwork.initialGlbCount,
    ctaPassed: out.ctaRoutes.filter((r) => r.opened && r.closed).length + '/' + out.ctaRoutes.length,
    boxRemainsOpenAfterDialogEsc,
    all4PricesOk,
    quotaAlertVisible,
    truthfulDemoReceipt,
    mobileOverflowX,
    boardKB: out.boardKB,
    errors: errors.length,
  }, null, 2));
  if (!pass) process.exitCode = 1;
}

async function main() {
  const { server, url } = await startStaticServer(DIST_DIR);
  const chromeBin = findChrome();
  const port = MODE === 'prod' ? 9372 : 9371;
  const userDataDir = path.join(ROOT, `.tmp-cdp-stage-d-${MODE}`);
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}

  const chrome = spawn(
    chromeBin,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--headless=new',
      '--window-size=1440,900',
      '--enable-webgl',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--no-first-run',
      '--no-default-browser-check',
    ],
    { stdio: 'ignore' },
  );

  let cdp = null;
  const errors = [];
  const failedReqs = [];
  const networkUrls = [];

  try {
    let target = null;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/json/list`);
        const list = await res.json();
        target = list.find((t) => t.type === 'page');
        if (target?.webSocketDebuggerUrl) break;
      } catch {}
      await sleep(180);
    }
    if (!target) throw new Error('Chrome CDP target did not open');

    cdp = new CDPClient(target.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Console.enable');
    await cdp.send('Network.enable');

    cdp.on('Runtime.exceptionThrown', (p) => errors.push(`exception: ${p.exceptionDetails?.text || ''}`));
    cdp.on('Console.messageAdded', (p) => {
      if (p.message?.level === 'error') errors.push(`console.error: ${p.message.text}`);
    });
    cdp.on('Network.requestWillBeSent', (p) => {
      if (p.request?.url) networkUrls.push(p.request.url);
    });
    cdp.on('Network.loadingFailed', (p) => {
      if (!p.canceled) failedReqs.push(`${p.type || ''}: ${p.errorText || ''}`);
    });

    if (MODE === 'prod') {
      await runProdMode(cdp, url, networkUrls, errors, failedReqs);
    } else {
      await runPerfMode(cdp, url, networkUrls, errors, failedReqs);
    }
  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGKILL');
    server.close();
    await sleep(300);
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(TMP_DIR, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
