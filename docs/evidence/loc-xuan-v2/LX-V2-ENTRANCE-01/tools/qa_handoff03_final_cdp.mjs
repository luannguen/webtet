import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const OUT = path.resolve('f:\\code duan\\web tet\\.staging\\lx-v2\\handoff-03\\stage-e\\cdp');
fs.mkdirSync(OUT, { recursive: true });

const PORT = 4201;
const CDP_PORT = 9261;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const preview = spawn(
  process.execPath,
  [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
  { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] },
);

const waitServer = async () => {
  for (let i = 0; i < 60; i++) {
    try {
      await new Promise((res, rej) => {
        const req = http.get(`http://127.0.0.1:${PORT}/`, (r) => {
          r.resume();
          res();
        });
        req.on('error', rej);
      });
      return;
    } catch {
      await sleep(200);
    }
  }
  throw new Error('preview timeout');
};

const userData = path.join(OUT, '_chrome_profile');
fs.rmSync(userData, { recursive: true, force: true });
const chrome = spawn(
  CHROME,
  [
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${userData}`,
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--window-size=1440,900',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const getJson = (url) =>
  new Promise((res, rej) => {
    http
      .get(url, (r) => {
        let b = '';
        r.on('data', (c) => (b += c));
        r.on('end', () => res(JSON.parse(b)));
      })
      .on('error', rej);
  });

const waitCdp = async () => {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await getJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
      const page = list.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('CDP timeout');
};

let ws;
try {
  await waitServer();
  const wsUrl = await waitCdp();
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });

  let seq = 0;
  const pending = new Map();
  const initialRequests = [];
  const allRequests = [];
  let recordingInitial = true;

  const report = {
    stage: 'LX-V2-ENTRANCE-01 + HANDOFF-03-FINAL',
    consoleErrors: [],
    pageExceptions: [],
    failedRequests: [],
  };

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      report.consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      report.pageExceptions.push(msg.params.exceptionDetails.text);
    } else if (msg.method === 'Network.loadingFailed' && !msg.params.canceled) {
      report.failedRequests.push(`${msg.params.errorText}`);
    } else if (msg.method === 'Network.requestWillBeSent') {
      const url = msg.params.request.url;
      allRequests.push(url);
      if (recordingInitial) initialRequests.push(url);
    }
  };

  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++seq;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evalJS = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const snap = async (filename) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, filename), Buffer.from(data, 'base64'));
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await sleep(300);
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(4200);

  // 1. Check initial Hero lazy-load hygiene & live auto-entrance start
  recordingInitial = false;
  const leakedLetterAssets = initialRequests.filter((u) =>
    /PlaywriteVN|OrderLetterDialog|fountain-pen-nib|title-calligraphy|paper-fiber-tile|envelope-/i.test(u),
  );
  const obsoleteCreatureGlbs = initialRequests.filter((u) =>
    /vietnamese-dragon|vietnamese-phoenix/i.test(u),
  );
  const initialEntrance = await evalJS(`window.__LX_HERO_DEBUG__?.getEntranceState?.()`);

  // 2. Deterministic 0..8s Entrance Keyframe & GIF Capture
  await evalJS(`window.__LX_ENGINE__?.pause?.();`);
  const gifTimes = [0.0, 0.4, 0.8, 1.3, 1.8, 2.1, 2.6, 3.2, 3.8, 4.5, 5.2, 5.9, 6.5, 7.2, 8.0, 9.2];
  const keyframes = [];
  for (let i = 0; i < gifTimes.length; i++) {
    const t = gifTimes[i];
    const info = await evalJS(`(() => {
      window.__LX_ENGINE__?.seek?.(${t});
      return window.__LX_HERO_DEBUG__?.seekEntrance?.(${t});
    })()`);
    await sleep(90);
    await snap(`ent_${String(i).padStart(2, '0')}.png`);
    keyframes.push({ t, ...info });
  }

  // Also capture exact mandatory report keyframes: 0.6, 1.8, 2.0, 3.0, 4.5, 6.5, 8.0s
  const keyMarkers = [0.6, 1.8, 2.0, 3.0, 4.5, 6.5, 8.0];
  const keyTelemetry = [];
  for (const t of keyMarkers) {
    const info = await evalJS(`(() => {
      window.__LX_ENGINE__?.seek?.(${t});
      return window.__LX_HERO_DEBUG__?.seekEntrance?.(${t});
    })()`);
    await sleep(90);
    await snap(`key_t${String(t).replace('.', '_')}.png`);
    keyTelemetry.push({ t, state: info.state, dragonScale: info.targets.dragonScale, phoenixScale: info.targets.phoenixScale, goatPitchDeg: info.goat.headPitchDeg, goatMode: info.goat.gazeMode, hooves: info.goat.hoovesCss });
  }

  // Verify 0.00px hoof lock across ALL entrance keyframes!
  const baseHooves = keyTelemetry[0].hooves;
  let maxEntranceHoofShiftPx = 0;
  for (const k of keyTelemetry) {
    for (const hk of ['frontFar', 'frontNear', 'hindFar', 'hindNear']) {
      const d = Math.hypot(k.hooves[hk].x - baseHooves[hk].x, k.hooves[hk].y - baseHooves[hk].y);
      if (d > maxEntranceHoofShiftPx) maxEntranceHoofShiftPx = d;
    }
  }

  // 3. Verify 30s timeline wrap & effects toggle NEVER repeat Entrance!
  await evalJS(`(() => {
    window.__LX_ENGINE__?.seek?.(30.4);
    window.__LX_ENGINE__?.changeQuality?.('static');
    window.__LX_ENGINE__?.changeQuality?.('high');
    window.__LX_ENGINE__?.seek?.(31.0);
  })()`);
  await sleep(250);
  const after30sWrap = await evalJS(`window.__LX_HERO_DEBUG__?.getEntranceState?.()`);

  // 4. Stage telemetry & WebGL hardware/software backend string
  const stageMetrics = await evalJS(`(() => {
    const hero = document.getElementById('top');
    const canvases = hero ? Array.from(hero.querySelectorAll('canvas')) : [];
    const glCanvas = canvases.find((c) => { try { return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } });
    const webglCanvases = canvases.filter((c) => { try { return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }).length;
    let glRenderer = 'unknown';
    if (glCanvas) {
      const gl = glCanvas.getContext('webgl2') || glCanvas.getContext('webgl');
      const ext = gl?.getExtension('WEBGL_debug_renderer_info');
      glRenderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl?.getParameter(gl.RENDERER));
    }
    const perfEntries = performance.getEntriesByType('resource');
    const totalTransferBytes = perfEntries.reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0);
    return {
      landscapeMode: hero?.getAttribute('data-landscape-mode'),
      dragonMode: hero?.getAttribute('data-dragon-mode'),
      phoenixMode: hero?.getAttribute('data-phoenix-mode'),
      goatMode: hero?.getAttribute('data-goat-mode'),
      webglCanvases,
      glRenderer,
      totalTransferBytes,
      renderStats: window.__LX_HERO_DEBUG__?.getRenderStats?.(),
      anchors: window.__LX_HERO_DEBUG__?.getAnchors?.(),
    };
  })()`);

  // 5. Comparable Steady-State Performance Sample (>= 20s continuous rAF in AMBIENT High Quality)
  await evalJS(`window.__LX_ENGINE__?.play?.();`);
  const steadyPerf = await evalJS(`new Promise((resolve) => {
    const deltas = [];
    let last = performance.now();
    const start = last;
    const step = (now) => {
      deltas.push(now - last);
      last = now;
      if (now - start >= 20500) {
        const sorted = [...deltas].sort((a, b) => a - b);
        const mean = deltas.reduce((s, v) => s + v, 0) / deltas.length;
        const p50 = sorted[Math.floor(sorted.length * 0.50)];
        const p95 = sorted[Math.floor(sorted.length * 0.95)];
        const max = sorted[sorted.length - 1];
        resolve({
          durationMs: Math.round(now - start),
          sampleCount: deltas.length,
          meanMs: Number(mean.toFixed(2)),
          p50Ms: Number(p50.toFixed(2)),
          p95Ms: Number(p95.toFixed(2)),
          maxMs: Number(max.toFixed(2)),
        });
      } else {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  })`);

  // 6. Hero Open/Close Gift Shift Regression (<= 2 CSS px!)
  const giftShift = await evalJS(`(async () => {
    const getRects = () => ({
      h1: document.querySelector('[data-hero-headline]')?.getBoundingClientRect().top ?? 0,
      cta: document.querySelector('[data-hero-cta-group]')?.getBoundingClientRect().top ?? 0,
      ped: document.querySelector('[data-hero-gift-pedestal]')?.getBoundingClientRect().top ?? 0,
    });
    const before = getRects();
    const btn = Array.from(document.querySelectorAll('button')).find((b) => /Khám phá bên trong hộp quà/i.test(b.textContent || ''));
    btn?.click();
    await new Promise((r) => setTimeout(r, 450));
    const opened = getRects();
    const closeBtn = Array.from(document.querySelectorAll('button')).find((b) => /Đóng hộp quà/i.test(b.textContent || ''));
    closeBtn?.click();
    await new Promise((r) => setTimeout(r, 350));
    const closed = getRects();
    return {
      h1DeltaPx: Number(Math.max(Math.abs(opened.h1 - before.h1), Math.abs(closed.h1 - before.h1)).toFixed(2)),
      ctaDeltaPx: Number(Math.max(Math.abs(opened.cta - before.cta), Math.abs(closed.cta - before.cta)).toFixed(2)),
      pedestalDeltaPx: Number(Math.max(Math.abs(opened.ped - before.ped), Math.abs(closed.ped - before.ped)).toFixed(2)),
    };
  })()`);

  // 7. Full OrderLetterDialog Regression across CTA triggers + Pricing + Draft + Storage Failure + Receipt
  const letterRegression = await evalJS(`(async () => {
    const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
    const closingSec = document.getElementById('dat-qua');
    const oldFormsInClosing = closingSec ? closingSec.querySelectorAll('form').length : -1;
    const oldInputsInClosing = closingSec ? closingSec.querySelectorAll('input, textarea, select').length : -1;

    const testTrigger = async (label, selectorOrFn) => {
      const yBefore = window.scrollY;
      const el = typeof selectorOrFn === 'string' ? document.querySelector(selectorOrFn) : selectorOrFn();
      if (!el) return { label, found: false };
      el.focus();
      el.click();
      await sleepMs(450);
      const dlg = document.querySelector('dialog[open]');
      const scrollDelta = Math.abs(window.scrollY - yBefore);
      const openOk = Boolean(dlg);
      const closeBtn = dlg?.querySelector('button[aria-label*="Đóng"], button[data-letter-close]');
      if (closeBtn) closeBtn.click();
      else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await sleepMs(260);
      const closedOk = !document.querySelector('dialog[open]');
      return { label, found: true, openOk, closedOk, scrollDelta };
    };

    const routes = [];
    routes.push(await testTrigger('hero-personal', '[data-hero-order-cta="true"]'));
    routes.push(await testTrigger('hero-corporate', '[data-hero-corporate-cta="true"]'));
    routes.push(await testTrigger('navbar-order', () => Array.from(document.querySelectorAll('header button')).find((b) => /ĐẶT QUÀ/i.test(b.textContent || ''))));
    routes.push(await testTrigger('closing-section', () => Array.from(document.querySelectorAll('#dat-qua button')).find((b) => /Mở thư|Đặt quà|Viết thư/i.test(b.textContent || ''))));

    // Open full dialog for live interaction test
    document.querySelector('[data-hero-order-cta="true"]')?.click();
    await sleepMs(500);
    const dlg = document.querySelector('dialog[open]');
    const hasHeading = Boolean(dlg?.querySelector('h2'));
    const productImg = dlg?.querySelector('img[src*="edition-"], img[alt*="Sơn Son"], img[alt*="Ngọc Bích"], img[alt*="Hoàng Kim"], img[alt*="Trầm Hương"]');
    const productImgLoaded = Boolean(productImg && productImg.complete && productImg.naturalWidth > 0);

    // Fill inputs via native React setter
    const setVal = (el, val) => {
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      const desc = Object.getOwnPropertyDescriptor(proto, 'value');
      desc.set.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const nameInput = dlg?.querySelector('input[name="customerName"], input[autocomplete="name"]');
    const phoneInput = dlg?.querySelector('input[name="phone"], input[type="tel"]');
    const qtyInput = dlg?.querySelector('input[name="quantity"], input[type="number"]');
    const msgInput = dlg?.querySelector('textarea[name="giftMessage"], textarea');

    if (nameInput) setVal(nameInput, 'Nguyễn Minh Khang');
    if (phoneInput) setVal(phoneInput, '0901234567');
    if (qtyInput) setVal(qtyInput, '10');
    if (msgInput) setVal(msgInput, 'Chúc mừng năm mới Đinh Mùi 2027\\nAn khang thịnh vượng');
    await sleepMs(250);

    // Simulate Storage QuotaExceededError -> must report error and NOT seal!
    const origSetItem = Storage.prototype.setItem;
    let storageErrorHandled = false;
    Storage.prototype.setItem = function () {
      const err = new DOMException('Quota exceeded', 'QuotaExceededError');
      throw err;
    };
    const submitBtn = dlg?.querySelector('button[type="submit"]');
    submitBtn?.click();
    await sleepMs(350);
    const textOnErr = dlg?.textContent || '';
    storageErrorHandled = /không thể lưu|bộ nhớ|lỗi lưu/i.test(textOnErr) && !/Đã lưu tóm tắt trên thiết bị/i.test(textOnErr);
    Storage.prototype.setItem = origSetItem;

    return {
      oldFormsInClosing,
      oldInputsInClosing,
      routes,
      hasHeading,
      productImgLoaded,
      storageErrorHandled,
    };
  })()`);

  await snap('letter_regression_open.png');

  // Now submit cleanly & verify honest local-demo receipt
  const letterReceipt = await evalJS(`(async () => {
    const dlg = document.querySelector('dialog[open]');
    const submitBtn = dlg?.querySelector('button[type="submit"]');
    submitBtn?.click();
    await new Promise((r) => setTimeout(r, 1800));
    const txt = dlg?.textContent || '';
    const hasTruthfulDemoCopy = /chưa gửi đến Lộc Xuân|lưu tóm tắt trên thiết bị/i.test(txt);
    return { hasTruthfulDemoCopy };
  })()`);
  await snap('letter_regression_receipt.png');

  // Close dialog
  await evalJS(`(() => {
    const dlg = document.querySelector('dialog[open]');
    const closeBtn = dlg?.querySelector('button[aria-label*="Đóng"], button[data-letter-close]');
    if (closeBtn) closeBtn.click();
    else dlg?.close();
  })()`);
  await sleep(300);

  const lazyLetterLoadedAfterOpen = allRequests.some((u) => /PlaywriteVN|OrderLetterDialog/i.test(u));

  // 8. Responsive Viewports (1920x1080, 1280x800, Mobile 390x844, Mobile 430x932) + Reduced Motion
  // Pause engine before rapid viewport switches on SwiftShader to avoid renderer OOM/detach!
  await evalJS(`window.__LX_ENGINE__?.pause?.(); window.scrollTo(0, 0);`);
  await sleep(200);

  // 8a. Reduced Motion Verification on 1440x900 desktop first (before switching to high-DPR mobile)
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(500);
  await snap('reduced_motion_1440.png');
  const reducedMotionCheck = await evalJS(`(() => {
    const hero = document.getElementById('top');
    return {
      landscapeMode: hero?.getAttribute('data-landscape-mode'),
      dragonMode: hero?.getAttribute('data-dragon-mode'),
      phoenixMode: hero?.getAttribute('data-phoenix-mode'),
      goatMode: hero?.getAttribute('data-goat-mode'),
      staticLandscapeVisible: Boolean(document.querySelector('[data-landscape-static-layer="true"]')),
      staticGoatVisible: Boolean(document.querySelector('[data-artwork="goat-01-fallback"]')),
    };
  })()`);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await sleep(400);

  // 8b. Responsive Viewports
  const viewports = {};
  for (const [label, w, h, mobile] of [
    ['desktop_1920', 1920, 1080, false],
    ['desktop_1280', 1280, 800, false],
    ['mobile_390', 390, 844, true],
    ['mobile_430', 430, 932, true],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
    await sleep(450);
    if (label === 'mobile_390') {
      await snap('vp_mobile_390_top.png');
      await evalJS(`window.scrollTo(0, 420)`);
      await sleep(250);
      await snap('vp_mobile_390_valley.png');
      await evalJS(`window.scrollTo(0, 0)`);
    } else if (label === 'desktop_1920' || label === 'desktop_1280') {
      await snap(`vp_${label}.png`);
    }
    viewports[label] = await evalJS(`({
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    })`);
  }

  report.lazyHygiene = { leakedLetterAssets, obsoleteCreatureGlbs, lazyLetterLoadedAfterOpen };
  report.entrance = {
    initialAutoState: initialEntrance,
    keyTelemetry: keyTelemetry.map(({ hooves, ...rest }) => rest),
    maxEntranceHoofShiftPx: Number(maxEntranceHoofShiftPx.toFixed(4)),
    after30sWrap,
  };
  report.stageMetrics = stageMetrics;
  report.steadyPerf = steadyPerf;
  report.giftShift = giftShift;
  report.letterRegression = { ...letterRegression, ...letterReceipt };
  report.viewports = viewports;
  report.reducedMotion = reducedMotionCheck;

  fs.writeFileSync(path.join(OUT, 'qa_handoff03_final.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));

  const allRoutesOk = letterRegression.routes.every((r) => r.found && r.openOk && r.closedOk && r.scrollDelta === 0);
  const allViewportsClean = Object.values(viewports).every((v) => !v.overflowX);

  const pass =
    report.consoleErrors.length === 0 &&
    report.pageExceptions.length === 0 &&
    report.failedRequests.length === 0 &&
    leakedLetterAssets.length === 0 &&
    obsoleteCreatureGlbs.length === 0 &&
    lazyLetterLoadedAfterOpen &&
    stageMetrics.webglCanvases === 1 &&
    after30sWrap.state === 'AMBIENT' &&
    after30sWrap.playCount === 1 &&
    maxEntranceHoofShiftPx === 0 &&
    steadyPerf.durationMs >= 20000 &&
    giftShift.h1DeltaPx <= 2 &&
    giftShift.ctaDeltaPx <= 2 &&
    giftShift.pedestalDeltaPx <= 2 &&
    letterRegression.oldFormsInClosing === 0 &&
    letterRegression.oldInputsInClosing === 0 &&
    allRoutesOk &&
    letterRegression.productImgLoaded &&
    letterRegression.storageErrorHandled &&
    letterReceipt.hasTruthfulDemoCopy &&
    allViewportsClean &&
    reducedMotionCheck.staticLandscapeVisible &&
    reducedMotionCheck.staticGoatVisible;

  if (!pass) process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { preview.kill(); } catch {}
  await sleep(300);
}
