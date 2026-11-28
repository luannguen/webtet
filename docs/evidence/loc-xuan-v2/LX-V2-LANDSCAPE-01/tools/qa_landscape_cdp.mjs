import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const OUT = path.resolve('f:\\code duan\\web tet\\.staging\\lx-v2\\handoff-03\\stage-a\\cdp');
fs.mkdirSync(OUT, { recursive: true });

const PORT = 4196;
const CDP_PORT = 9256;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const preview = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'], {
  cwd: ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
});

const waitServer = async () => {
  for (let i = 0; i < 60; i++) {
    try {
      await new Promise((res, rej) => {
        const req = http.get(`http://127.0.0.1:${PORT}/`, (r) => { r.resume(); res(); });
        req.on('error', rej);
      });
      return;
    } catch { await sleep(200); }
  }
  throw new Error('preview server timeout');
};

const userData = path.join(OUT, '_chrome_profile');
fs.rmSync(userData, { recursive: true, force: true });
const chrome = spawn(CHROME, [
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
], { stdio: 'ignore' });

const getJson = (url) => new Promise((res, rej) => {
  http.get(url, (r) => {
    let b = '';
    r.on('data', (c) => (b += c));
    r.on('end', () => res(JSON.parse(b)));
  }).on('error', rej);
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
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let seq = 0;
  const pending = new Map();
  const report = {
    stage: 'LX-V2-LANDSCAPE-01',
    consoleErrors: [],
    pageExceptions: [],
    failedRequests: [],
    initialUrls: [],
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
    } else if (msg.method === 'Network.loadingFailed') {
      if (!msg.params.canceled) report.failedRequests.push(msg.params.errorText);
    } else if (msg.method === 'Network.requestWillBeSent') {
      report.initialUrls.push(msg.params.request.url);
    }
  };

  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });

  const evalJS = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`JS error: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    return r.result.value;
  };

  const snap = async (filename) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, filename), Buffer.from(data, 'base64'));
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(3200);
  await evalJS(`document.fonts.ready`);
  await sleep(600);

  // 1. Hero Lazy-Load & Single WebGL Context Audit
  const LAZY_LETTER_PATTERNS = ['OrderLetterDialog', 'PlaywriteVN', 'title-calligraphy', 'paper-fiber-tile', 'fountain-pen-nib', 'letter-257', 'letter-ui-258'];
  const leakedLetterAssets = [...new Set(report.initialUrls.filter((u) => LAZY_LETTER_PATTERNS.some((p) => u.includes(p))))];
  const obsoleteGlbs = [...new Set(report.initialUrls.filter((u) => /vietnamese-(dragon|phoenix|swallow)\.glb/i.test(u)))];

  await snap('hero_desktop_1440.png');

  report.initialAudit = await evalJS(`(() => {
    const hero = document.getElementById('top');
    const h1 = document.querySelector('[data-hero-headline]');
    const brushLoaded = document.fonts.check('48px "LX Hero Brush"');
    const stats = window.__LX_HERO_DEBUG__?.getRenderStats?.() || null;
    const anchors = window.__LX_HERO_DEBUG__?.getAnchors?.() || null;
    const canvases = hero ? Array.from(hero.querySelectorAll('canvas')) : [];
    const webglCanvases = canvases.filter((c) => {
      try { return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
    }).length;
    return {
      landscapeMode: hero?.getAttribute('data-landscape-mode'),
      dragonMode: hero?.getAttribute('data-dragon-mode'),
      phoenixMode: hero?.getAttribute('data-phoenix-mode'),
      heroWebglCanvases: webglCanvases,
      heroTotalCanvases: canvases.length,
      h1Text: h1?.textContent?.replace(/\\s+/g, ' ').trim(),
      h1Font: h1 ? getComputedStyle(h1).fontFamily : '',
      brushLoaded,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      formsInsideDatQua: document.querySelectorAll('#dat-qua form').length,
      inputsInsideDatQua: document.querySelectorAll('#dat-qua input, #dat-qua textarea, #dat-qua select').length,
      renderStats: stats,
      anchors,
    };
  })()`);
  report.initialAudit.leakedLetterAssets = leakedLetterAssets;
  report.initialAudit.obsoleteGlbs = obsoleteGlbs;

  // 2. Open / Close Gift Box Stability Check (target <= 2 CSS px shift on H1, CTA & Gift Pedestal!)
  const beforeOpen = await evalJS(`(() => ({
    h1Top: document.querySelector('[data-hero-headline]')?.getBoundingClientRect().top,
    ctaTop: document.querySelector('[data-hero-cta-group]')?.getBoundingClientRect().top,
    pedestalTop: document.querySelector('[data-hero-gift-pedestal]')?.getBoundingClientRect().top,
    heroH: document.getElementById('top')?.getBoundingClientRect().height,
  }))()`);
  await evalJS(`Array.from(document.querySelectorAll('#top button')).find((b) => b.textContent?.includes('Khám phá bên trong'))?.click()`);
  await sleep(450);
  await snap('hero_desktop_1440_box_open.png');
  const whileOpen = await evalJS(`(() => ({
    trayVisible: Boolean(document.querySelector('[data-unboxing-inspection-tray]')),
    h1Top: document.querySelector('[data-hero-headline]')?.getBoundingClientRect().top,
    ctaTop: document.querySelector('[data-hero-cta-group]')?.getBoundingClientRect().top,
    pedestalTop: document.querySelector('[data-hero-gift-pedestal]')?.getBoundingClientRect().top,
    heroH: document.getElementById('top')?.getBoundingClientRect().height,
  }))()`);
  await evalJS(`Array.from(document.querySelectorAll('#top button')).find((b) => b.textContent?.includes('Đóng hộp quà'))?.click()`);
  await sleep(350);
  report.openCloseStability = {
    trayVisible: whileOpen.trayVisible,
    h1DeltaPx: Number(Math.abs(whileOpen.h1Top - beforeOpen.h1Top).toFixed(2)),
    ctaDeltaPx: Number(Math.abs(whileOpen.ctaTop - beforeOpen.ctaTop).toFixed(2)),
    pedestalDeltaPx: Number(Math.abs(whileOpen.pedestalTop - beforeOpen.pedestalTop).toFixed(2)),
    heroHeightDeltaPx: Number(Math.abs(whileOpen.heroH - beforeOpen.heroH).toFixed(2)),
  };

  // 3. True 3D Perspective Multi-Camera Proof + Wireframe + Anchor Debug Overlay
  const camLeft = await evalJS(`window.__LX_HERO_DEBUG__?.setCameraPreset('camera-left')`);
  await sleep(250);
  await snap('cam_left.png');
  const camCenter = await evalJS(`window.__LX_HERO_DEBUG__?.setCameraPreset('camera-center')`);
  await sleep(250);
  const camRight = await evalJS(`window.__LX_HERO_DEBUG__?.setCameraPreset('camera-right')`);
  await sleep(250);
  await snap('cam_right.png');
  await evalJS(`window.__LX_HERO_DEBUG__?.setCameraPreset('camera-elevated')`);
  await sleep(250);
  await snap('cam_elevated.png');

  await evalJS(`window.__LX_HERO_DEBUG__?.setCameraPreset('camera-center'); window.__LX_HERO_DEBUG__?.setWireframe(true);`);
  await sleep(250);
  await snap('hero_wireframe.png');
  await evalJS(`window.__LX_HERO_DEBUG__?.setWireframe(false); window.__LX_HERO_DEBUG__?.setAnchorDebug(true);`);
  await sleep(250);
  await snap('hero_anchor_debug.png');
  await evalJS(`window.__LX_HERO_DEBUG__?.setAnchorDebug(false); window.__LX_HERO_DEBUG__?.setCameraPreset('default');`);
  await sleep(200);

  if (camLeft && camRight) {
    const dx = (k) => Number(Math.abs(camRight.points[k].cssX - camLeft.points[k].cssX).toFixed(1));
    report.perspectiveDisplacementPx = {
      sunHorizonFarDx: dx('sunHorizon'),
      pavilionRoofMidDx: dx('pavilionRoof'),
      stoneBridgeMidDx: dx('stoneBridge'),
      groundLaunchNearDx: dx('groundLaunch'),
      goatGroundNearDx: dx('goatGround'),
      provesTrueNearGreaterThanFar: dx('goatGround') > dx('pavilionRoof') && dx('pavilionRoof') > dx('sunHorizon'),
    };
  }

  // 4. Mandatory OrderLetterDialog Regression from New Hero Primary & Corporate CTAs!
  await evalJS(`document.querySelector('[data-hero-order-cta]')?.focus(); document.querySelector('[data-hero-order-cta]')?.click();`);
  await sleep(900);
  const personalDlg = await evalJS(`({
    open: Boolean(document.getElementById('order-letter-dialog')?.open),
    scrollY: Math.round(window.scrollY),
    orderType: document.querySelector('input[name="orderType"]:checked')?.value,
  })`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(250);
  personalDlg.focusRestored = await evalJS(`document.activeElement?.getAttribute('data-hero-order-cta') === 'true'`);

  await evalJS(`document.querySelector('[data-hero-corporate-cta]')?.focus(); document.querySelector('[data-hero-corporate-cta]')?.click();`);
  await sleep(500);
  const corpDlg = await evalJS(`({
    open: Boolean(document.getElementById('order-letter-dialog')?.open),
    scrollY: Math.round(window.scrollY),
    orderType: document.querySelector('input[name="orderType"]:checked')?.value,
    qty: Number(document.querySelector('input[name="quantity"]')?.value),
  })`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(250);
  report.letterRegression = { personalDlg, corpDlg };

  // 5. Same-Scene Static Fallback Check
  await evalJS(`window.__LX_ENGINE__?.changeQuality('static')`);
  await sleep(450);
  await snap('hero_desktop_1440_static.png');
  report.staticFallback = await evalJS(`({
    landscapeMode: document.getElementById('top')?.getAttribute('data-landscape-mode'),
    staticLayerVisible: Boolean(document.querySelector('[data-landscape-static-layer="true"]')),
    heroWebglCanvases: document.getElementById('top')?.querySelectorAll('canvas').length,
  })`);
  await evalJS(`window.__LX_ENGINE__?.changeQuality('high')`);
  await sleep(600);

  // 6. Desktop 1280x720 & 1920x1080 + Mobile 390x844 & 430x932
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  await snap('hero_desktop_1280.png');
  const d1280 = await evalJS(`({ overflowX: document.documentElement.scrollWidth > window.innerWidth })`);

  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  const d1920 = await evalJS(`({ overflowX: document.documentElement.scrollWidth > window.innerWidth })`);

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(600);
  await snap('hero_mobile_390.png');
  const m390 = await evalJS(`({
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
    staticLayerVisible: Boolean(document.querySelector('[data-landscape-static-layer="true"]')),
  })`);

  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });
  await sleep(400);
  const m430 = await evalJS(`({ overflowX: document.documentElement.scrollWidth > window.innerWidth })`);

  report.viewports = { d1280, d1920, m390, m430 };
  fs.writeFileSync(path.join(OUT, 'qa_landscape.json'), JSON.stringify(report, null, 2));

  const summary = {
    consoleErrors: report.consoleErrors,
    pageExceptions: report.pageExceptions,
    failedRequests: report.failedRequests,
    leakedLetterAssets,
    obsoleteGlbs,
    initialAudit: {
      ...report.initialAudit,
      anchors: undefined,
      pavilionRoofWidthPx: report.initialAudit.anchors?.pavilionRoofWidthPx,
    },
    openCloseStability: report.openCloseStability,
    perspectiveDisplacementPx: report.perspectiveDisplacementPx,
    letterRegression: report.letterRegression,
    staticFallback: report.staticFallback,
    viewports: report.viewports,
  };
  console.log(JSON.stringify(summary, null, 2));

  const fail =
    report.consoleErrors.length > 0 ||
    report.pageExceptions.length > 0 ||
    report.failedRequests.length > 0 ||
    leakedLetterAssets.length > 0 ||
    obsoleteGlbs.length > 0 ||
    report.initialAudit.landscapeMode !== 'webgl-3d' ||
    report.initialAudit.heroWebglCanvases !== 1 ||
    !report.initialAudit.brushLoaded ||
    report.initialAudit.formsInsideDatQua !== 0 ||
    report.openCloseStability.h1DeltaPx > 2 ||
    report.openCloseStability.ctaDeltaPx > 2 ||
    !report.perspectiveDisplacementPx?.provesTrueNearGreaterThanFar ||
    !report.letterRegression.personalDlg.open ||
    !report.letterRegression.corpDlg.open ||
    !report.staticFallback.staticLayerVisible ||
    m390.overflowX ||
    d1280.overflowX;

  if (fail) process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { preview.kill(); } catch {}
  await sleep(300);
}
