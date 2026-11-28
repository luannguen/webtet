/**
 * Packs Blender 5.3 Cycles renders from .staging/lx-v2/product-260/ into:
 *  1. asset/seasonal/spring-2027/product/studio-closed-{id}.webp (840x840 RGBA)
 *  2. asset/seasonal/spring-2027/product/opened-{id}.webp (840x840 RGBA)
 *  3. asset/seasonal/spring-2027/product/unbox-strip-{id}.webp (4x3 grid of 440x440 RGBA frames 0%..100%)
 *  4. Compact (< 800 KB) WebP QA evidence boards in docs/evidence/loc-xuan-v2/LX-V2-PRODUCT-01/:
 *     - sheet-pilot-son-son.webp
 *     - sheet-all-4-editions-closed-open.webp
 * Preserves all 4 original closed concept artworks (edition-*.webp) 100% untouched!
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const STAGING = path.join(ROOT, '.staging', 'lx-v2', 'product-260');
const PRODUCT_DIR = path.join(ROOT, 'asset', 'seasonal', 'spring-2027', 'product');
const EVIDENCE_DIR = path.join(ROOT, 'docs', 'evidence', 'loc-xuan-v2', 'LX-V2-PRODUCT-01');
fs.mkdirSync(PRODUCT_DIR, { recursive: true });
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

const EDITIONS = [
  { id: 'son-son', name: 'Sơn Son Hồng Phúc (6 món · 36×28×12 cm)' },
  { id: 'ngoc-bich', name: 'Ngọc Bích An Khang (8 món · 38×30×13 cm)' },
  { id: 'hoang-kim', name: 'Hoàng Kim Thịnh Vượng (10 món · 40×31×13 cm)' },
  { id: 'tram-huong', name: 'Trầm Hương Phú Quý (12 món · 44×34×14 cm)' },
];

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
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
          if (msg.error) p.reject(new Error(msg.error.message));
          else p.resolve(msg.result);
        }
      }
    });
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || JSON.stringify(res.exceptionDetails));
    return res.result?.value;
  }
  close() {
    this.ws.close();
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const toDataUrl = (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === '.webp' ? 'image/webp' : ext === '.jpg' ? 'image/jpeg' : 'image/png';
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
};

async function convertSingleToWebp(cdp, srcPath, outPath, w, h, quality = 0.88) {
  const dataUrl = toDataUrl(srcPath);
  const out = await cdp.eval(`(async () => {
    const img = new Image();
    img.src = ${JSON.stringify(dataUrl)};
    await img.decode();
    const c = document.createElement('canvas');
    c.width = ${w}; c.height = ${h};
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, ${w}, ${h});
    ctx.drawImage(img, 0, 0, ${w}, ${h});
    return c.toDataURL('image/webp', ${quality});
  })()`);
  fs.writeFileSync(outPath, Buffer.from(out.replace(/^data:image\/webp;base64,/, ''), 'base64'));
}

async function packSpriteStrip(cdp, framePaths, outPath, frameSize = 440, cols = 4, rows = 3, quality = 0.84) {
  const urls = framePaths.map((p) => toDataUrl(p));
  const out = await cdp.eval(`(async () => {
    const urls = ${JSON.stringify(urls)};
    const c = document.createElement('canvas');
    c.width = ${cols * frameSize};
    c.height = ${rows * frameSize};
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    for (let i = 0; i < urls.length; i++) {
      const img = new Image();
      img.src = urls[i];
      await img.decode();
      const col = i % ${cols};
      const row = Math.floor(i / ${cols});
      ctx.drawImage(img, col * ${frameSize}, row * ${frameSize}, ${frameSize}, ${frameSize});
    }
    return c.toDataURL('image/webp', ${quality});
  })()`);
  fs.writeFileSync(outPath, Buffer.from(out.replace(/^data:image\/webp;base64,/, ''), 'base64'));
}

async function composeWebpSheet(cdp, outPath, title, tiles, tileW, tileH, cols, quality = 0.84) {
  const rows = Math.ceil(tiles.length / cols);
  const pad = 16;
  const headerH = 52;
  const labelH = 28;
  const totalW = cols * tileW + (cols + 1) * pad;
  const totalH = headerH + rows * (tileH + labelH + pad) + pad;
  const payload = tiles.map((t) => ({ label: t.label, bg: t.bg || '#230508', src: toDataUrl(t.file) }));

  const out = await cdp.eval(`(async () => {
    const tiles = ${JSON.stringify(payload)};
    const c = document.createElement('canvas');
    c.width = ${totalW}; c.height = ${totalH};
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#140204';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#FFE4A0';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(${JSON.stringify(title)}, ${pad}, 34);
    for (let i = 0; i < tiles.length; i++) {
      const col = i % ${cols};
      const row = Math.floor(i / ${cols});
      const x = ${pad} + col * (${tileW} + ${pad});
      const y = ${headerH} + row * (${tileH} + ${labelH} + ${pad});
      const grad = ctx.createRadialGradient(x + ${tileW} / 2, y + ${tileH} * 0.48, 20, x + ${tileW} / 2, y + ${tileH} / 2, ${tileW} * 0.65);
      grad.addColorStop(0, '#44090e');
      grad.addColorStop(1, '#1d0305');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, ${tileW}, ${tileH});
      const img = new Image();
      img.src = tiles[i].src;
      await img.decode();
      const s = Math.min((${tileW} - 12) / img.width, (${tileH} - 12) / img.height);
      const dw = img.width * s, dh = img.height * s;
      ctx.drawImage(img, x + (${tileW} - dw) / 2, y + (${tileH} - dh) / 2, dw, dh);
      ctx.strokeStyle = 'rgba(233,184,77,0.48)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, ${tileW}, ${tileH});
      ctx.fillStyle = '#FFF1D6';
      ctx.font = '13px sans-serif';
      ctx.fillText(tiles[i].label, x + 6, y + ${tileH} + 19);
    }
    return c.toDataURL('image/webp', ${quality});
  })()`);
  fs.writeFileSync(outPath, Buffer.from(out.replace(/^data:image\/webp;base64,/, ''), 'base64'));
}

async function main() {
  const chromeBin = findChrome();
  const port = 9358;
  const userDataDir = path.join(ROOT, '.tmp-cdp-pack-prod');
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}

  const chrome = spawn(
    chromeBin,
    [`--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, '--headless=new', '--no-first-run'],
    { stdio: 'ignore' },
  );

  let cdp = null;
  try {
    let target = null;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/json/list`);
        const list = await res.json();
        target = list.find((t) => t.type === 'page');
        if (target?.webSocketDebuggerUrl) break;
      } catch {}
      await sleep(150);
    }
    if (!target) throw new Error('Chrome CDP failed');
    cdp = new CDPClient(target.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Runtime.enable');

    const packedAssets = {};
    for (const ed of EDITIONS) {
      const closedPng = path.join(STAGING, `${ed.id}_closed_00.png`);
      const openPng = path.join(STAGING, `${ed.id}_open_100.png`);
      const closedWebp = path.join(PRODUCT_DIR, `studio-closed-${ed.id}.webp`);
      const openWebp = path.join(PRODUCT_DIR, `opened-${ed.id}.webp`);
      const stripWebp = path.join(PRODUCT_DIR, `unbox-strip-${ed.id}.webp`);

      await convertSingleToWebp(cdp, closedPng, closedWebp, 840, 840, 0.88);
      await convertSingleToWebp(cdp, openPng, openWebp, 840, 840, 0.88);

      const framePaths = [closedPng];
      for (let fi = 1; fi <= 10; fi++) {
        framePaths.push(path.join(STAGING, `strip_${ed.id}`, `f_${String(fi).padStart(2, '0')}.png`));
      }
      framePaths.push(openPng);
      await packSpriteStrip(cdp, framePaths, stripWebp, 440, 4, 3, 0.84);

      packedAssets[ed.id] = {
        conceptArtPreserved: {
          path: `asset/seasonal/spring-2027/product/edition-${ed.id}.webp`,
          bytes: fs.statSync(path.join(PRODUCT_DIR, `edition-${ed.id}.webp`)).size,
          sha256: sha256File(path.join(PRODUCT_DIR, `edition-${ed.id}.webp`)),
        },
        studioClosed: {
          path: `asset/seasonal/spring-2027/product/studio-closed-${ed.id}.webp`,
          bytes: fs.statSync(closedWebp).size,
          sha256: sha256File(closedWebp),
        },
        studioOpened: {
          path: `asset/seasonal/spring-2027/product/opened-${ed.id}.webp`,
          bytes: fs.statSync(openWebp).size,
          sha256: sha256File(openWebp),
        },
        unboxStrip12: {
          path: `asset/seasonal/spring-2027/product/unbox-strip-${ed.id}.webp`,
          grid: '4x3 (12 frames @ 440x440)',
          bytes: fs.statSync(stripWebp).size,
          sha256: sha256File(stripWebp),
        },
      };
      console.log(`[PACK] ${ed.id}: closed=${Math.round(packedAssets[ed.id].studioClosed.bytes / 1024)}KB open=${Math.round(packedAssets[ed.id].studioOpened.bytes / 1024)}KB strip12=${Math.round(packedAssets[ed.id].unboxStrip12.bytes / 1024)}KB`);
    }

    // Evidence Board 1: Son Son Pilot Review (Reference + 0%/25%/50%/75%/100% + 3 Macro Close-ups!)
    const pilotSheet = path.join(EVIDENCE_DIR, 'sheet-pilot-son-son.webp');
    await composeWebpSheet(
      cdp,
      pilotSheet,
      'PRODUCT-01 PILOT — SƠN SON HỒNG PHÚC (SAME MODEL · SAME CAMERA · CYCLES 5.3 · QA PASS minZ=0.0)',
      [
        { label: '1. Reference Concept Art (edition-son-son.webp · Preserved)', file: path.join(PRODUCT_DIR, 'edition-son-son.webp') },
        { label: '2. Upgraded Same-Model Closed (0% · Grounded Z=0)', file: path.join(STAGING, 'son-son_closed_00.png') },
        { label: '3. Continuous Hinge Opening (50% · Clasp Open)', file: path.join(STAGING, 'son-son_open_50.png') },
        { label: '4. Upgraded Same-Model Open (100% · 6 Vessels)', file: path.join(STAGING, 'son-son_open_100.png') },
        { label: '5. Macro: Brocade Bow + Inlaid Jade Nón Lá + Tassel', file: path.join(STAGING, 'son-son_closeup_bow_jade.png') },
        { label: '6. Macro: Fine Rattan + Articulated Clasp + Apricot Pins', file: path.join(STAGING, 'son-son_closeup_weave_clasp.png') },
        { label: '7. Macro: Deep Burgundy Velvet + 6 Specialty Vessels', file: path.join(STAGING, 'son-son_closeup_vessels.png') },
        { label: '8. Top-Down Plan View (Zero Clipping · 3×2 Compartments)', file: path.join(STAGING, 'son-son_open_top.png') },
      ],
      400,
      360,
      4,
      0.84,
    );

    // Evidence Board 2: All 4 Editions Same-Model Closed (0%) vs Open (100%)
    const all4Sheet = path.join(EVIDENCE_DIR, 'sheet-all-4-editions-closed-open.webp');
    await composeWebpSheet(
      cdp,
      all4Sheet,
      'PRODUCT-01 ALL 4 EDITIONS — SAME-MODEL CLOSED (0%) vs OPEN (100%) · 6 / 8 / 10 / 12 SPECIALTIES',
      [
        { label: '1A. Sơn Son Hồng Phúc · Closed (0%)', file: path.join(STAGING, 'son-son_closed_00.png') },
        { label: '1B. Sơn Son Hồng Phúc · Open (100% · 6 món)', file: path.join(STAGING, 'son-son_open_100.png') },
        { label: '2A. Ngọc Bích An Khang · Closed (0%)', file: path.join(STAGING, 'ngoc-bich_closed_00.png') },
        { label: '2B. Ngọc Bích An Khang · Open (100% · 8 món)', file: path.join(STAGING, 'ngoc-bich_open_100.png') },
        { label: '3A. Hoàng Kim Thịnh Vượng · Closed (0%)', file: path.join(STAGING, 'hoang-kim_closed_00.png') },
        { label: '3B. Hoàng Kim Thịnh Vượng · Open (100% · 10 món)', file: path.join(STAGING, 'hoang-kim_open_100.png') },
        { label: '4A. Trầm Hương Phú Quý · Closed (0%)', file: path.join(STAGING, 'tram-huong_closed_00.png') },
        { label: '4B. Trầm Hương Phú Quý · Open (100% · 12 món)', file: path.join(STAGING, 'tram-huong_open_100.png') },
      ],
      390,
      370,
      4,
      0.84,
    );

    // Merge packed asset hashes into manifest_product01.json
    const manifestPath = path.join(EVIDENCE_DIR, 'manifest_product01.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const ed of manifest.editions) {
      ed.assets = packedAssets[ed.id];
    }
    manifest.evidenceBoards = {
      pilotSonSon: {
        path: 'docs/evidence/loc-xuan-v2/LX-V2-PRODUCT-01/sheet-pilot-son-son.webp',
        bytes: fs.statSync(pilotSheet).size,
        sha256: sha256File(pilotSheet),
      },
      all4EditionsClosedOpen: {
        path: 'docs/evidence/loc-xuan-v2/LX-V2-PRODUCT-01/sheet-all-4-editions-closed-open.webp',
        bytes: fs.statSync(all4Sheet).size,
        sha256: sha256File(all4Sheet),
      },
    };
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

    console.log('[PACK] DONE!', JSON.stringify({
      pilotSheetKB: Math.round(fs.statSync(pilotSheet).size / 1024),
      all4SheetKB: Math.round(fs.statSync(all4Sheet).size / 1024),
    }));
  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGKILL');
    await sleep(300);
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
