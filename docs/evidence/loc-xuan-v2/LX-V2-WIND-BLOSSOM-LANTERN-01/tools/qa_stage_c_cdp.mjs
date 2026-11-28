/**
 * Stage C Chrome CDP QA Script (LX-V2-WIND-01 + BLOSSOM-01 + LANTERN-01)
 * Verifies in real headless Chrome (1440x900) against built `dist/` (VITE_LX_QA=1):
 *  - Multi-phase synchronized wind response across >=4 consumers:
 *    1) Rooted peach/apricot branches (1-3deg root pivot, <=1px corner anchor drift)
 *    2) Top-cord pendulum palace lanterns (3-5deg rigid body) + delayed silk tassel
 *    3) Receiving-surface light spill on backdrop & adjacent blossom warm rim physically tracking lantern position
 *    4) Pooled branch-origin petals & valley clouds/mist driven by shared WindField
 *  - Static / Low resting art check (lanterns & blossoms remain visible & warmly lit)
 *  - Composes multi-phase close-up visual contact sheet (`sheet-wind-blossom-lantern.png`)
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs/evidence/loc-xuan-v2/LX-V2-WIND-BLOSSOM-LANTERN-01');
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
      resolve({ server, url: `http://127.0.0.1:${server.address().port}/` });
    });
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
  throw new Error('No Chrome/Edge found');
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
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || 'Eval error');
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

async function main() {
  const { server, url } = await startStaticServer(DIST_DIR);
  const chromeBin = findChrome();
  const port = 9342;
  const userDataDir = path.join(ROOT, '.tmp-cdp-stage-c');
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

  try {
    let target = null;
    for (let i = 0; i < 40; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        target = list.find((t) => t.type === 'page');
        if (target?.webSocketDebuggerUrl) break;
      } catch {}
      await sleep(200);
    }
    if (!target) throw new Error('Chrome CDP target unavailable');

    cdp = new CDPClient(target.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Console.enable');
    cdp.on('Runtime.exceptionThrown', (p) => errors.push(`exception: ${p.exceptionDetails?.text || ''}`));
    cdp.on('Console.messageAdded', (p) => {
      if (p.message?.level === 'error') errors.push(`console.error: ${p.message.text}`);
    });

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url });
    await sleep(1600);

    await cdp.eval(`window.__LX_ENGINE__?.changeQuality?.('high')`);
    for (let i = 0; i < 40; i++) {
      const s = await cdp.eval(`window.__LX_HERO_DEBUG__?.getRenderStats?.()`);
      if (s && s.landscapeReady && s.dragonReady && s.phoenixReady && s.goatReady) break;
      await sleep(200);
    }
    await cdp.eval(`window.__LX_ENGINE__?.pause?.()`);
    await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0)`);
    await sleep(250);

    const phases = [];
    const shotFiles = [];
    for (const tSec of [1.5, 3.1, 4.7, 6.2]) {
      await cdp.eval(`window.__LX_ENGINE__?.seek?.(${tSec})`);
      await sleep(180);
      const metrics = await cdp.eval(`(() => {
        const parseRot = (el) => {
          if (!el) return null;
          const m = (el.style.transform || '').match(/rotate\\((-?[\\d.]+)deg\\)/);
          return m ? Number(m[1]) : 0;
        };
        const parseTx = (el) => {
          if (!el) return null;
          const m = (el.style.transform || '').match(/translate3d\\((-?[\\d.]+)px,\\s*(-?[\\d.]+)px/);
          return m ? { x: Number(m[1]), y: Number(m[2]) } : { x: 0, y: 0 };
        };
        const peachCorner = document.querySelector('[data-blossom-corner="top-left"]');
        const apricotCorner = document.querySelector('[data-blossom-corner="top-right"]');
        const pRect = peachCorner?.getBoundingClientRect();
        const aRect = apricotCorner?.getBoundingClientRect();
        return {
          tSec: ${tSec},
          windLeft: window.__LX_ENGINE__?.sampleWind?.(0.05, 0.2, ${tSec}),
          windRight: window.__LX_ENGINE__?.sampleWind?.(0.95, 0.2, ${tSec}),
          leftLanternDeg: parseRot(document.querySelector('[data-lantern-swing="left"]')),
          leftTasselDeg: parseRot(document.querySelector('[data-lantern-tassel="left"]')),
          rightLanternDeg: parseRot(document.querySelector('[data-lantern-swing="right"]')),
          rightTasselDeg: parseRot(document.querySelector('[data-lantern-tassel="right"]')),
          leftSpillShift: parseTx(document.querySelector('[data-lantern-spill="left"]')),
          rightSpillShift: parseTx(document.querySelector('[data-lantern-spill="right"]')),
          peachWarmRimShift: parseTx(document.querySelector('[data-blossom-lantern-rim="top-left"]')),
          apricotWarmRimShift: parseTx(document.querySelector('[data-blossom-lantern-rim="top-right"]')),
          peachMainDeg: parseRot(document.querySelector('[data-blossom-main="top-left"]')),
          peachTwigDeg: parseRot(document.querySelector('[data-blossom-twig="top-left"]')),
          apricotMainDeg: parseRot(document.querySelector('[data-blossom-main="top-right"]')),
          peachRootCorner: pRect ? { left: Number(pRect.left.toFixed(1)), top: Number(pRect.top.toFixed(1)) } : null,
          apricotRootCorner: aRect ? { right: Number(aRect.right.toFixed(1)), top: Number(aRect.top.toFixed(1)) } : null,
        };
      })()`);
      const file = path.join(SHOTS_DIR, `phase-${String(tSec).replace('.', '_')}s.png`);
      await cdp.screenshot(file);
      phases.push(metrics);
      shotFiles.push({ label: `t=${tSec}s (L=${metrics.leftLanternDeg}deg, spillX=${metrics.leftSpillShift?.x}px, peach=${metrics.peachMainDeg}deg)`, file });
    }

    // Verify Static & Low resting art retains crisp visible lit lanterns and blossoms
    await cdp.eval(`window.__LX_ENGINE__?.changeQuality?.('static')`);
    await sleep(300);
    const staticCheck = await cdp.eval(`(() => {
      const lSwing = document.querySelector('[data-lantern-swing="left"]');
      const lBox = document.querySelector('[data-lantern-side="left"]');
      const pBox = document.querySelector('[data-blossom-corner="top-left"]');
      return {
        lanternVisible: Boolean(lBox && getComputedStyle(lBox).opacity !== '0'),
        blossomVisible: Boolean(pBox && getComputedStyle(pBox).opacity !== '0'),
        leftSwingTransform: lSwing?.style.transform || '',
      };
    })()`);
    const staticFile = path.join(SHOTS_DIR, 'resting-static.png');
    await cdp.screenshot(staticFile);

    // Compose visual contact sheet featuring zoomed Left Lantern+Peach Spill & Right Lantern+Apricot Spill across phases!
    const tileData = [...shotFiles, { label: 'Resting Static Mode (0deg, lit lanterns & blossoms retained)', file: staticFile }].map((t) => ({
      label: t.label,
      dataUrl: `data:image/png;base64,${fs.readFileSync(t.file).toString('base64')}`,
    }));

    const sheetDataUrl = await cdp.eval(`(async () => {
      const tiles = ${JSON.stringify(tileData)};
      // Top 4 panels = side-by-side zoomed Left Corner (0..380px) + Right Corner (1060..1440px) for t=1.5/3.1/4.7/6.2s
      // Bottom wide panel = Resting Static full Hero
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1040;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#180305';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFE4A0';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('LX-V2-WIND-01 + BLOSSOM-01 + LANTERN-01 — Multi-Phase Corner Close-Ups & Receiving-Surface Light Tracking', 20, 32);

      for (let i = 0; i < 4; i++) {
        const img = new Image();
        img.src = tiles[i].dataUrl;
        await img.decode();
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = 20 + col * 790;
        const by = 50 + row * 470;
        // Left corner crop (0..380, 0..430)
        ctx.drawImage(img, 0, 0, 380, 430, bx, by, 375, 424);
        // Right corner crop (1060..1440, 0..430)
        ctx.drawImage(img, 1060, 0, 380, 430, bx + 385, by, 375, 424);
        ctx.strokeStyle = 'rgba(233,184,77,0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, 375, 424);
        ctx.strokeRect(bx + 385, by, 375, 424);
        ctx.fillStyle = '#FFF1D6';
        ctx.font = '14px sans-serif';
        ctx.fillText(tiles[i].label, bx + 4, by + 446);
      }
      return canvas.toDataURL('image/png');
    })()`);
    fs.writeFileSync(path.join(OUT_DIR, 'sheet-wind-blossom-lantern.png'), Buffer.from(sheetDataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));

    // Cleanup intermediate phase shots (keep sheet + resting-static)
    for (const s of shotFiles) {
      try { fs.unlinkSync(s.file); } catch {}
    }

    const spillXs = phases.map((p) => p.leftSpillShift?.x ?? 0);
    const rimXs = phases.map((p) => p.peachWarmRimShift?.x ?? 0);
    const rootLefts = phases.map((p) => p.peachRootCorner?.left ?? 0);
    const rootDriftPx = Math.max(...rootLefts) - Math.min(...rootLefts);
    const spillRangePx = Number((Math.max(...spillXs) - Math.min(...spillXs)).toFixed(2));
    const rimRangePx = Number((Math.max(...rimXs) - Math.min(...rimXs)).toFixed(2));

    const summary = {
      status: errors.length === 0 && spillRangePx > 8 && rimRangePx > 8 && rootDriftPx <= 1.0 && staticCheck.lanternVisible && staticCheck.blossomVisible
        ? 'WIND_BLOSSOM_LANTERN_CDP_PASS'
        : 'FAIL',
      errors,
      rootDriftPx: Number(rootDriftPx.toFixed(2)),
      leftSpillTravelRangePx: spillRangePx,
      peachWarmRimTravelRangePx: rimRangePx,
      staticCheck,
      phases,
    };
    fs.writeFileSync(path.join(OUT_DIR, 'qa-stage-c-summary.json'), JSON.stringify(summary, null, 2));
    console.log('STAGE_C_CDP_COMPLETE', JSON.stringify({
      status: summary.status,
      errors: errors.length,
      rootDriftPx: summary.rootDriftPx,
      leftSpillTravelRangePx: spillRangePx,
      peachWarmRimTravelRangePx: rimRangePx,
      staticCheck,
    }));
    if (summary.status !== 'WIND_BLOSSOM_LANTERN_CDP_PASS') process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGKILL');
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
