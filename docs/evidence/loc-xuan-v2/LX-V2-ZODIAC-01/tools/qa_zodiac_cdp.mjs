import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const OUT = path.resolve('f:\\code duan\\web tet\\.staging\\lx-v2\\handoff-03\\stage-d\\cdp');
fs.mkdirSync(OUT, { recursive: true });

const PORT = 4199;
const CDP_PORT = 9259;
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
  const report = {
    stage: 'LX-V2-ZODIAC-01',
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
      report.failedRequests.push(msg.params.errorText);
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
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(3600);

  // Freeze engine timeline for deterministic pose comparison
  await evalJS(`window.__LX_ENGINE__?.pause?.(); window.__LX_ENGINE__?.seek?.(4.0);`);
  await sleep(200);

  const neutralTel = await evalJS(`window.__LX_HERO_DEBUG__?.setGoatNeutral?.()`);
  await sleep(160);
  await snap('goat_neutral.png');

  const dragonTel = await evalJS(`window.__LX_HERO_DEBUG__?.setGoatGazeTarget?.(0.435, 0.195, 'dragon')`);
  await sleep(160);
  await snap('goat_look_dragon.png');

  const phoenixTel = await evalJS(`window.__LX_HERO_DEBUG__?.setGoatGazeTarget?.(0.815, 0.14, 'phoenix')`);
  await sleep(160);
  await snap('goat_look_phoenix.png');

  // Capture smooth 10-frame animated GIF sequence: neutral -> dragon -> phoenix -> neutral
  const seqTargets = [
    [0.05, 0.85, 'neutral', 1.0],
    [0.25, 0.55, 'dragon', 1.8],
    [0.40, 0.30, 'dragon', 2.6],
    [0.45, 0.19, 'dragon', 3.4],
    [0.62, 0.16, 'reunion', 4.2],
    [0.80, 0.14, 'phoenix', 4.3], // triggers calm blink window at 4.2..4.38s!
    [0.82, 0.13, 'phoenix', 5.0],
    [0.65, 0.22, 'reunion', 5.8],
    [0.35, 0.50, 'neutral', 6.6],
    [0.05, 0.85, 'neutral', 7.4],
  ];
  for (let i = 0; i < seqTargets.length; i++) {
    const [tx, ty, mode, sec] = seqTargets[i];
    await evalJS(`window.__LX_ENGINE__?.seek?.(${sec}); window.__LX_HERO_DEBUG__?.setGoatGazeTarget?.(${tx}, ${ty}, '${mode}');`);
    await sleep(90);
    await snap(`seq_${String(i).padStart(2, '0')}.png`);
  }

  // Restore ambient gaze & collect telemetry
  await evalJS(`window.__LX_HERO_DEBUG__?.setGoatGazeTarget?.(null, null);`);
  report.metrics = await evalJS(`(() => {
    const hero = document.getElementById('top');
    const canvases = hero ? Array.from(hero.querySelectorAll('canvas')) : [];
    const webglCanvases = canvases.filter((c) => {
      try { return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
    }).length;
    return {
      landscapeMode: hero?.getAttribute('data-landscape-mode'),
      dragonMode: hero?.getAttribute('data-dragon-mode'),
      phoenixMode: hero?.getAttribute('data-phoenix-mode'),
      goatMode: hero?.getAttribute('data-goat-mode'),
      webglCanvases,
      renderStats: window.__LX_HERO_DEBUG__?.getRenderStats?.(),
    };
  })()`);

  // Verify exact 0.00px hoof lock across Neutral / Dragon / Phoenix poses
  const maxHoofShiftPx = Math.max(
    ...['frontFar', 'frontNear', 'hindFar', 'hindNear'].flatMap((k) => [
      Math.hypot(neutralTel.hoovesCss[k].x - dragonTel.hoovesCss[k].x, neutralTel.hoovesCss[k].y - dragonTel.hoovesCss[k].y),
      Math.hypot(neutralTel.hoovesCss[k].x - phoenixTel.hoovesCss[k].x, neutralTel.hoovesCss[k].y - phoenixTel.hoovesCss[k].y),
    ]),
  );

  report.poses = {
    neutralPitchDeg: neutralTel.headPitchDeg,
    dragonPitchDeg: dragonTel.headPitchDeg,
    phoenixPitchDeg: phoenixTel.headPitchDeg,
    facing: neutralTel.facing,
    boxRect: {
      left: neutralTel.boxLeftPx,
      top: neutralTel.boxTopPx,
      width: neutralTel.boxWidthPx,
      height: neutralTel.boxHeightPx,
    },
    maxHoofShiftPx: Number(maxHoofShiftPx.toFixed(4)),
  };

  // Static fallback verification (zero second CSS flip!)
  await evalJS(`window.__LX_ENGINE__?.changeQuality('static')`);
  await sleep(350);
  await snap('goat_static.png');
  report.staticFallback = await evalJS(`(() => {
    const wrap = document.querySelector('[data-artwork="goat-01-fallback"]');
    const img = wrap?.querySelector('img');
    const cs = img ? getComputedStyle(img) : null;
    const wcs = wrap ? getComputedStyle(wrap) : null;
    return {
      present: Boolean(wrap && img && img.complete && img.naturalWidth === 441 && img.naturalHeight === 470),
      facingAttr: wrap?.getAttribute('data-facing'),
      imgTransform: cs?.transform,
      wrapTransform: wcs?.transform,
    };
  })()`);

  // Mobile 390x844 check
  await evalJS(`window.__LX_ENGINE__?.changeQuality('high')`);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(500);
  await snap('goat_mobile_390.png');
  report.mobile = await evalJS(`(() => {
    const img = document.querySelector('[data-artwork="goat-01-mobile"]');
    const r = img?.getBoundingClientRect();
    return {
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      present: Boolean(img && img.complete && img.naturalWidth === 441),
      facingAttr: img?.getAttribute('data-facing'),
      transform: img ? getComputedStyle(img).transform : null,
      rect: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null,
    };
  })()`);

  fs.writeFileSync(path.join(OUT, 'qa_zodiac.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));

  const pass =
    report.consoleErrors.length === 0 &&
    report.pageExceptions.length === 0 &&
    report.failedRequests.length === 0 &&
    report.metrics.webglCanvases === 1 &&
    report.metrics.goatMode === 'webgl-mesh' &&
    report.poses.facing === 'screen-left' &&
    report.poses.maxHoofShiftPx === 0 &&
    report.poses.dragonPitchDeg > 8 &&
    report.poses.phoenixPitchDeg > report.poses.dragonPitchDeg &&
    report.staticFallback.present &&
    report.staticFallback.imgTransform === 'none' &&
    report.mobile.present &&
    !report.mobile.overflowX;

  if (!pass) process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { preview.kill(); } catch {}
  await sleep(300);
}
