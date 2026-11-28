import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const mode = process.argv[2] || 'baseline'; // 'baseline' | 'after' | 'prod-smoke'
const ROOT = path.resolve(process.cwd());
const STAGING = path.resolve('f:\\code duan\\web tet\\.staging\\lx-v2\\handoff-04\\stage-a');
const OUT_DIR = path.join(ROOT, 'docs/evidence/loc-xuan-v2/LX-V2-RENDER-BUDGET-01');
fs.mkdirSync(STAGING, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const PORT = mode === 'baseline' ? 4210 : mode === 'after' ? 4211 : 4212;
const CDP_PORT = mode === 'baseline' ? 9270 : mode === 'after' ? 9271 : 9272;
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
  throw new Error('preview server timeout');
};

const userData = path.join(STAGING, `_chrome_${mode}`);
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
    mode,
    viewport: '1440x900',
    dpr: 1,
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
    fs.writeFileSync(path.join(STAGING, filename), Buffer.from(data, 'base64'));
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const navStart = Date.now();
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });

  // Measure first meaningful visual readiness (Hero headline + WebGL or static fallback visible)
  const firstReady = await evalJS(`new Promise((resolve) => {
    const t0 = performance.now();
    const check = () => {
      const h1 = document.querySelector('[data-hero-headline]');
      const hero = document.getElementById('top');
      const ready = Boolean(h1 && hero && (hero.getAttribute('data-landscape-mode') === 'webgl-3d' || document.querySelector('[data-landscape-static-layer="true"]')));
      if (ready || performance.now() - t0 > 8000) {
        resolve({ elapsedMs: Math.round(performance.now() - t0), landscapeMode: hero?.getAttribute('data-landscape-mode') });
      } else {
        setTimeout(check, 50);
      }
    };
    check();
  })`);
  report.firstVisualReadyMs = Date.now() - navStart;
  report.firstReadyDetail = firstReady;

  if (mode === 'prod-smoke') {
    await sleep(3000);
    // Verify NO mutable debug hooks leaked in production build!
    report.prodSecurity = await evalJS(`(() => ({
      hasHeroDebug: typeof window.__LX_HERO_DEBUG__ !== 'undefined',
      hasEngineDebug: typeof window.__LX_ENGINE__ !== 'undefined',
      landscapeMode: document.getElementById('top')?.getAttribute('data-landscape-mode'),
      goatMode: document.getElementById('top')?.getAttribute('data-goat-mode'),
      h1Text: document.querySelector('[data-hero-headline]')?.textContent?.trim(),
    }))()`);
    // Real user interaction smoke test: open OrderLetterDialog via Hero CTA, verify dialog open, close
    report.userSmoke = await evalJS(`(async () => {
      const btn = document.querySelector('[data-hero-order-cta="true"]');
      btn?.click();
      let dlg = null;
      for (let i = 0; i < 30; i++) {
        dlg = document.querySelector('dialog[open]');
        if (dlg && dlg.querySelector('h2')) break;
        await new Promise((r) => setTimeout(r, 100));
      }
      const ok = Boolean(dlg && dlg.querySelector('h2'));
      dlg?.querySelector('button[aria-label*="Đóng"]')?.click();
      await new Promise((r) => setTimeout(r, 250));
      return { dialogOpened: ok, dialogClosed: !document.querySelector('dialog[open]') };
    })()`);
    fs.writeFileSync(path.join(OUT_DIR, 'prod-smoke.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    if (
      report.consoleErrors.length ||
      report.pageExceptions.length ||
      report.failedRequests.length ||
      report.prodSecurity.hasHeroDebug ||
      report.prodSecurity.hasEngineDebug ||
      !report.userSmoke.dialogOpened ||
      !report.userSmoke.dialogClosed
    ) {
      process.exitCode = 1;
    }
  } else {
    // Wait for initial stage readiness + measure real-playback wall-clock entrance duration (up to 13s cap!)
    await sleep(2200);
    report.realPlaybackEntrance = await evalJS(`new Promise((resolve) => {
      const startWall = performance.now();
      const samples = [];
      const poll = () => {
        const st = window.__LX_HERO_DEBUG__?.getEntranceState?.() || { state: 'STATIC_FALLBACK', introActiveSec: 0, playCount: 0 };
        const cfg = window.__LX_ENGINE__?.getConfig?.();
        const wallMs = Math.round(performance.now() - startWall);
        samples.push({ wallMs, state: st.state, activeSec: st.introActiveSec, quality: cfg?.quality });
        if (st.state === 'AMBIENT' || st.state === 'STATIC_FALLBACK' || wallMs >= 13000) {
          resolve({ finalState: st.state, wallMs, finalActiveSec: st.introActiveSec, quality: cfg?.quality, samplesCount: samples.length, sampleHead: samples.slice(0, 4), sampleTail: samples.slice(-3) });
        } else {
          setTimeout(poll, 350);
        }
      };
      poll();
    })`);

    // Force quality tiers manually (user override!) and run reproducible 20.5s timed runs with ZERO screenshots during timing
    const measureTier = async (tier) => {
      await evalJS(`(() => {
        window.__LX_ENGINE__?.changeQuality?.('${tier}');
        window.__LX_ENGINE__?.play?.();
        window.__LX_ENGINE__?.seek?.(10.0);
        window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0);
      })()`);
      await sleep(900); // settle resize / shader compile before timing

      const preInfo = await evalJS(`(() => {
        const hero = document.getElementById('top');
        const canvases = hero ? Array.from(hero.querySelectorAll('canvas')) : [];
        const glCanvas = canvases.find((c) => { try { return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } });
        let glRenderer = 'none';
        let bufW = 0, bufH = 0;
        if (glCanvas) {
          bufW = glCanvas.width;
          bufH = glCanvas.height;
          const gl = glCanvas.getContext('webgl2') || glCanvas.getContext('webgl');
          const ext = gl?.getExtension('WEBGL_debug_renderer_info');
          glRenderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl?.getParameter(gl.RENDERER));
        }
        return {
          tier: '${tier}',
          actualQuality: window.__LX_ENGINE__?.getConfig?.()?.quality,
          landscapeMode: hero?.getAttribute('data-landscape-mode'),
          glRenderer,
          drawingBuffer: bufW + 'x' + bufH,
          bufPixels: bufW * bufH,
          renderStats: window.__LX_HERO_DEBUG__?.getRenderStats?.() || null,
        };
      })()`);

      const timed = await evalJS(`new Promise((resolve) => {
        const deltas = [];
        let last = performance.now();
        const tStart = last;
        let gapsOver50 = 0;
        const tick = (now) => {
          const dt = now - last;
          last = now;
          deltas.push(dt);
          if (dt > 50) gapsOver50++;
          if (now - tStart >= 20200) {
            const sorted = [...deltas].sort((a, b) => a - b);
            const mean = deltas.reduce((a, b) => a + b, 0) / deltas.length;
            resolve({
              durationMs: Math.round(now - tStart),
              sampleCount: deltas.length,
              meanMs: Number(mean.toFixed(2)),
              p50Ms: Number(sorted[Math.floor(sorted.length * 0.5)].toFixed(2)),
              p95Ms: Number(sorted[Math.floor(sorted.length * 0.95)].toFixed(2)),
              maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
              gapsOver50,
            });
          } else {
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
      })`);

      return { ...preInfo, ...timed };
    };

    report.tiers = {};
    for (const tier of ['high', 'balanced', 'low', 'static']) {
      report.tiers[tier] = await measureTier(tier);
    }

    // Outside timed runs: capture identical reference pose (high, balanced, low, static at t=10.0s) for before/after visual diff!
    for (const tier of ['high', 'balanced', 'low', 'static']) {
      await evalJS(`(() => {
        window.__LX_ENGINE__?.changeQuality?.('${tier}');
        window.__LX_ENGINE__?.pause?.();
        window.__LX_ENGINE__?.seek?.(10.0);
        window.__LX_HERO_DEBUG__?.seekEntrance?.(8.0);
      })()`);
      await sleep(320);
      await snap(`${mode}_${tier}_t10.png`);
    }

    // Test OrderLetterDialog open pause (verify rAF / WebGL pauses while dialog open & resumes cleanly on close)
    await evalJS(`window.__LX_ENGINE__?.changeQuality?.('low'); window.__LX_ENGINE__?.play?.();`);
    await sleep(1600);
    report.dialogPauseCheck = await evalJS(`(async () => {
      const btn = document.querySelector('[data-hero-order-cta="true"]');
      btn?.click();
      let dlg = null;
      for (let i = 0; i < 30; i++) {
        dlg = document.querySelector('dialog[open]');
        if (dlg && dlg.querySelector('h2')) break;
        await new Promise((r) => setTimeout(r, 120));
      }
      const isPausedWhileOpen = Boolean(window.__LX_ENGINE__?.isOverlayPaused?.());
      const tBefore = window.__LX_ENGINE__?.getTimeline?.()?.cycleTime ?? 0;
      await new Promise((r) => setTimeout(r, 900));
      const tDuring = window.__LX_ENGINE__?.getTimeline?.()?.cycleTime ?? 0;
      dlg?.querySelector('button[aria-label*="Đóng"]')?.click();
      await new Promise((r) => setTimeout(r, 1200));
      const isPausedAfterClose = Boolean(window.__LX_ENGINE__?.isOverlayPaused?.());
      const tAfterClose = window.__LX_ENGINE__?.getTimeline?.()?.cycleTime ?? 0;
      return {
        dialogOpened: Boolean(dlg),
        isPausedWhileOpen,
        isPausedAfterClose,
        timelineDeltaWhileOpenSec: Number(Math.abs(tDuring - tBefore).toFixed(4)),
        timelineResumedAfterClose: tAfterClose !== tDuring,
      };
    })()`);

    // Test WebGL context failure fallback (must display same-art static landscape + goat, NEVER blank!)
    report.contextLossFallback = await evalJS(`(async () => {
      window.__LX_HERO_DEBUG__?.triggerContextLoss?.();
      await new Promise((r) => setTimeout(r, 300));
      return {
        landscapeMode: document.getElementById('top')?.getAttribute('data-landscape-mode'),
        staticLandscapePresent: Boolean(document.querySelector('[data-landscape-static-layer="true"]')),
        staticGoatPresent: Boolean(document.querySelector('[data-artwork="goat-01-fallback"]')),
      };
    })()`);

    // Network transfer summary
    report.transferBytes = await evalJS(`performance.getEntriesByType('resource').reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0)`);

    const outJson = path.join(OUT_DIR, `${mode === 'baseline' ? 'baseline-before' : 'optimized-after'}.json`);
    fs.writeFileSync(outJson, JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));

    if (report.consoleErrors.length || report.pageExceptions.length || report.failedRequests.length) {
      process.exitCode = 1;
    }
  }
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { preview.kill(); } catch {}
  await sleep(300);
}
