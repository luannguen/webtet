// Phase 3A: Captures real-website Three.js HeroLandscapePass overlay comparing Baseline proxy vs Forma roof candidate
// across camera presets using local Vite + headless Chrome CDP (zero new dependencies).
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const REPO = resolve(ROOT, '../../../../../..');
const EV = join(ROOT, 'evidence');
const TMP = join(ROOT, '.tmp-overlay');
mkdirSync(EV, { recursive: true });
mkdirSync(TMP, { recursive: true });

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const chromeExe = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chromeExe) throw new Error('No local Chrome/Edge binary found for overlay capture');

const VITE_PORT = 5179;
const CDP_PORT = 9239;
const BASE_URL = `http://127.0.0.1:${VITE_PORT}`;
const PAGE_PATH = '/docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/forma-tooling-266/scripts/pavilion-overlay.html';

async function waitForHttp(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((ok, fail) => {
      this.ws.addEventListener('open', ok);
      this.ws.addEventListener('error', fail);
    });
    this.events = [];
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.method) this.events.push(msg);
      if (msg.id && this.pending.has(msg.id)) {
        const { ok, fail } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) fail(new Error(msg.error.message));
        else ok(msg.result);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((ok, fail) => {
      this.pending.set(id, { ok, fail });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { this.ws.close(); }
}

const vite = spawn(process.execPath, [join(REPO, 'node_modules/vite/bin/vite.js'), '--port', String(VITE_PORT), '--host', '127.0.0.1', '--strictPort'], {
  cwd: REPO, stdio: 'pipe', windowsHide: true,
});
const chromeProfile = join(TMP, 'chrome-prof');
mkdirSync(chromeProfile, { recursive: true });
const chrome = spawn(chromeExe, [
  '--headless=new',
  `--remote-debugging-port=${CDP_PORT}`,
  `--user-data-dir=${chromeProfile}`,
  '--window-size=1440,900',
  '--enable-webgl',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--no-first-run',
  '--no-default-browser-check',
  'about:blank',
], { stdio: 'pipe', windowsHide: true });

try {
  await waitForHttp(`${BASE_URL}${PAGE_PATH}`);
  await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/list`);
  const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page');
  if (!pageTarget) throw new Error('No Chrome page target found');

  const cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const shots = [
    { key: 'center', query: '?preset=center&mode=both&t=0', label: 'Center Camera (Full Website Scene, t=0.00s)' },
    { key: 'elevated', query: '?preset=elevated&mode=both&t=0', label: 'Elevated Camera (Full Website Scene, t=0.00s)' },
    { key: 'zoom-perch', query: '?preset=zoom&mode=both&t=0', label: 'Pavilion Zoom: Baseline Cyan vs Forma Gold (t=0.00s Perch)' },
    { key: 'zoom-release', query: '?preset=zoom&mode=forma&t=1.50', label: 'Pavilion Zoom: Forma Roof + Phoenix Release (t=1.50s)' },
  ];

  const qaMeta = [];
  for (const s of shots) {
    cdp.events.length = 0;
    await cdp.send('Page.navigate', { url: `${BASE_URL}${PAGE_PATH}${s.query}` });
    const t0 = Date.now();
    let state = null;
    let lastHud = '';
    while (Date.now() - t0 < 60000) {
      const ev = await cdp.send('Runtime.evaluate', { expression: 'JSON.stringify({ready: window.__OVERLAY_READY__ || null, err: window.__OVERLAY_ERROR__ || null, hud: document.getElementById("hud")?.textContent || ""})', returnByValue: true });
      const parsed = ev.result?.value ? JSON.parse(ev.result.value) : {};
      lastHud = parsed.hud || '';
      if (parsed.err) throw new Error(`Page runtime error on ${s.key}: ${parsed.err}`);
      if (parsed.ready) { state = parsed.ready; break; }
      await new Promise((r) => setTimeout(r, 300));
    }
    if (!state) {
      const errs = cdp.events
        .filter((e) => e.method === 'Runtime.exceptionThrown' || e.method === 'Log.entryAdded' || (e.method === 'Runtime.consoleAPICalled' && e.params?.type !== 'debug'))
        .map((e) => ({ m: e.method, url: e.params?.entry?.url, p: e.params?.entry?.text || e.params?.exceptionDetails?.text || e.params?.exceptionDetails?.exception?.description || e.params?.args?.map((a) => a.value || a.description) }));
      throw new Error(`Overlay did not become ready for ${s.key} (hud="${lastHud}"). Errors: ${JSON.stringify(errs)}`);
    }
    await new Promise((r) => setTimeout(r, 150));
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const outFile = join(TMP, `${s.key}.png`);
    writeFileSync(outFile, Buffer.from(shot.data, 'base64'));
    qaMeta.push({ ...s, state });
  }
  cdp.close();

  // Stitch crisp 2x2 contact sheet (1440x900 -> 2x2 grid at 960x600 tiles = 1920x1200) via PIL
  const pyCode = [
    'from PIL import Image',
    'import sys',
    'files = sys.argv[1:5]',
    'out = sys.argv[5]',
    'tw, th = 960, 600',
    'sheet = Image.new("RGB", (tw*2, th*2), (16, 8, 10))',
    'for idx, fp in enumerate(files):',
    '    im = Image.open(fp).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)',
    '    sheet.paste(im, ((idx % 2) * tw, (idx // 2) * th))',
    'sheet.save(out, optimize=True)',
  ].join('\n');
  const sheetPath = join(EV, 'pavilion-overlay-4cameras.png');
  execFileSync('python', ['-c', pyCode, ...shots.map((s) => join(TMP, `${s.key}.png`)), sheetPath], { stdio: 'inherit' });
  console.log(JSON.stringify({ ok: true, output: 'evidence/pavilion-overlay-4cameras.png', shots: qaMeta }, null, 2));
} finally {
  try { chrome.kill(); } catch {}
  try { vite.kill(); } catch {}
  setTimeout(() => { try { rmSync(TMP, { recursive: true, force: true }); } catch {} }, 400);
}
