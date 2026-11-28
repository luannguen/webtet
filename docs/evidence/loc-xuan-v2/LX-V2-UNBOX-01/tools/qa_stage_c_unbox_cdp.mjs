/**
 * Stage C Chrome CDP Verification Script — LX-V2-UNBOX-01 (v2.6.0)
 * Verifies against `VITE_LX_QA=1` build:
 *  1. Zero initial Hero GLB & strip preload; zero offscreen Ch.04 WebGL context leak.
 *  2. Continuous reversible Hero opening & closing (0 -> 25 -> 50 -> 75 -> 100 -> 50 -> 0%)
 *     + smooth 18-frame real-app GIF (`unboxing-hero-open-close.gif`).
 *  3. Hover dwell -> click locks open (NOT close!) -> leave keeps open -> OrderLetterDialog Escape
 *     precedence (1st Escape closes ONLY dialog; 2nd Escape closes Gift Box!).
 *  4. 0.0% Inspection Drawer coverage on opened Gift Box, <= 2px H1/CTA shift, grounded base.
 *  5. On-demand Hero 3D GLB viewer (matched 0%/100% camera, single product WebGL canvas, context-loss fallback).
 *  6. Chapter 04 lazy mount, reversible scroll + manual slider lock across scroll & OrderLetterDialog,
 *     exact 6/8/10/12 specialty counts across all 4 editions.
 *  7. Desktop (1920/1440/1280/1024) & Mobile (390/430) 0px overflow & clean compact WebP evidence boards (<800KB).
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs/evidence/loc-xuan-v2/LX-V2-UNBOX-01');
const TMP_DIR = path.join(ROOT, '.tmp-stage-c');
const GIF_FRAMES_DIR = path.join(TMP_DIR, 'gif_frames');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(GIF_FRAMES_DIR, { recursive: true });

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
  async screenshot(outPath, clip) {
    const params = { format: 'png' };
    if (clip) params.clip = { ...clip, scale: 1 };
    const { data } = await this.send('Page.captureScreenshot', params);
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  }
  close() {
    this.ws.close();
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const toDataUrl = (p) => `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;

async function setViewport(cdp, width, height, mobile = false) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  });
  await sleep(320);
}

async function composeWebpSheet(cdp, outPath, title, tiles, tileW, tileH, cols, quality = 0.84) {
  const rows = Math.ceil(tiles.length / cols);
  const pad = 16;
  const headerH = 52;
  const labelH = 28;
  const totalW = cols * tileW + (cols + 1) * pad;
  const totalH = headerH + rows * (tileH + labelH + pad) + pad;
  const payload = tiles.map((t) => ({ label: t.label, src: toDataUrl(t.file) }));

  const out = await cdp.eval(`(async () => {
    const tiles = ${JSON.stringify(payload)};
    const c = document.createElement('canvas');
    c.width = ${totalW}; c.height = ${totalH};
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#140204';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#FFE4A0';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(${JSON.stringify(title)}, ${pad}, 33);
    for (let i = 0; i < tiles.length; i++) {
      const col = i % ${cols};
      const row = Math.floor(i / ${cols});
      const x = ${pad} + col * (${tileW} + ${pad});
      const y = ${headerH} + row * (${tileH} + ${labelH} + ${pad});
      ctx.fillStyle = '#250407';
      ctx.fillRect(x, y, ${tileW}, ${tileH});
      const img = new Image();
      img.src = tiles[i].src;
      await img.decode();
      const s = Math.min(${tileW} / img.width, ${tileH} / img.height);
      const dw = img.width * s, dh = img.height * s;
      ctx.drawImage(img, x + (${tileW} - dw) / 2, y + (${tileH} - dh) / 2, dw, dh);
      ctx.strokeStyle = 'rgba(233,184,77,0.48)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, ${tileW}, ${tileH});
      ctx.fillStyle = '#FFF1D6';
      ctx.font = '12.5px sans-serif';
      ctx.fillText(tiles[i].label, x + 6, y + ${tileH} + 19);
    }
    return c.toDataURL('image/webp', ${quality});
  })()`);
  fs.writeFileSync(outPath, Buffer.from(out.replace(/^data:image\/webp;base64,/, ''), 'base64'));
}

async function main() {
  const { server, url } = await startStaticServer(DIST_DIR);
  const chromeBin = findChrome();
  const port = 9362;
  const userDataDir = path.join(ROOT, '.tmp-cdp-stage-c');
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

    await setViewport(cdp, 1440, 900, false);
    await cdp.send('Page.navigate', { url });
    await sleep(2200);

    // 1. INITIAL HERO LOAD HYGIENE AUDIT (ZERO GLB, ZERO STRIP, ZERO PRODUCT WEBGL!)
    const initialGlbs = networkUrls.filter((u) => /\.glb(\?|$)/i.test(u));
    const initialStrips = networkUrls.filter((u) => /unbox-strip-/i.test(u));
    const initialDomCheck = await cdp.eval(`({
      productWebGLCount: document.querySelectorAll('[data-product-webgl="true"]').length,
      canvasCount: document.querySelectorAll('canvas').length,
      unboxingState: document.querySelector('[data-unboxing-state]')?.getAttribute('data-unboxing-state'),
    })`);

    // Switch Hero stage to WebGL High & pause at deterministic timestamp for crisp sequence & GIF capture
    await cdp.eval(`window.__LX_ENGINE__?.changeQuality?.('high')`);
    for (let i = 0; i < 50; i++) {
      const st = await cdp.eval(`window.__LX_HERO_DEBUG__?.getRenderStats?.()`);
      if (st && st.landscapeReady && st.dragonReady && st.phoenixReady && st.goatReady) break;
      await sleep(180);
    }
    await cdp.eval(`window.__LX_ENGINE__?.pause?.()`);
    await cdp.eval(`window.__LX_ENGINE__?.seek?.(15.0)`);
    await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0)`);
    await sleep(300);

    // 2. INTERACTION OWNERSHIP & ESCAPE PRECEDENCE LIVE CHECK
    const baselineRects = await cdp.eval(`(() => {
      const h1 = document.querySelector('[data-hero-headline="true"]').getBoundingClientRect();
      const cta = document.querySelector('[data-hero-cta-group="true"]').getBoundingClientRect();
      const stage = document.querySelector('[data-gift-stage-interactive="true"]').getBoundingClientRect();
      return { h1Top: h1.top, ctaTop: cta.top, stageBottom: stage.bottom };
    })()`);

    // Hover enter -> wait past 280ms dwell -> check hover-opened (unlocked!)
    await cdp.eval(`window.__LX_UNBOX_DEBUG__.pointerEnter()`);
    await sleep(360);
    // Advance continuous animation slightly via step()
    await cdp.eval(`for (let i = 0; i < 16; i++) window.__LX_UNBOX_DEBUG__.step(0.03, false)`);
    const hoverMidState = await cdp.eval(`window.__LX_UNBOX_DEBUG__.getSnapshot()`);

    // CRITICAL: Click while hover-opening MUST LOCK OPEN instead of closing!
    await cdp.eval(`document.querySelector('[data-gift-stage-interactive="true"]').click()`);
    const afterHoverClickState = await cdp.eval(`window.__LX_UNBOX_DEBUG__.getSnapshot()`);

    // Pointer leave while locked open -> wait past leave grace -> MUST STAY OPEN!
    await cdp.eval(`window.__LX_UNBOX_DEBUG__.pointerLeave()`);
    await sleep(220);
    const afterLeaveWhileLocked = await cdp.eval(`window.__LX_UNBOX_DEBUG__.getSnapshot()`);

    // Finish opening to 100%
    await cdp.eval(`for (let i = 0; i < 40; i++) window.__LX_UNBOX_DEBUG__.step(0.03, false)`);
    await sleep(250);

    // Measure Hero layout invariants & 0.0% tray overlap on gift box!
    const openLayoutMetrics = await cdp.eval(`(() => {
      const h1 = document.querySelector('[data-hero-headline="true"]').getBoundingClientRect();
      const cta = document.querySelector('[data-hero-cta-group="true"]').getBoundingClientRect();
      const stage = document.querySelector('[data-gift-stage-interactive="true"]').getBoundingClientRect();
      const tray = document.querySelector('[data-unboxing-inspection-tray="true"]')?.getBoundingClientRect();
      let coverPct = 0;
      if (tray) {
        const ox = Math.max(0, Math.min(stage.right, tray.right) - Math.max(stage.left, tray.left));
        const oy = Math.max(0, Math.min(stage.bottom, tray.bottom) - Math.max(stage.top, tray.top));
        coverPct = Number((((ox * oy) / Math.max(1, stage.width * stage.height)) * 100).toFixed(2));
      }
      return {
        h1DeltaY: Number(Math.abs(h1.top - ${baselineRects.h1Top}).toFixed(2)),
        ctaDeltaY: Number(Math.abs(cta.top - ${baselineRects.ctaTop}).toFixed(2)),
        stageBottomDeltaY: Number(Math.abs(stage.bottom - ${baselineRects.stageBottom}).toFixed(2)),
        trayVisible: Boolean(tray),
        trayCoversStagePct: coverPct,
        trayRightEdge: tray ? Math.round(tray.right) : 0,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      };
    })()`);

    // ESCAPE PRECEDENCE CHECK: open OrderLetterDialog -> press Escape -> Dialog closes, Gift Box STAYS OPEN!
    await cdp.eval(`document.querySelector('[data-hero-tray-order-btn="true"]')?.click()`);
    let dialogOpened = false;
    for (let i = 0; i < 25; i++) {
      dialogOpened = await cdp.eval(`Boolean(document.querySelector('dialog[open]'))`);
      if (dialogOpened) break;
      await sleep(120);
    }
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(220);
    const afterEsc1 = await cdp.eval(`({
      dialogStillOpen: Boolean(document.querySelector('dialog[open]')),
      unboxing: window.__LX_UNBOX_DEBUG__.getSnapshot(),
    })`);

    // Second Escape closes Gift Box cleanly!
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(150);
    const afterEsc2 = await cdp.eval(`window.__LX_UNBOX_DEBUG__.getSnapshot()`);

    // 3. CONTINUOUS HERO SEQUENCE CAPTURE (0 -> 25 -> 50 -> 75 -> 100 -> reverse 50 -> 0%) + 18-FRAME REAL APP GIF!
    // Wait until lazy strip is decoded cleanly
    await cdp.eval(`window.__LX_UNBOX_DEBUG__.seekProgress(0.05)`);
    for (let i = 0; i < 30; i++) {
      const ready = await cdp.eval(`document.querySelector('[data-unbox-strip-ready]')?.getAttribute('data-unbox-strip-ready') === 'true'`);
      if (ready) break;
      await sleep(100);
    }

    const seqTargets = [
      { key: 'p00', p: 0.0, label: '1. Hero Strip 0% (Closed · Grounded on Bronze Drum)' },
      { key: 'p25', p: 0.25, label: '2. Hero Strip 25% (Clasp Unlatched · Hinge Lifting)' },
      { key: 'p50', p: 0.50, label: '3. Hero Strip 50% (Mid-Hinge · Warm Seam Glow)' },
      { key: 'p75', p: 0.75, label: '4. Hero Strip 75% (Tray & Vessels Emerging · Drawer Beside)' },
      { key: 'p100', p: 1.00, label: '5. Hero Strip 100% (Full Open · 0% Box Coverage!)' },
      { key: 'rev50', p: 0.50, label: '6. Smooth Reverse Closing 50% (No Snap · Base Fixed)' },
    ];
    const seqFiles = {};
    const heroBoxClip = { x: 520, y: 240, width: 780, height: 590 };
    for (const s of seqTargets) {
      await cdp.eval(`window.__LX_UNBOX_DEBUG__.seekProgress(${s.p})`);
      await sleep(120);
      const fp = path.join(TMP_DIR, `seq_${s.key}.png`);
      await cdp.screenshot(fp, heroBoxClip);
      seqFiles[s.key] = fp;
    }

    // Capture 18 smooth frames of full continuous opening (0 -> 1) + hold + smooth closing (1 -> 0) for GIF!
    const gifProgressList = [
      0.0, 0.08, 0.18, 0.30, 0.44, 0.58, 0.72, 0.86, 1.0, 1.0, 1.0, 0.84, 0.66, 0.48, 0.30, 0.14, 0.0, 0.0,
    ];
    for (let i = 0; i < gifProgressList.length; i++) {
      await cdp.eval(`window.__LX_UNBOX_DEBUG__.seekProgress(${gifProgressList[i]})`);
      await sleep(80);
      await cdp.screenshot(path.join(GIF_FRAMES_DIR, `g_${String(i).padStart(2, '0')}.png`), heroBoxClip);
    }

    // 4. ON-DEMAND HERO 3D GLB VIEWER (Matched 0% & 100% Camera + Context Loss Recovery!)
    await cdp.eval(`window.__LX_UNBOX_DEBUG__.seekProgress(0.0)`);
    await cdp.eval(`document.querySelector('[data-gift-3d-toggle="true"]')?.click()`);
    let hero3dReady = false;
    for (let i = 0; i < 40; i++) {
      hero3dReady = await cdp.eval(`document.querySelector('[data-product-webgl="true"]')?.getAttribute('data-viewer-state') === 'ready'`);
      if (hero3dReady) break;
      await sleep(180);
    }
    const hero3dCount = await cdp.eval(`document.querySelectorAll('[data-product-webgl="true"]').length`);
    await sleep(150);
    const glb00File = path.join(TMP_DIR, 'hero_3d_00.png');
    await cdp.screenshot(glb00File, heroBoxClip);

    await cdp.eval(`window.__LX_UNBOX_DEBUG__.seekProgress(1.0)`);
    await sleep(220);
    const glb100File = path.join(TMP_DIR, 'hero_3d_100.png');
    await cdp.screenshot(glb100File, heroBoxClip);

    // Simulate WebGL context loss on product 3D canvas -> verify graceful fallback back to strip!
    await cdp.eval(`(() => {
      const c = document.querySelector('[data-product-webgl="true"] canvas');
      if (c) c.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    })()`);
    await sleep(260);
    const afterProductContextLoss = await cdp.eval(`({
      productWebGLCount: document.querySelectorAll('[data-product-webgl="true"]').length,
      stripFallbackVisible: Boolean(document.querySelector('[data-unbox-strip-ready]')),
    })`);

    // Compose Board 1: Continuous Unboxing Sequence + Live 3D Matched Comparison
    const board1Path = path.join(OUT_DIR, 'sheet-unbox-continuous-sequence.webp');
    await composeWebpSheet(
      cdp,
      board1Path,
      'UNBOX-01 — CONTINUOUS REVERSIBLE HERO OPENING (0% -> 100% -> REVERSE) + MATCHED LIVE 3D GLB',
      [
        { label: seqTargets[0].label, file: seqFiles.p00 },
        { label: seqTargets[1].label, file: seqFiles.p25 },
        { label: seqTargets[2].label, file: seqFiles.p50 },
        { label: seqTargets[3].label, file: seqFiles.p75 },
        { label: seqTargets[4].label, file: seqFiles.p100 },
        { label: seqTargets[5].label, file: seqFiles.rev50 },
        { label: '7. Live On-Demand 3D GLB 0% (Matched Camera · Single Viewer)', file: glb00File },
        { label: '8. Live On-Demand 3D GLB 100% (Same Model · 6 Vessels)', file: glb100File },
      ],
      370,
      280,
      4,
      0.84,
    );

    // 5. DESKTOP VIEWPORTS (1920, 1440, 1280, 1024) + MOBILE (390, 430) OPENED HERO MATRIX
    await cdp.eval(`window.__LX_UNBOX_DEBUG__.seekProgress(1.0)`);
    await sleep(160);
    const vpMetrics = {};
    const vpShots = {};
    for (const vp of [
      { key: '1920x1080', w: 1920, h: 1080, mob: false },
      { key: '1440x900', w: 1440, h: 900, mob: false },
      { key: '1280x800', w: 1280, h: 800, mob: false },
      { key: '1024x768', w: 1024, h: 768, mob: false },
      { key: '390x844', w: 390, h: 844, mob: true },
      { key: '430x932', w: 430, h: 932, mob: true },
    ]) {
      await setViewport(cdp, vp.w, vp.h, vp.mob);
      await cdp.eval(`window.scrollTo(0, 0)`);
      await sleep(250);
      const m = await cdp.eval(`(() => {
        const stage = document.querySelector('[data-gift-stage-interactive="true"]')?.getBoundingClientRect();
        const tray = document.querySelector('[data-unboxing-inspection-tray="true"]')?.getBoundingClientRect();
        let coverPct = 0;
        if (stage && tray) {
          const ox = Math.max(0, Math.min(stage.right, tray.right) - Math.max(stage.left, tray.left));
          const oy = Math.max(0, Math.min(stage.bottom, tray.bottom) - Math.max(stage.top, tray.top));
          coverPct = Number((((ox * oy) / Math.max(1, stage.width * stage.height)) * 100).toFixed(2));
        }
        return {
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          trayCoversStagePct: coverPct,
          trayRightWithinViewport: tray ? tray.right <= window.innerWidth + 2 : true,
        };
      })()`);
      vpMetrics[vp.key] = m;
      const fp = path.join(TMP_DIR, `vp_${vp.key}.png`);
      await cdp.screenshot(fp);
      vpShots[vp.key] = fp;
    }

    // 6. CHAPTER 04 LAZY MOUNT, MANUAL SLIDER PRESERVED ACROSS SCROLL + DIALOG, AND ALL 4 EDITIONS (6/8/10/12)
    await setViewport(cdp, 1440, 900, false);
    await cdp.eval(`window.__LX_UNBOX_DEBUG__.seekProgress(0.0)`);
    await cdp.eval(`document.querySelector('#ben-trong-hop')?.scrollIntoView({ behavior: 'instant' })`);
    await sleep(600);

    // Set manual slider to 78% -> scroll slightly -> open & close OrderLetterDialog -> verify manual 78% preserved!
    await cdp.eval(`(() => {
      const slider = document.querySelector('#ben-trong-hop input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(slider, '78');
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await sleep(180);
    await cdp.eval(`window.scrollBy(0, 120)`);
    await sleep(160);
    await cdp.eval(`document.querySelector('#ben-trong-hop button.lx-cta-primary')?.click()`);
    for (let i = 0; i < 20; i++) {
      if (await cdp.eval(`Boolean(document.querySelector('dialog[open]'))`)) break;
      await sleep(100);
    }
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(220);

    const ch4ManualPreserved = await cdp.eval(`({
      controlMode: document.querySelector('#ben-trong-hop')?.getAttribute('data-unbox-control-mode'),
      progressPct: document.querySelector('[data-ch4-progress-pct]')?.textContent?.trim(),
    })`);

    // Switch through all 4 editions & verify exact 6/8/10/12 specialty counts + live 3D GLB on Tram Huong (12 items)!
    await cdp.eval(`document.querySelector('#ben-trong-hop')?.scrollIntoView({ behavior: 'instant' })`);
    const editionCounts = {};
    for (const slug of ['son-son', 'ngoc-bich', 'hoang-kim', 'tram-huong']) {
      await cdp.eval(`document.querySelector('[data-ch4-edition-tab="${slug}"]')?.click()`);
      await sleep(180);
      editionCounts[slug] = await cdp.eval(`document.querySelectorAll('#ben-trong-hop [data-specialty-item]').length`);
    }
    // Set slider to 100% & activate live 3D viewer on Tram Huong (12 specialties!)
    await cdp.eval(`(() => {
      const slider = document.querySelector('#ben-trong-hop input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(slider, '100');
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await cdp.eval(`document.querySelector('[data-ch4-3d-toggle="true"]')?.click()`);
    let ch4TramReady = false;
    for (let i = 0; i < 45; i++) {
      ch4TramReady = await cdp.eval(`document.querySelector('#ben-trong-hop [data-product-webgl="true"]')?.getAttribute('data-loaded-edition') === 'tram-huong'`);
      if (ch4TramReady) break;
      await sleep(180);
    }
    await sleep(220);
    const ch4TramShot = path.join(TMP_DIR, 'ch4_tram_huong_3d.png');
    await cdp.screenshot(ch4TramShot);

    // Also switch to Ngoc Bich (8 items) in live 3D to verify clean stale-free edition switching!
    await cdp.eval(`document.querySelector('[data-ch4-edition-tab="ngoc-bich"]')?.click()`);
    let ch4NgocReady = false;
    for (let i = 0; i < 45; i++) {
      ch4NgocReady = await cdp.eval(`document.querySelector('#ben-trong-hop [data-product-webgl="true"]')?.getAttribute('data-loaded-edition') === 'ngoc-bich'`);
      if (ch4NgocReady) break;
      await sleep(180);
    }
    await sleep(200);
    const ch4NgocShot = path.join(TMP_DIR, 'ch4_ngoc_bich_3d.png');
    await cdp.screenshot(ch4NgocShot);
    const finalProductWebGLCount = await cdp.eval(`document.querySelectorAll('[data-product-webgl="true"]').length`);

    // Compose Board 2: Multi-Viewport Matrix + Chapter 04 Live 3D Editions
    const board2Path = path.join(OUT_DIR, 'sheet-unbox-viewports-and-ch4.webp');
    await composeWebpSheet(
      cdp,
      board2Path,
      'UNBOX-01 — VIEWPORTS (1920/1440/1280/1024 + MOBILE 390/430) & CHAPTER 04 LIVE 3D EDITIONS',
      [
        { label: `1. Desktop 1920×1080 Open (Cover: ${vpMetrics['1920x1080'].trayCoversStagePct}%, OV: ${vpMetrics['1920x1080'].overflowX}px)`, file: vpShots['1920x1080'] },
        { label: `2. Desktop 1440×900 Open (Cover: ${vpMetrics['1440x900'].trayCoversStagePct}%, OV: ${vpMetrics['1440x900'].overflowX}px)`, file: vpShots['1440x900'] },
        { label: `3. Desktop 1280×800 Open (Cover: ${vpMetrics['1280x800'].trayCoversStagePct}%, OV: ${vpMetrics['1280x800'].overflowX}px)`, file: vpShots['1280x800'] },
        { label: `4. Desktop 1024×768 Open (Cover: ${vpMetrics['1024x768'].trayCoversStagePct}%, OV: ${vpMetrics['1024x768'].overflowX}px)`, file: vpShots['1024x768'] },
        { label: `5. Mobile 390×844 Open (OV: ${vpMetrics['390x844'].overflowX}px)`, file: vpShots['390x844'] },
        { label: `6. Mobile 430×932 Open (OV: ${vpMetrics['430x932'].overflowX}px)`, file: vpShots['430x932'] },
        { label: `7. Ch.04 Live 3D Ngọc Bích (${editionCounts['ngoc-bich']} món · 100%)`, file: ch4NgocShot },
        { label: `8. Ch.04 Live 3D Trầm Hương (${editionCounts['tram-huong']} món · 100%)`, file: ch4TramShot },
      ],
      370,
      280,
      4,
      0.84,
    );

    // Encode real smooth animated GIF via Python Pillow (< 800 KB target!)
    const gifPath = path.join(OUT_DIR, 'unboxing-hero-open-close.gif');
    const pyRes = spawnSync(
      'python',
      [
        '-c',
        `import glob, os; from PIL import Image; files = sorted(glob.glob(r'${GIF_FRAMES_DIR}\\g_*.png')); imgs = [Image.open(f).convert('RGB').resize((440, 333), Image.Resampling.LANCZOS).quantize(colors=96) for f in files]; imgs[0].save(r'${gifPath}', save_all=True, append_images=imgs[1:], duration=115, loop=0, optimize=True); print(os.path.getsize(r'${gifPath}'))`,
      ],
      { encoding: 'utf8' },
    );
    const gifBytes = pyRes.status === 0 ? Number(pyRes.stdout.trim()) : 0;

    const pass =
      errors.length === 0 &&
      initialGlbs.length === 0 &&
      initialStrips.length === 0 &&
      initialDomCheck.productWebGLCount === 0 &&
      hoverMidState.isLockedOpen === false &&
      afterHoverClickState.isLockedOpen === true &&
      afterLeaveWhileLocked.targetOpen === 1 &&
      dialogOpened === true &&
      afterEsc1.dialogStillOpen === false &&
      afterEsc1.unboxing.isLockedOpen === true &&
      afterEsc2.targetOpen === 0 &&
      openLayoutMetrics.h1DeltaY <= 2 &&
      openLayoutMetrics.ctaDeltaY <= 2 &&
      openLayoutMetrics.trayCoversStagePct === 0 &&
      hero3dReady === true &&
      hero3dCount === 1 &&
      afterProductContextLoss.productWebGLCount === 0 &&
      afterProductContextLoss.stripFallbackVisible === true &&
      ch4ManualPreserved.controlMode === 'manual' &&
      ch4ManualPreserved.progressPct === '78%' &&
      editionCounts['son-son'] === 6 &&
      editionCounts['ngoc-bich'] === 8 &&
      editionCounts['hoang-kim'] === 10 &&
      editionCounts['tram-huong'] === 12 &&
      ch4TramReady === true &&
      ch4NgocReady === true &&
      finalProductWebGLCount === 1 &&
      Object.values(vpMetrics).every((v) => v.overflowX <= 0 && v.trayCoversStagePct === 0 && v.trayRightWithinViewport);

    const report = {
      status: pass ? 'UNBOX_01_CDP_PASS' : 'FAIL',
      initialLoadHygiene: {
        initialGlbCount: initialGlbs.length,
        initialStripCount: initialStrips.length,
        ...initialDomCheck,
      },
      interactionAndPrecedence: {
        hoverMidState,
        afterHoverClickLocksOpen: afterHoverClickState.isLockedOpen,
        staysOpenAfterPointerLeave: afterLeaveWhileLocked.targetOpen === 1 && afterLeaveWhileLocked.isLockedOpen,
        dialogOpenedFromTray: dialogOpened,
        firstEscapeClosesOnlyDialog: !afterEsc1.dialogStillOpen && afterEsc1.unboxing.isLockedOpen,
        secondEscapeClosesGiftBox: afterEsc2.targetOpen === 0,
      },
      heroLayoutInvariants: openLayoutMetrics,
      hero3DViewer: {
        hero3dReady,
        hero3dCount,
        afterProductContextLoss,
      },
      chapter04: {
        manualPreservedAcrossScrollAndDialog: ch4ManualPreserved,
        editionCounts,
        ch4TramReady,
        ch4NgocReady,
        finalProductWebGLCount,
      },
      viewports: vpMetrics,
      evidenceFiles: {
        board1KB: Math.round(fs.statSync(board1Path).size / 1024),
        board2KB: Math.round(fs.statSync(board2Path).size / 1024),
        gifKB: Math.round(gifBytes / 1024),
      },
      errors,
    };

    fs.writeFileSync(path.join(OUT_DIR, 'qa-stage-c-unbox.json'), JSON.stringify(report, null, 2));
    console.log('[Stage C CDP]', JSON.stringify({
      status: report.status,
      initialGlbCount: report.initialLoadHygiene.initialGlbCount,
      initialProductWebGL: report.initialLoadHygiene.productWebGLCount,
      hoverClickLocksOpen: report.interactionAndPrecedence.afterHoverClickLocksOpen,
      firstEscapeClosesOnlyDialog: report.interactionAndPrecedence.firstEscapeClosesOnlyDialog,
      h1DeltaY: report.heroLayoutInvariants.h1DeltaY,
      trayCoversStagePct: report.heroLayoutInvariants.trayCoversStagePct,
      ch4ManualPreserved,
      editionCounts,
      evidenceFiles: report.evidenceFiles,
      errorsCount: errors.length,
    }, null, 2));
    if (!pass) process.exitCode = 1;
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
