/**
 * Stage B Visual Cohesion & Lighting CDP QA Script (LX-V2-SCENE-COHESION-01 + LIGHTING-01)
 * Runs against built `dist/` (VITE_LX_QA=1) via static local server + headless Chrome CDP.
 * Captures:
 *  - Desktop 1440x900 WebGL high + Static fallback + Concept 16 side-by-side sheet
 *  - Multi-viewport matrix: 1920x1080, 1440x900, 1280x800, 1024x768, 390x844, 430x932
 *  - 3 camera poses: camera-left, camera-center, camera-right (with goat hoof anchor & parallax checks)
 *  - Lighting ON vs OFF comparison
 *  - Revalidated 0..8s Entrance keyframes (0.6s, 2.0s, 4.5s, 8.0s)
 *  - Gift open/close layout shift check (<= 2px)
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs/evidence/loc-xuan-v2/LX-V2-SCENE-COHESION-01');
const SHOTS_DIR = path.join(OUT_DIR, 'screenshots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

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
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  }
  close() {
    this.ws.close();
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForWebGLReady(cdp, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const stats = await cdp.eval(`(() => {
      const d = window.__LX_HERO_DEBUG__;
      if (!d) return null;
      return d.getRenderStats();
    })()`);
    if (stats && stats.landscapeReady && stats.dragonReady && stats.phoenixReady && stats.goatReady) {
      return stats;
    }
    await sleep(180);
  }
  return await cdp.eval(`window.__LX_HERO_DEBUG__?.getRenderStats?.() ?? null`);
}

async function setViewport(cdp, width, height, mobile = false) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  });
  await sleep(350);
}

async function composeSheet(cdp, outPath, title, tiles, tileW = 720, tileH = 450, cols = 2) {
  const rows = Math.ceil(tiles.length / cols);
  const pad = 16;
  const headerH = 46;
  const labelH = 30;
  const totalW = cols * tileW + (cols + 1) * pad;
  const totalH = headerH + rows * (tileH + labelH + pad) + pad;

  const tileData = tiles.map((t) => ({
    label: t.label,
    dataUrl: `data:image/png;base64,${fs.readFileSync(t.file).toString('base64')}`,
  }));

  const dataUrl = await cdp.eval(`(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = ${totalW};
    canvas.height = ${totalH};
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#190306';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#FFE4A0';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(${JSON.stringify(title)}, ${pad}, 30);

    const tiles = ${JSON.stringify(tileData)};
    for (let i = 0; i < tiles.length; i++) {
      const col = i % ${cols};
      const row = Math.floor(i / ${cols});
      const x = ${pad} + col * (${tileW} + ${pad});
      const y = ${headerH} + row * (${tileH} + ${labelH} + ${pad});
      const img = new Image();
      img.src = tiles[i].dataUrl;
      await img.decode();
      ctx.fillStyle = '#2A0509';
      ctx.fillRect(x, y, ${tileW}, ${tileH});
      const scale = Math.min(${tileW} / img.width, ${tileH} / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, x + (${tileW} - dw) / 2, y + (${tileH} - dh) / 2, dw, dh);
      ctx.strokeStyle = 'rgba(233,184,77,0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, ${tileW}, ${tileH});
      ctx.fillStyle = '#FFF1D6';
      ctx.font = '14px sans-serif';
      ctx.fillText(tiles[i].label, x + 6, y + ${tileH} + 20);
    }
    return canvas.toDataURL('image/png');
  })()`);

  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
  fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
}

async function main() {
  const { server, url } = await startStaticServer(DIST_DIR);
  const chromeBin = findChrome();
  const port = 9341;
  const userDataDir = path.join(ROOT, '.tmp-cdp-stage-b');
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
  const summary = {
    viewports: {},
    cameraPoses: {},
    lightingComparison: {},
    entranceKeyframes: {},
    openCloseShift: null,
    staticFallbackMatch: null,
    errors,
  };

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

    cdp.on('Runtime.exceptionThrown', (p) => errors.push(`exception: ${p.exceptionDetails?.text || ''}`));
    cdp.on('Console.messageAdded', (p) => {
      if (p.message?.level === 'error') errors.push(`console.error: ${p.message.text}`);
    });

    await setViewport(cdp, 1440, 900, false);
    await cdp.send('Page.navigate', { url });
    await sleep(2000);

    // Explicitly switch to WebGL 'high' quality (overrides software safe static default for visual verification)
    await cdp.eval(`window.__LX_ENGINE__?.changeQuality?.('high')`);
    await sleep(900);
    const stats1440 = await waitForWebGLReady(cdp);
    // Pause live clock while capturing deterministic poses/keyframes so SwiftShader frames don't advance clock during capture!
    await cdp.eval(`window.__LX_ENGINE__?.pause?.()`);
    await cdp.eval(`window.__LX_ENGINE__?.seek?.(15.0)`);
    await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0)`);
    await sleep(350);

    const shot1440 = path.join(SHOTS_DIR, 'desktop-1440x900-webgl-high.png');
    await cdp.screenshot(shot1440);

    // Inspect metrics at 1440x900
    const m1440 = await cdp.eval(`(() => {
      const hero = document.querySelector('#top');
      const h1 = document.querySelector('[data-hero-headline="true"]');
      const cta = document.querySelector('[data-hero-cta-group="true"]');
      const gift = document.querySelector('[data-hero-gift-pedestal="true"]');
      const hr = hero.getBoundingClientRect();
      const h1r = h1.getBoundingClientRect();
      const ctar = cta.getBoundingClientRect();
      const gr = gift.getBoundingClientRect();
      return {
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        heroMode: {
          landscape: hero.getAttribute('data-landscape-mode'),
          dragon: hero.getAttribute('data-dragon-mode'),
          phoenix: hero.getAttribute('data-phoenix-mode'),
          goat: hero.getAttribute('data-goat-mode'),
        },
        h1WidthFrac: Number((h1r.width / hr.width).toFixed(3)),
        h1Rect: { x: Math.round(h1r.x), y: Math.round(h1r.y), w: Math.round(h1r.width), h: Math.round(h1r.height) },
        ctaBottom: Math.round(ctar.bottom),
        giftRect: { x: Math.round(gr.x), y: Math.round(gr.y), w: Math.round(gr.width), h: Math.round(gr.height) },
        renderStats: window.__LX_HERO_DEBUG__?.getRenderStats?.(),
        goatTelemetry: window.__LX_HERO_DEBUG__?.getGoatTelemetry?.(),
        anchors: window.__LX_HERO_DEBUG__?.getAnchors?.()?.points,
      };
    })()`);
    summary.viewports['1440x900'] = { ...m1440, stats: stats1440 };

    // Gift Open / Close layout shift test (<= 2px on H1 & CTA)
    const beforeOpen = await cdp.eval(`(() => {
      const h1 = document.querySelector('[data-hero-headline="true"]').getBoundingClientRect();
      const cta = document.querySelector('[data-hero-cta-group="true"]').getBoundingClientRect();
      return { h1Top: h1.top, ctaTop: cta.top };
    })()`);
    await cdp.eval(`document.querySelector('[data-hero-gift-pedestal="true"] button')?.click()`);
    await sleep(600);
    const afterOpen = await cdp.eval(`(() => {
      const h1 = document.querySelector('[data-hero-headline="true"]').getBoundingClientRect();
      const cta = document.querySelector('[data-hero-cta-group="true"]').getBoundingClientRect();
      return { h1Top: h1.top, ctaTop: cta.top };
    })()`);
    await cdp.eval(`document.querySelector('[data-hero-gift-pedestal="true"] button')?.click()`);
    await sleep(500);
    summary.openCloseShift = {
      h1DeltaY: Number(Math.abs(afterOpen.h1Top - beforeOpen.h1Top).toFixed(2)),
      ctaDeltaY: Number(Math.abs(afterOpen.ctaTop - beforeOpen.ctaTop).toFixed(2)),
      pass: Math.abs(afterOpen.h1Top - beforeOpen.h1Top) <= 2 && Math.abs(afterOpen.ctaTop - beforeOpen.ctaTop) <= 2,
    };

    // Lighting ON vs OFF comparison
    const shotLightOn = path.join(SHOTS_DIR, 'lighting-on-1440.png');
    await cdp.screenshot(shotLightOn);
    await cdp.eval(`window.__LX_ENGINE__?.updateConfig?.({ lighting: { enabled: false } })`);
    await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0)`);
    await sleep(250);
    const shotLightOff = path.join(SHOTS_DIR, 'lighting-off-1440.png');
    await cdp.screenshot(shotLightOff);
    await cdp.eval(`window.__LX_ENGINE__?.updateConfig?.({ lighting: { enabled: true } })`);
    await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0)`);
    await sleep(220);
    summary.lightingComparison = { shotOn: 'screenshots/lighting-on-1440.png', shotOff: 'screenshots/lighting-off-1440.png' };

    // 3 Camera Poses (camera-left, camera-center, camera-right)
    const camShots = [];
    for (const preset of ['camera-left', 'camera-center', 'camera-right']) {
      const anchors = await cdp.eval(`window.__LX_HERO_DEBUG__?.setCameraPreset?.('${preset}')`);
      await sleep(220);
      const goatT = await cdp.eval(`window.__LX_HERO_DEBUG__?.getGoatTelemetry?.()`);
      const pFile = path.join(SHOTS_DIR, `pose-${preset}.png`);
      await cdp.screenshot(pFile);
      camShots.push({ label: preset, file: pFile });
      summary.cameraPoses[preset] = {
        pavilionRoof: anchors?.points?.pavilionRoof,
        stoneBridge: anchors?.points?.stoneBridge,
        goatGround: anchors?.points?.goatGround,
        goatBox: { left: goatT?.boxLeftPx, top: goatT?.boxTopPx, w: goatT?.boxWidthPx, h: goatT?.boxHeightPx },
      };
    }
    await cdp.eval(`window.__LX_HERO_DEBUG__?.setCameraPreset?.('default')`);
    await sleep(180);

    // Revalidated Entrance Keyframes (0.6s, 2.0s, 4.5s, 8.0s) — engine paused so exact timestamp holds!
    const entShots = [];
    for (const sec of [0.6, 2.0, 4.5, 8.0]) {
      const res = await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(${sec})`);
      await sleep(220);
      const eFile = path.join(SHOTS_DIR, `entrance-${String(sec).replace('.', '_')}s.png`);
      await cdp.screenshot(eFile);
      entShots.push({ label: `Entrance t=${sec.toFixed(1)}s (${res?.state}, pitch=${res?.goat?.headPitchDeg}deg)`, file: eFile });
      summary.entranceKeyframes[`t_${sec}`] = res;
    }

    // Static Fallback Match (same 1440x900) — wait for all static landscape <img> tags to decode cleanly!
    await cdp.eval(`window.__LX_ENGINE__?.changeQuality?.('static')`);
    await sleep(300);
    await cdp.eval(`(async () => {
      const imgs = Array.from(document.querySelectorAll('[data-landscape-static-layer="true"] img'));
      await Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : img.decode().catch(() => {})));
    })()`);
    await sleep(250);
    const shotStatic = path.join(SHOTS_DIR, 'desktop-1440x900-static.png');
    await cdp.screenshot(shotStatic);
    summary.staticFallbackMatch = await cdp.eval(`(() => {
      const hero = document.querySelector('#top');
      return {
        landscape: hero.getAttribute('data-landscape-mode'),
        dragon: hero.getAttribute('data-dragon-mode'),
        phoenix: hero.getAttribute('data-phoenix-mode'),
        goat: hero.getAttribute('data-goat-mode'),
      };
    })()`);

    // Multi-viewport Desktop checks (1920x1080, 1280x800, 1024x768) in WebGL high
    await cdp.eval(`window.__LX_ENGINE__?.changeQuality?.('high')`);
    await sleep(700);
    await waitForWebGLReady(cdp);
    await cdp.eval(`window.__LX_ENGINE__?.pause?.()`);

    const vpShots = [{ label: '1440x900 (WebGL High)', file: shot1440 }];
    for (const [vw, vh] of [
      [1920, 1080],
      [1280, 800],
      [1024, 768],
    ]) {
      await setViewport(cdp, vw, vh, false);
      await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0)`);
      await sleep(320);
      const f = path.join(SHOTS_DIR, `desktop-${vw}x${vh}.png`);
      await cdp.screenshot(f);
      vpShots.push({ label: `${vw}x${vh} (WebGL High)`, file: f });
      summary.viewports[`${vw}x${vh}`] = await cdp.eval(`(() => {
        const h1 = document.querySelector('[data-hero-headline="true"]').getBoundingClientRect();
        const cta = document.querySelector('[data-hero-cta-group="true"]').getBoundingClientRect();
        const hero = document.querySelector('#top').getBoundingClientRect();
        return {
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          h1WidthFrac: Number((h1.width / hero.width).toFixed(3)),
          ctaVisibleAboveFold: cta.bottom <= hero.bottom + 8,
        };
      })()`);
    }

    // Mobile viewports (390x844, 430x932) - full Hero capture showing cohesive portrait valley + gift + CTA!
    const mobShots = [];
    for (const [mw, mh] of [
      [390, 844],
      [430, 932],
    ]) {
      await setViewport(cdp, mw, mh, true);
      await cdp.eval(`window.scrollTo(0, 0)`);
      await sleep(350);
      await cdp.eval(`(async () => {
        const imgs = Array.from(document.querySelectorAll('[data-mobile-valley-stage="true"] img'));
        await Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : img.decode().catch(() => {})));
      })()`);
      const fTop = path.join(SHOTS_DIR, `mobile-${mw}x${mh}-top.png`);
      await cdp.screenshot(fTop);
      await cdp.eval(`window.scrollTo(0, 420)`);
      await sleep(250);
      const fValley = path.join(SHOTS_DIR, `mobile-${mw}x${mh}-valley.png`);
      await cdp.screenshot(fValley);
      mobShots.push({ label: `Mobile ${mw}x${mh} Top`, file: fTop });
      mobShots.push({ label: `Mobile ${mw}x${mh} Valley + Gift`, file: fValley });
      summary.viewports[`${mw}x${mh}`] = await cdp.eval(`(() => ({
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        hasCohesiveValley: Boolean(document.querySelector('[data-mobile-valley-stage="true"]')),
        hasMobileGoat: Boolean(document.querySelector('[data-artwork="goat-01-mobile"]')),
        orderCtaPresent: Boolean(document.querySelector('[data-hero-order-cta="true"]')),
      }))()`);
    }

    // Compose visual contact sheets for direct AI & human inspection!
    await setViewport(cdp, 1440, 900, false);
    const concept16Path = path.join(ROOT, 'docs/art-references/loc-xuan-v2/16-zodiac-hero-concept.png');
    await composeSheet(
      cdp,
      path.join(OUT_DIR, 'sheet-concept16-vs-app.png'),
      'LX-V2-SCENE-COHESION-01 — Concept 16 vs Real App (1440x900 WebGL High & Static Fallback)',
      [
        { label: 'Canonical Concept 16 Reference', file: concept16Path },
        { label: 'Real App 1440x900 (WebGL High, Stage B)', file: shot1440 },
        { label: 'Real App 1440x900 (Same-Art Static Fallback)', file: shotStatic },
        { label: 'Lighting OFF vs ON Reference (Lighting OFF)', file: shotLightOff },
      ],
      720,
      450,
      2,
    );

    await composeSheet(
      cdp,
      path.join(OUT_DIR, 'sheet-viewports-desktop.png'),
      'LX-V2-SCENE-COHESION-01 — Desktop Responsive Matrix (1920 / 1440 / 1280 / 1024)',
      vpShots,
      720,
      430,
      2,
    );

    await composeSheet(
      cdp,
      path.join(OUT_DIR, 'sheet-cameras-and-entrance.png'),
      'LX-V2-SCENE-COHESION-01 — 3 Camera Poses & Revalidated Entrance Keyframes (0.6s -> 8.0s)',
      [...camShots, ...entShots.slice(0, 3)],
      540,
      340,
      3,
    );

    await composeSheet(
      cdp,
      path.join(OUT_DIR, 'sheet-mobile-portrait.png'),
      'LX-V2-SCENE-COHESION-01 — Mobile Portrait Cohesive Valley (390x844 & 430x932)',
      mobShots,
      390,
      760,
      4,
    );

    fs.writeFileSync(path.join(OUT_DIR, 'qa-stage-b-summary.json'), JSON.stringify(summary, null, 2));
    console.log('STAGE_B_CDP_COMPLETE', JSON.stringify({
      errors: errors.length,
      openCloseShift: summary.openCloseShift,
      h1Width1440: summary.viewports['1440x900']?.h1WidthFrac,
      overflows: Object.fromEntries(Object.entries(summary.viewports).map(([k, v]) => [k, v.overflowX])),
    }));
    if (errors.length > 0) {
      console.error('CONSOLE/RUNTIME ERRORS:', errors);
      process.exitCode = 1;
    }
  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGKILL');
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // Windows Chrome handle may release asynchronously
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
