/**
 * Stage A QA Script — LX-V2-HANDOFF-05 (v2.6.0)
 * 1. Verifies Lighting ON vs OFF at identical camera/timestamp/quality/scene state with real SHA-256 & ROI pixel deltas.
 * 2. Audits current Hero & Chapter 04 product/unboxing state + asset SHA-256 inventory.
 * 3. Measures SEPARATE >=20s warm baseline performance for Default Hero vs Active 3D Product Viewer
 *    (explicitly flagging SwiftShader software rasterizer vs hardware GPU).
 * 4. Produces compact WebP evidence boards (< 800 KB each) for visual inspection.
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs/evidence/loc-xuan-v2/LX-V2-HANDOFF-05-AUDIT');
const TMP_DIR = path.join(ROOT, '.tmp-stage-a');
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

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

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
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

function findChrome() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const c of candidates) {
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
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (p) {
          this.pending.delete(msg.id);
          if (msg.error) p.reject(new Error(`${msg.error.message} (${msg.error.code})`));
          else p.resolve(msg.result);
        }
      } else if (msg.method) {
        const ls = this.listeners.get(msg.method) || [];
        for (const fn of ls) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    const arr = this.listeners.get(method) || [];
    arr.push(fn);
    this.listeners.set(method, arr);
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const res = await this.send('Runtime.evaluate', {
      expression: expr,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }
  async screenshot(outPath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(data, 'base64');
    fs.writeFileSync(outPath, buf);
    return buf;
  }
  close() {
    this.ws.close();
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForWebGLReady(cdp, timeoutMs = 18000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const stats = await cdp.eval(`window.__LX_HERO_DEBUG__?.getRenderStats?.() ?? null`);
    if (stats && stats.landscapeReady && stats.dragonReady && stats.phoenixReady && stats.goatReady) {
      return stats;
    }
    await sleep(180);
  }
  return await cdp.eval(`window.__LX_HERO_DEBUG__?.getRenderStats?.() ?? null`);
}

async function measureWarmLoop(cdp, durationMs = 20500) {
  return await cdp.eval(`new Promise((resolve) => {
    const frameDeltas = [];
    let last = performance.now();
    const start = last;
    function step(now) {
      frameDeltas.push(now - last);
      last = now;
      if (now - start >= ${durationMs}) {
        const sorted = [...frameDeltas].sort((a, b) => a - b);
        const sum = frameDeltas.reduce((a, b) => a + b, 0);
        const avgMs = sum / Math.max(1, frameDeltas.length);
        const p95Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] || 0;
        const p99Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))] || 0;
        const maxMs = sorted[sorted.length - 1] || 0;
        resolve({
          durationMs: Math.round(now - start),
          samples: frameDeltas.length,
          avgMs: Number(avgMs.toFixed(2)),
          p95Ms: Number(p95Ms.toFixed(2)),
          p99Ms: Number(p99Ms.toFixed(2)),
          maxMs: Number(maxMs.toFixed(2)),
          effectiveFps: Number((1000 / Math.max(0.1, avgMs)).toFixed(2)),
          activeCanvases: document.querySelectorAll('canvas').length,
          webglCanvases: Array.from(document.querySelectorAll('canvas')).filter((c) => {
            try { return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
          }).length,
        });
        return;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  })`);
}

async function main() {
  const { server, url } = await startStaticServer(DIST_DIR);
  const chromeBin = findChrome();
  const port = 9351;
  const userDataDir = path.join(ROOT, '.tmp-cdp-stage-a');
  fs.rmSync(userDataDir, { recursive: true, force: true });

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
  const networkRequests = [];

  try {
    let target = null;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/json/list`);
        const list = await res.json();
        target = list.find((t) => t.type === 'page');
        if (target?.webSocketDebuggerUrl) break;
      } catch {}
      await sleep(200);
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
      networkRequests.push({ url: p.request?.url || '', type: p.type || '' });
    });

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send('Page.navigate', { url });
    await sleep(2400);

    // Capture initial Hero load network audit (check if any GLB preloaded on initial paint!)
    const initialGlbRequests = networkRequests.filter((r) => /\.glb(\?|$)/i.test(r.url));
    const initialEngineState = await cdp.eval(`({
      quality: window.__LX_ENGINE__?.getConfig?.()?.quality,
      enabled: window.__LX_ENGINE__?.getConfig?.()?.enabled,
      isSoftwareRenderer: window.__LX_ENGINE__?.isSoftwareRenderer?.(),
      canvasCount: document.querySelectorAll('canvas').length,
    })`);

    // 1. BASELINE BENCHMARK A: Default Hero (20.5s warm run on current HEAD)
    // Note: on SwiftShader, default Hero auto-falls back to static; record both default AND explicit WebGL 'high' clearly!
    console.log('[Stage A] Measuring Default Hero (current initial mode) for 20.5s...');
    const perfHeroDefault = await measureWarmLoop(cdp, 20500);

    // Switch to WebGL high explicitly for Lighting ON/OFF test & WebGL Hero baseline
    await cdp.eval(`window.__LX_ENGINE__?.changeQuality?.('high')`);
    await sleep(900);
    const highStats = await waitForWebGLReady(cdp);

    // 2. LIGHTING ON vs OFF VERIFICATION at IDENTICAL camera/timestamp/quality/scene state
    console.log('[Stage A] Capturing Lighting ON vs OFF at identical state...');
    await cdp.eval(`window.__LX_ENGINE__?.pause?.()`);
    await cdp.eval(`window.__LX_ENGINE__?.seek?.(15.0)`);
    await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0)`);
    await cdp.eval(`window.__LX_ENGINE__?.updateConfig?.({ lighting: { enabled: true } })`);
    await sleep(350);

    const domLightOn = await cdp.eval(`(() => {
      const cfg = window.__LX_ENGINE__?.getConfig?.();
      const leftSpill = document.querySelector('[data-lantern-spill="left"]');
      const rightSpill = document.querySelector('[data-lantern-spill="right"]');
      return {
        lightingEnabled: cfg?.lighting?.enabled,
        quality: cfg?.quality,
        cycleTime: window.__LX_ENGINE__?.getTimeline?.()?.cycleTime,
        leftSpillOpacity: leftSpill ? getComputedStyle(leftSpill).opacity : null,
        rightSpillOpacity: rightSpill ? getComputedStyle(rightSpill).opacity : null,
        renderStats: window.__LX_HERO_DEBUG__?.getRenderStats?.(),
      };
    })()`);

    const onPngPath = path.join(TMP_DIR, 'lighting-on-1440.png');
    await cdp.screenshot(onPngPath);
    const onSha = sha256File(onPngPath);

    // Toggle ONLY lighting.enabled = false at identical paused state
    await cdp.eval(`window.__LX_ENGINE__?.updateConfig?.({ lighting: { enabled: false } })`);
    await sleep(350);

    const domLightOff = await cdp.eval(`(() => {
      const cfg = window.__LX_ENGINE__?.getConfig?.();
      const leftSpill = document.querySelector('[data-lantern-spill="left"]');
      const rightSpill = document.querySelector('[data-lantern-spill="right"]');
      return {
        lightingEnabled: cfg?.lighting?.enabled,
        quality: cfg?.quality,
        cycleTime: window.__LX_ENGINE__?.getTimeline?.()?.cycleTime,
        leftSpillOpacity: leftSpill ? getComputedStyle(leftSpill).opacity : null,
        rightSpillOpacity: rightSpill ? getComputedStyle(rightSpill).opacity : null,
        renderStats: window.__LX_HERO_DEBUG__?.getRenderStats?.(),
      };
    })()`);

    const offPngPath = path.join(TMP_DIR, 'lighting-off-1440.png');
    await cdp.screenshot(offPngPath);
    const offSha = sha256File(offPngPath);

    // Restore lighting.enabled = true and verify reversibility
    await cdp.eval(`window.__LX_ENGINE__?.updateConfig?.({ lighting: { enabled: true } })`);
    await sleep(350);
    const restoredPngPath = path.join(TMP_DIR, 'lighting-restored-1440.png');
    await cdp.screenshot(restoredPngPath);
    const restoredSha = sha256File(restoredPngPath);

    // Quantify whole-frame and ROI pixel deltas + generate compact WebP Lighting proof board!
    const onB64 = fs.readFileSync(onPngPath).toString('base64');
    const offB64 = fs.readFileSync(offPngPath).toString('base64');
    const lightingAnalysis = await cdp.eval(`(async () => {
      const loadImg = (src) => new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = src;
      });
      const imgOn = await loadImg('data:image/png;base64,${onB64}');
      const imgOff = await loadImg('data:image/png;base64,${offB64}');
      const W = imgOn.width, H = imgOn.height;
      const cOn = document.createElement('canvas'); cOn.width = W; cOn.height = H;
      const ctxOn = cOn.getContext('2d'); ctxOn.drawImage(imgOn, 0, 0);
      const dOn = ctxOn.getImageData(0, 0, W, H).data;

      const cOff = document.createElement('canvas'); cOff.width = W; cOff.height = H;
      const ctxOff = cOff.getContext('2d'); ctxOff.drawImage(imgOff, 0, 0);
      const dOff = ctxOff.getImageData(0, 0, W, H).data;

      const rois = {
        fullFrame: { x: 0, y: 0, w: W, h: H },
        leftLanternSpillAndPeach: { x: 0, y: 40, w: 280, h: 340 },
        valleySkyRaysAndCreatures: { x: 480, y: 60, w: 760, h: 370 },
        dinhLangWarmWindows: { x: 920, y: 380, w: 360, h: 210 },
        rightLanternSpillAndApricot: { x: 1160, y: 40, w: 280, h: 340 },
      };

      const metrics = {};
      for (const [name, r] of Object.entries(rois)) {
        let sumAbs = 0, sumSq = 0, changedPx = 0, maxCh = 0, sumLumaDiff = 0;
        const count = r.w * r.h;
        for (let y = r.y; y < r.y + r.h; y++) {
          for (let x = r.x; x < r.x + r.w; x++) {
            const idx = (y * W + x) * 4;
            const dr = Math.abs(dOn[idx] - dOff[idx]);
            const dg = Math.abs(dOn[idx + 1] - dOff[idx + 1]);
            const db = Math.abs(dOn[idx + 2] - dOff[idx + 2]);
            const m = Math.max(dr, dg, db);
            if (m > maxCh) maxCh = m;
            if (m >= 2) changedPx++;
            const meanRgb = (dr + dg + db) / 3;
            sumAbs += meanRgb;
            sumSq += (dr * dr + dg * dg + db * db) / 3;
            const lumOn = 0.299 * dOn[idx] + 0.587 * dOn[idx + 1] + 0.114 * dOn[idx + 2];
            const lumOff = 0.299 * dOff[idx] + 0.587 * dOff[idx + 1] + 0.114 * dOff[idx + 2];
            sumLumaDiff += (lumOn - lumOff);
          }
        }
        metrics[name] = {
          changedPixels: changedPx,
          changedPct: Number(((changedPx / count) * 100).toFixed(2)),
          meanAbsRgb: Number((sumAbs / count).toFixed(3)),
          rmse: Number(Math.sqrt(sumSq / count).toFixed(3)),
          maxChannelDelta: maxCh,
          meanLumaShiftOnMinusOff: Number((sumLumaDiff / count).toFixed(3)),
        };
      }

      // Render 6x amplified difference heatmap
      const cDiff = document.createElement('canvas'); cDiff.width = W; cDiff.height = H;
      const ctxDiff = cDiff.getContext('2d');
      const outImg = ctxDiff.createImageData(W, H);
      for (let i = 0; i < dOn.length; i += 4) {
        const dr = Math.abs(dOn[i] - dOff[i]);
        const dg = Math.abs(dOn[i + 1] - dOff[i + 1]);
        const db = Math.abs(dOn[i + 2] - dOff[i + 2]);
        const lum = Math.min(255, (dr + dg + db) * 4.5);
        outImg.data[i] = Math.min(255, 22 + dr * 9 + lum * 0.55);
        outImg.data[i + 1] = Math.min(255, 10 + dg * 8 + lum * 0.35);
        outImg.data[i + 2] = Math.min(255, 18 + db * 9);
        outImg.data[i + 3] = 255;
      }
      ctxDiff.putImageData(outImg, 0, 0);

      // Compose compact 2x2 WebP evidence board (< 800KB)
      const tileW = 680, tileH = 425, pad = 16, headerH = 54, labelH = 30;
      const board = document.createElement('canvas');
      board.width = tileW * 2 + pad * 3;
      board.height = headerH + (tileH + labelH + pad) * 2 + pad;
      const bctx = board.getContext('2d');
      bctx.fillStyle = '#140204';
      bctx.fillRect(0, 0, board.width, board.height);
      bctx.fillStyle = '#FFE4A0';
      bctx.font = 'bold 20px sans-serif';
      bctx.fillText('STAGE A — LIGHTING ON vs OFF VERIFICATION (1440x900 WebGL High · t=15.0s · Paused Identical State)', pad, 34);

      const drawTile = (col, row, srcCanvas, label) => {
        const x = pad + col * (tileW + pad);
        const y = headerH + row * (tileH + labelH + pad);
        bctx.drawImage(srcCanvas, 0, 0, srcCanvas.width, srcCanvas.height, x, y, tileW, tileH);
        bctx.strokeStyle = 'rgba(233,184,77,0.5)';
        bctx.lineWidth = 1.5;
        bctx.strokeRect(x, y, tileW, tileH);
        bctx.fillStyle = '#FFF1D6';
        bctx.font = '13px sans-serif';
        bctx.fillText(label, x + 6, y + tileH + 20);
      };

      drawTile(0, 0, cOn, '1. lighting.enabled = TRUE (Sun Rim + Đình Làng Warm Windows + Sun Shafts + Lantern Spills)');
      drawTile(1, 0, cOff, '2. lighting.enabled = FALSE (Identical Camera/t=15.0s/Quality · All Dynamic Lighting Disabled)');
      drawTile(0, 1, cDiff, '3. 6x Amplified Pixel Delta Map (Changed: ' + metrics.fullFrame.changedPct + '%, Max RGB Delta: ' + metrics.fullFrame.maxChannelDelta + ')');

      // Tile 4: Split ROI Zoom (Top half: Đình Làng ON vs OFF; Bottom half: Left Lantern Spill ON vs OFF)
      const cZoom = document.createElement('canvas'); cZoom.width = tileW; cZoom.height = tileH;
      const zctx = cZoom.getContext('2d');
      zctx.fillStyle = '#1e0406';
      zctx.fillRect(0, 0, tileW, tileH);
      const halfW = tileW / 2 - 4, halfH = tileH / 2 - 4;
      zctx.drawImage(cOn, 920, 380, 360, 210, 0, 0, halfW, halfH);
      zctx.drawImage(cOff, 920, 380, 360, 210, halfW + 8, 0, halfW, halfH);
      zctx.drawImage(cOn, 0, 40, 280, 300, 0, halfH + 8, halfW, halfH);
      zctx.drawImage(cOff, 0, 40, 280, 300, halfW + 8, halfH + 8, halfW, halfH);
      zctx.fillStyle = 'rgba(20,2,4,0.78)';
      zctx.fillRect(6, 6, 150, 22); zctx.fillRect(halfW + 14, 6, 156, 22);
      zctx.fillRect(6, halfH + 14, 165, 22); zctx.fillRect(halfW + 14, halfH + 14, 170, 22);
      zctx.fillStyle = '#FFE4A0'; zctx.font = 'bold 12px sans-serif';
      zctx.fillText('Đình Làng · ON', 12, 21); zctx.fillText('Đình Làng · OFF', halfW + 20, 21);
      zctx.fillText('Left Lantern Spill · ON', 12, halfH + 29); zctx.fillText('Left Lantern Spill · OFF', halfW + 20, halfH + 29);
      drawTile(1, 1, cZoom, '4. ROI Close-Ups · Đình Làng Δmax=' + metrics.dinhLangWarmWindows.maxChannelDelta + ' | Left Spill Δmax=' + metrics.leftLanternSpillAndPeach.maxChannelDelta);

      return {
        metrics,
        boardWebpDataUrl: board.toDataURL('image/webp', 0.84),
      };
    })()`);

    const lightBoardPath = path.join(OUT_DIR, 'sheet-lighting-on-off-verified.webp');
    fs.writeFileSync(lightBoardPath, Buffer.from(lightingAnalysis.boardWebpDataUrl.replace(/^data:image\/webp;base64,/, ''), 'base64'));

    // 3. PRODUCT & UNBOXING VISUAL AUDIT CAPTURES (Current Baseline Defects)
    console.log('[Stage A] Capturing current Hero closed/opened & Chapter 04 audit screenshots...');
    const heroClosedShot = path.join(TMP_DIR, 'audit-hero-closed.png');
    await cdp.screenshot(heroClosedShot);

    // Click gift box in Hero to open it
    await cdp.eval(`document.querySelector('[data-hero-gift-pedestal="true"] button[aria-expanded]')?.click()`);
    await sleep(650);
    const heroOpenedShot = path.join(TMP_DIR, 'audit-hero-opened.png');
    await cdp.screenshot(heroOpenedShot);

    const heroOpenAudit = await cdp.eval(`(() => {
      const ped = document.querySelector('[data-hero-gift-pedestal="true"]');
      const stageBtn = ped?.querySelector('button[aria-expanded]');
      const tray = ped?.querySelector('[role="region"]');
      const sr = stageBtn?.getBoundingClientRect();
      const tr = tray?.getBoundingClientRect();
      return {
        stageRect: sr ? { x: Math.round(sr.x), y: Math.round(sr.y), w: Math.round(sr.width), h: Math.round(sr.height) } : null,
        trayRect: tr ? { x: Math.round(tr.x), y: Math.round(tr.y), w: Math.round(tr.width), h: Math.round(tr.height) } : null,
        trayCoversStagePct: sr && tr ? Number((((Math.max(0, Math.min(sr.right, tr.right) - Math.max(sr.left, tr.left)) * Math.max(0, Math.min(sr.bottom, tr.bottom) - Math.max(sr.top, tr.top))) / Math.max(1, sr.width * sr.height)) * 100).toFixed(1)) : 0,
      };
    })()`);

    // Close Hero box & scroll to Chapter 04 (#ben-trong-hop) to audit live 3D viewer & measure Active Product Viewer baseline
    await cdp.eval(`document.querySelector('[data-hero-gift-pedestal="true"] button[aria-expanded]')?.click()`);
    await sleep(300);
    await cdp.eval(`window.__LX_ENGINE__?.play?.()`);
    await cdp.eval(`document.querySelector('#ben-trong-hop')?.scrollIntoView({ behavior: 'instant' })`);
    await sleep(2200);

    // Set slider to 0% and capture
    await cdp.eval(`(() => {
      const slider = document.querySelector('#ben-trong-hop input[type="range"]');
      if (slider) {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(slider, '0');
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        slider.dispatchEvent(new Event('change', { bubbles: true }));
      }
    })()`);
    await sleep(900);
    const ch4ClosedShot = path.join(TMP_DIR, 'audit-ch4-3d-0pct.png');
    await cdp.screenshot(ch4ClosedShot);

    // Set slider to 100% and capture
    await cdp.eval(`(() => {
      const slider = document.querySelector('#ben-trong-hop input[type="range"]');
      if (slider) {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(slider, '100');
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        slider.dispatchEvent(new Event('change', { bubbles: true }));
      }
    })()`);
    await sleep(1100);
    const ch4OpenedShot = path.join(TMP_DIR, 'audit-ch4-3d-100pct.png');
    await cdp.screenshot(ch4OpenedShot);

    // 4. BASELINE BENCHMARK B: Active 3D Product Viewer (Chapter 04 live GLB, 20.5s warm run)
    console.log('[Stage A] Measuring Active 3D Product Viewer (Chapter 04 GLB) for 20.5s...');
    const perfProduct3D = await measureWarmLoop(cdp, 20500);
    const allGlbRequests = networkRequests.filter((r) => /\.glb(\?|$)/i.test(r.url));

    // Compose Stage A Product Audit WebP Board (< 800KB)
    const toDataUrl = (p, mime = 'image/png') => `data:${mime};base64,${fs.readFileSync(p).toString('base64')}`;
    const auditTiles = [
      { label: '1. Hero Closed (Current High-Craft 2D Art edition-son-son.webp)', src: toDataUrl(heroClosedShot) },
      { label: '2. Hero Opened (Current 2-Pic Swap + Tray Covers ' + heroOpenAudit.trayCoversStagePct + '% of Box!)', src: toDataUrl(heroOpenedShot) },
      { label: '3. Chapter 04 Current 3D GLB @ 0% (Flat Box, Washed-Out Bow/Sash)', src: toDataUrl(ch4ClosedShot) },
      { label: '4. Chapter 04 Current 3D GLB @ 100% (Grey Velvet, Dot-Ball Jade)', src: toDataUrl(ch4OpenedShot) },
    ];
    const auditBoardDataUrl = await cdp.eval(`(async () => {
      const tiles = ${JSON.stringify(auditTiles)};
      const tileW = 680, tileH = 425, pad = 16, headerH = 54, labelH = 30;
      const canvas = document.createElement('canvas');
      canvas.width = tileW * 2 + pad * 3;
      canvas.height = headerH + (tileH + labelH + pad) * 2 + pad;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#140204';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFE4A0';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('STAGE A — BASELINE PRODUCT & UNBOXING AUDIT (BEFORE PRODUCT-01 / UNBOX-01)', pad, 34);
      for (let i = 0; i < tiles.length; i++) {
        const col = i % 2, row = Math.floor(i / 2);
        const x = pad + col * (tileW + pad);
        const y = headerH + row * (tileH + labelH + pad);
        const img = new Image();
        img.src = tiles[i].src;
        await img.decode();
        ctx.drawImage(img, 0, 0, img.width, img.height, x, y, tileW, tileH);
        ctx.strokeStyle = 'rgba(233,184,77,0.5)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, tileW, tileH);
        ctx.fillStyle = '#FFF1D6';
        ctx.font = '13px sans-serif';
        ctx.fillText(tiles[i].label, x + 6, y + tileH + 20);
      }
      return canvas.toDataURL('image/webp', 0.84);
    })()`);

    const auditBoardPath = path.join(OUT_DIR, 'sheet-stage-a-product-audit.webp');
    fs.writeFileSync(auditBoardPath, Buffer.from(auditBoardDataUrl.replace(/^data:image\/webp;base64,/, ''), 'base64'));

    // Asset inventory hashes
    const assetPaths = [
      'asset/seasonal/spring-2027/product/edition-son-son.webp',
      'asset/seasonal/spring-2027/product/edition-ngoc-bich.webp',
      'asset/seasonal/spring-2027/product/edition-hoang-kim.webp',
      'asset/seasonal/spring-2027/product/edition-tram-huong.webp',
      'asset/seasonal/spring-2027/product/opened-son-son.webp',
      'asset/seasonal/spring-2027/product/opened-ngoc-bich.webp',
      'asset/seasonal/spring-2027/product/opened-hoang-kim.webp',
      'asset/seasonal/spring-2027/product/opened-tram-huong.webp',
      'asset/models/gift-box-son-son.glb',
      'asset/models/gift-box-ngoc-bich.glb',
      'asset/models/gift-box-hoang-kim.glb',
      'asset/models/gift-box-tram-huong.glb',
    ];
    const assetInventory = assetPaths.map((rel) => {
      const abs = path.join(ROOT, rel);
      return {
        path: rel,
        bytes: fs.statSync(abs).size,
        sha256: sha256File(abs),
      };
    });

    const summary = {
      timestamp: new Date().toISOString(),
      environment: {
        browser: path.basename(chromeBin),
        webglBackend: 'ANGLE SwiftShader (CPU Software Rasterizer — NOT hardware GPU!)',
        isSoftwareRendererDetected: initialEngineState.isSoftwareRenderer,
      },
      initialHeroAudit: {
        ...initialEngineState,
        initialGlbPreloadCount: initialGlbRequests.length,
        initialGlbPreloadUrls: initialGlbRequests.map((r) => r.url),
      },
      lightingVerification: {
        previousIdenticalBlobRootCause:
          'HANDOFF-04 Stage B (cd2ab56) called window.__LX_ENGINE__?.updateConfig?.(...) BEFORE Stage C (04c027d) added updateConfig to __LX_ENGINE__, making the toggle a silent no-op during Stage B capture.',
        currentHeadVerification: {
          onSha256: onSha,
          offSha256: offSha,
          restoredSha256: restoredSha,
          distinctOnOffHash: onSha !== offSha,
          exactRestoreMatch: onSha === restoredSha,
          domOn: domLightOn,
          domOff: domLightOff,
          pixelMetrics: lightingAnalysis.metrics,
          evidenceBoard: 'docs/evidence/loc-xuan-v2/LX-V2-HANDOFF-05-AUDIT/sheet-lighting-on-off-verified.webp',
          evidenceBoardBytes: fs.statSync(lightBoardPath).size,
        },
      },
      heroOpenAudit,
      benchmarksBaselineSeparate: {
        note: 'Measured separately >=20s each under headless Chrome SwiftShader (software rasterizer). Static 60 FPS on fallback is NEVER conflated with animated WebGL FPS.',
        defaultHero: {
          mode: initialEngineState.quality,
          ...perfHeroDefault,
        },
        activeProduct3DViewer: {
          mode: 'Chapter 04 GiftBox3DCanvas GLB + Hero WebGL High',
          glbRequestsObserved: allGlbRequests.map((r) => r.url),
          ...perfProduct3D,
        },
      },
      assetInventory,
      auditBoardBytes: fs.statSync(auditBoardPath).size,
      highStats,
      errors,
    };

    fs.writeFileSync(path.join(OUT_DIR, 'baseline-handoff05.json'), JSON.stringify(summary, null, 2));
    console.log('[Stage A] DONE!', JSON.stringify({
      distinctOnOffHash: summary.lightingVerification.currentHeadVerification.distinctOnOffHash,
      exactRestoreMatch: summary.lightingVerification.currentHeadVerification.exactRestoreMatch,
      fullFrameChangedPct: lightingAnalysis.metrics.fullFrame.changedPct,
      dinhLangMaxDelta: lightingAnalysis.metrics.dinhLangWarmWindows.maxChannelDelta,
      leftSpillMaxDelta: lightingAnalysis.metrics.leftLanternSpillAndPeach.maxChannelDelta,
      initialGlbPreloadCount: initialGlbRequests.length,
      allGlbRequestsCount: allGlbRequests.length,
      heroTrayCoversStagePct: heroOpenAudit.trayCoversStagePct,
      lightBoardKB: Math.round(fs.statSync(lightBoardPath).size / 1024),
      auditBoardKB: Math.round(fs.statSync(auditBoardPath).size / 1024),
      errorsCount: errors.length,
    }, null, 2));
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
