import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const OUT = path.resolve('f:\\code duan\\web tet\\.staging\\lx-v2\\handoff-03\\stage-b\\cdp');
fs.mkdirSync(OUT, { recursive: true });

const PORT = 4197;
const CDP_PORT = 9257;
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
  const report = { stage: 'LX-V2-WATER-01', consoleErrors: [], pageExceptions: [], failedRequests: [] };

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
      report.failedRequests.push(msg.params.errorText);
    }
  };

  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJS = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const snap = async (filename, clip) => {
    const { data } = await send('Page.captureScreenshot', clip ? { format: 'png', clip } : { format: 'png' });
    fs.writeFileSync(path.join(OUT, filename), Buffer.from(data, 'base64'));
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(3200);

  // 1. Capture 3 camera poses + explicit bounded water shoreline mask proof
  await evalJS(`window.__LX_HERO_DEBUG__?.setCameraPreset('camera-center')`);
  await sleep(250);
  await snap('water_cam_center.png');
  await evalJS(`window.__LX_HERO_DEBUG__?.setWaterMaskDebug(true)`);
  await sleep(200);
  await snap('water_mask_bounds.png');
  await evalJS(`window.__LX_HERO_DEBUG__?.setWaterMaskDebug(false); window.__LX_HERO_DEBUG__?.setCameraPreset('camera-left');`);
  await sleep(200);
  await snap('water_cam_left.png');
  await evalJS(`window.__LX_HERO_DEBUG__?.setCameraPreset('camera-right')`);
  await sleep(200);
  await snap('water_cam_right.png');
  await evalJS(`window.__LX_HERO_DEBUG__?.setCameraPreset('default')`);
  await sleep(200);

  // 2. Capture 8 sequential frames of animated river flow & sunrise reflection shimmer (river + bridge + boat crop)
  const riverClip = { x: 460, y: 390, width: 920, height: 390, scale: 1 };
  for (let i = 0; i < 8; i++) {
    await evalJS(`window.__LX_ENGINE__?.seek(${(i * 0.65).toFixed(2)})`);
    await sleep(120);
    await snap(`water_flow_${String(i).padStart(2, '0')}.png`, riverClip);
  }

  report.metrics = await evalJS(`(() => {
    const hero = document.getElementById('top');
    const canvases = hero ? Array.from(hero.querySelectorAll('canvas')) : [];
    const webglCanvases = canvases.filter((c) => { try { return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }).length;
    return {
      landscapeMode: hero?.getAttribute('data-landscape-mode'),
      webglCanvases,
      renderStats: window.__LX_HERO_DEBUG__?.getRenderStats?.(),
      anchors: window.__LX_HERO_DEBUG__?.getAnchors?.()?.points,
    };
  })()`);

  fs.writeFileSync(path.join(OUT, 'qa_water.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({
    consoleErrors: report.consoleErrors,
    pageExceptions: report.pageExceptions,
    failedRequests: report.failedRequests,
    landscapeMode: report.metrics.landscapeMode,
    webglCanvases: report.metrics.webglCanvases,
    renderStats: report.metrics.renderStats,
  }, null, 2));

  if (report.consoleErrors.length || report.pageExceptions.length || report.failedRequests.length || report.metrics.webglCanvases !== 1) {
    process.exitCode = 1;
  }
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { preview.kill(); } catch {}
  await sleep(300);
}
