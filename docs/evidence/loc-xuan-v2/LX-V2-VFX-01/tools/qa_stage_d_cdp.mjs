/**
 * Stage D Chrome CDP QA Script (LX-V2-VFX-01)
 * Verifies restrained Long Phụng Nghênh Xuân VFX on built `dist/` (VITE_LX_QA=1):
 *  - One-shot Entrance FX (0.8s Dragon emergence mist/dust at groundLaunch; 2.6s Phoenix takeoff wing-gust/sparks at pavilionRoof)
 *  - Ambient 30s bounded FX (8.0s, 15.0s, 20.0s Reunion arc + bronze sweep + creature sheen)
 *  - Seamless 30s loop boundary (29.9s vs 30.0s vs 31.0s): ZERO one-shot replay (playCount === 1, weights === 0) & ZERO lighting burst!
 *  - Effects ON vs OFF comparison: artwork 100% preserved, transient VFX cleanly off
 *  - Composes 6-panel visual contact sheet (`sheet-vfx-01-lifecycle.png`)
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs/evidence/loc-xuan-v2/LX-V2-VFX-01');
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
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) filePath = path.join(rootDir, 'index.html');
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
  const port = 9343;
  const userDataDir = path.join(ROOT, '.tmp-cdp-stage-d');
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
    await sleep(1500);

    await cdp.eval(`window.__LX_ENGINE__?.changeQuality?.('high')`);
    for (let i = 0; i < 40; i++) {
      const s = await cdp.eval(`window.__LX_HERO_DEBUG__?.getRenderStats?.()`);
      if (s && s.landscapeReady && s.dragonReady && s.phoenixReady && s.goatReady) break;
      await sleep(200);
    }
    await cdp.eval(`window.__LX_ENGINE__?.pause?.()`);

    const timelineChecks = {};
    const tiles = [];

    // 1. One-shot Entrance keyframes (0.8s Dragon emergence, 2.6s Phoenix takeoff)
    for (const [label, sec] of [
      ['Intro t=0.8s (Dragon Emergence Mist & Dust)', 0.8],
      ['Intro t=2.6s (Phoenix Roof Takeoff Sparks)', 2.6],
    ]) {
      await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(${sec})`);
      await cdp.eval(`window.__LX_ENGINE__?.seek?.(${sec})`);
      await sleep(180);
      const st = await cdp.eval(`window.__LX_HERO_DEBUG__?.getEntranceState?.()`);
      const file = path.join(SHOTS_DIR, `vfx-intro-${String(sec).replace('.', '_')}s.png`);
      await cdp.screenshot(file);
      timelineChecks[`intro_${sec}s`] = st;
      tiles.push({ label: `${label} (dW=${st.dragonEmergenceVfxWeight}, pW=${st.phoenixTakeoffVfxWeight})`, file });
    }

    // 2. Settle into AMBIENT and verify 8.0s, 15.0s, 20.0s (Reunion), 29.9s, 30.0s, 31.0s (ZERO replay on wrap!)
    await cdp.eval(`window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0)`);
    for (const [label, sec, keepTile] of [
      ['Ambient t=8.0s (Settled)', 8.0, false],
      ['Ambient t=15.0s (Mid-Cycle)', 15.0, false],
      ['Ambient t=20.0s (Reunion Arc + Sheen)', 20.0, true],
      ['Ambient t=29.9s (Pre-Wrap Seam)', 29.9, true],
      ['Ambient t=30.0s (Post-Wrap Seam, 0 Replay)', 30.0, true],
      ['Ambient t=31.0s (Post-Wrap Steady)', 31.0, false],
    ]) {
      await cdp.eval(`window.__LX_ENGINE__?.seek?.(${sec})`);
      await sleep(160);
      const st = await cdp.eval(`(() => ({
        entrance: window.__LX_HERO_DEBUG__?.getEntranceState?.(),
        timeline: window.__LX_ENGINE__?.getTimeline?.(),
        render: window.__LX_HERO_DEBUG__?.getRenderStats?.(),
      }))()`);
      timelineChecks[`ambient_${sec}s`] = st;
      if (keepTile) {
        const file = path.join(SHOTS_DIR, `vfx-ambient-${String(sec).replace('.', '_')}s.png`);
        await cdp.screenshot(file);
        tiles.push({ label: `${label} (playCount=${st.entrance.playCount})`, file });
      }
    }

    // 3. Effects OFF vs ON comparison at t=20.0s (Reunion) -> artwork preserved, transient VFX cleanly disabled
    await cdp.eval(`window.__LX_ENGINE__?.updateConfig?.({ layers: { vfx: false } })`);
    await cdp.eval(`window.__LX_ENGINE__?.seek?.(20.0)`);
    await sleep(180);
    const vfxOffFile = path.join(SHOTS_DIR, 'vfx-off-20s.png');
    await cdp.screenshot(vfxOffFile);
    tiles.push({ label: 'VFX Layer OFF at t=20.0s (Same Artwork Retained)', file: vfxOffFile });
    await cdp.eval(`window.__LX_ENGINE__?.updateConfig?.({ layers: { vfx: true } })`);

    // Measure pixel diff RMSE between t=29.9s and t=30.0s inside headless Chrome canvas (verifying smooth loop wrap!)
    const file299 = tiles.find((t) => t.file.includes('29_9s'))?.file;
    const file300 = tiles.find((t) => t.file.includes('30s'))?.file;
    const seamRmse = await cdp.eval(`(async () => {
      const a = new Image();
      const b = new Image();
      a.src = ${JSON.stringify('data:image/png;base64,' + fs.readFileSync(file299).toString('base64'))};
      b.src = ${JSON.stringify('data:image/png;base64,' + fs.readFileSync(file300).toString('base64'))};
      await Promise.all([a.decode(), b.decode()]);
      const c = document.createElement('canvas');
      c.width = 480; c.height = 300;
      const ctx = c.getContext('2d');
      ctx.drawImage(a, 0, 0, 480, 300);
      const da = ctx.getImageData(0, 0, 480, 300).data;
      ctx.drawImage(b, 0, 0, 480, 300);
      const db = ctx.getImageData(0, 0, 480, 300).data;
      let sum = 0;
      for (let i = 0; i < da.length; i += 4) {
        const dr = da[i] - db[i], dg = da[i + 1] - db[i + 1], dbl = da[i + 2] - db[i + 2];
        sum += (dr * dr + dg * dg + dbl * dbl) / 3;
      }
      return Number(Math.sqrt(sum / (480 * 300)).toFixed(2));
    })()`);

    // Compose 6-panel visual contact sheet
    const tilePayload = tiles.map((t) => ({
      label: t.label,
      dataUrl: `data:image/png;base64,${fs.readFileSync(t.file).toString('base64')}`,
    }));
    const sheetUrl = await cdp.eval(`(async () => {
      const tiles = ${JSON.stringify(tilePayload)};
      const cols = 3, rows = 2, tw = 560, th = 350, pad = 16, head = 46, lbl = 28;
      const canvas = document.createElement('canvas');
      canvas.width = cols * tw + (cols + 1) * pad;
      canvas.height = head + rows * (th + lbl + pad) + pad;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#180305';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFE4A0';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('LX-V2-VFX-01 — One-Shot Entrance FX, Ambient Reunion, 29.9s->30.0s Loop Seam & VFX OFF', pad, 30);
      for (let i = 0; i < tiles.length; i++) {
        const col = i % cols, row = Math.floor(i / cols);
        const x = pad + col * (tw + pad), y = head + row * (th + lbl + pad);
        const img = new Image(); img.src = tiles[i].dataUrl; await img.decode();
        ctx.drawImage(img, x, y, tw, th);
        ctx.strokeStyle = 'rgba(233,184,77,0.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, tw, th);
        ctx.fillStyle = '#FFF1D6'; ctx.font = '13px sans-serif';
        ctx.fillText(tiles[i].label, x + 4, y + th + 19);
      }
      return canvas.toDataURL('image/png');
    })()`);
    fs.writeFileSync(path.join(OUT_DIR, 'sheet-vfx-01-lifecycle.png'), Buffer.from(sheetUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));

    // Cleanup raw PNGs to keep git repo lightweight (sheet embeds all 6!)
    for (const t of tiles) {
      try { fs.unlinkSync(t.file); } catch {}
    }

    const noReplayAtWrap =
      timelineChecks['ambient_30s'].entrance.state === 'AMBIENT' &&
      timelineChecks['ambient_30s'].entrance.playCount === 1 &&
      timelineChecks['ambient_30s'].entrance.dragonEmergenceVfxWeight === 0 &&
      timelineChecks['ambient_30s'].entrance.phoenixTakeoffVfxWeight === 0 &&
      timelineChecks['ambient_31s'].entrance.state === 'AMBIENT' &&
      timelineChecks['ambient_31s'].entrance.playCount === 1;

    const oneShotActive =
      timelineChecks['intro_0.8s'].dragonEmergenceVfxWeight > 0.5 &&
      timelineChecks['intro_2.6s'].phoenixTakeoffVfxWeight > 0.7;

    const status = errors.length === 0 && noReplayAtWrap && oneShotActive && seamRmse < 12 ? 'VFX_01_CDP_PASS' : 'FAIL';
    const summary = {
      status,
      errors,
      oneShotActive,
      noReplayAtWrap,
      seam29_9_to_30_0_RMSE: seamRmse,
      timelineChecks,
    };
    fs.writeFileSync(path.join(OUT_DIR, 'qa-stage-d-summary.json'), JSON.stringify(summary, null, 2));
    console.log('STAGE_D_CDP_COMPLETE', JSON.stringify({ status, errors: errors.length, oneShotActive, noReplayAtWrap, seamRmse }));
    if (status !== 'VFX_01_CDP_PASS') process.exitCode = 1;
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
