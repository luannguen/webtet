/**
 * Isolated Chrome Headless CDP QA for letter-ui-258 prototype & all 6 SVGs (LX-V2-LETTER-INTAKE-01).
 * - Serves ONLY docs/art-references/loc-xuan-v2/production-sources/ on 127.0.0.1:4193 (no app runtime touched).
 * - Synthetic test data only; zero storage, zero real orders, zero external network.
 * - Tests desktop (1440x900), mobile (390x844), reduced-motion, Vietnamese simulated typing/multiline wrap,
 *   caret-following pen trajectory, synthetic IME composition hide/show, validation, open/close/seal flow,
 *   and captures frames for animated pen GIF + visual screenshots.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const WT = 'f:\\code duan\\webtet-letter-258';
const ROOT = path.join(WT, 'docs', 'art-references', 'loc-xuan-v2', 'production-sources');
const OUT = 'f:\\code duan\\web tet\\.staging\\lx-v2\\letter-258\\cdp';
const PROF = 'f:\\code duan\\web tet\\.staging\\lx-v2\\letter-258\\_prof';
fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(PROF, { recursive: true, force: true });

const PORT = 4193;
const CDP_PORT = 9253;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.md': 'text/markdown; charset=utf-8',
};

const SVG_GALLERY_HTML = `<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><style>
body{margin:0;background:#1a0608;color:#ffe4a0;font:600 13px/1.3 sans-serif;padding:18px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.card{background:#2d0c0f;border:1px solid #96662c;border-radius:10px;padding:10px}
.box{height:210px;display:flex;align-items:center;justify-content:center;border-radius:6px;margin-top:6px;background:repeating-conic-gradient(#3b3b3b 0% 25%,#262626 0% 50%) 50%/16px 16px}
.box.ivory{background:#fff1d6}
img{max-width:94%;max-height:94%;object-fit:contain}
.stack{position:relative;width:300px;height:180px}
.stack img{position:absolute;left:0;top:0;width:100%;max-width:none;max-height:none}
</style>
<div>ALL 6 SVG EDITABLE VECTORS RENDERED IN CHROME (LETTER-257 x4 + LETTER-UI-258 x2 + COMBINED ENVELOPE STACK)</div>
<div class="grid">
  <div class="card">1. letter-257/envelope/03-back.svg (800x480)<div class="box"><img src="/letter-257/envelope/03-back.svg"></div></div>
  <div class="card">2. letter-257/envelope/04-front-pocket.svg (800x480)<div class="box"><img src="/letter-257/envelope/04-front-pocket.svg"></div></div>
  <div class="card">3. letter-257/envelope/05-flap.svg (800x300, hinge y=9)<div class="box"><img src="/letter-257/envelope/05-flap.svg"></div></div>
  <div class="card">4. letter-257/seal/02-goat-wax-seal.svg (160x160)<div class="box ivory"><img src="/letter-257/seal/02-goat-wax-seal.svg"></div></div>
  <div class="card">5. letter-ui-258/art/03-paper-corner.svg (140x140) + 04-receipt-divider.svg (320x14)<div class="box ivory" style="flex-direction:column;gap:14px"><img src="/letter-ui-258/art/03-paper-corner.svg" style="height:125px"><img src="/letter-ui-258/art/04-receipt-divider.svg" style="width:90%;height:20px"></div></div>
  <div class="card">6. ENVELOPE 3-LAYER STACK ALIGNMENT (back + pocket + flap + seal)<div class="box"><div class="stack"><img src="/letter-257/envelope/03-back.svg"><img src="/letter-257/envelope/04-front-pocket.svg"><img src="/letter-257/envelope/05-flap.svg"><img src="/letter-257/seal/02-goat-wax-seal.svg" style="width:20%;left:40%;top:50%"></div></div></div>
</div></html>`;

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/__svg_audit.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(SVG_GALLERY_HTML);
    return;
  }
  const fp = path.normpath ? path.normpath(path.join(ROOT, urlPath)) : path.normalize(path.join(ROOT, urlPath));
  if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(fp).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});

await new Promise((res) => server.listen(PORT, '127.0.0.1', res));

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${CDP_PORT}`,
  `--user-data-dir=${PROF}`,
  '--no-first-run',
  '--disable-background-networking',
  '--window-size=1440,900',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitUp(url, tries = 45) {
  for (let i = 0; i < tries; i++) {
    try { if ((await fetch(url)).ok) return; } catch {}
    await sleep(250);
  }
  throw new Error(`Timeout waiting for ${url}`);
}

let ws;
const report = {
  consoleErrors: [],
  pageExceptions: [],
  failedRequests: [],
  loadedUrls: [],
  svgGalleryOk: false,
  desktop: {},
  typingAndPen: { frames: [] },
  imeSynthetic: {},
  validationAndSeal: {},
  mobile: {},
  reducedMotion: {},
};

try {
  await waitUp(`http://127.0.0.1:${CDP_PORT}/json/version`);
  const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
  const pageTarget = targets.find((x) => x.type === 'page');
  ws = new WebSocket(pageTarget.webSocketUrl || pageTarget.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let seq = 1;
  const pending = new Map();
  const listeners = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data.toString());
    if (m.id && pending.has(m.id)) { const fn = pending.get(m.id); pending.delete(m.id); fn(m); }
    else if (m.method && listeners.has(m.method)) { for (const cb of listeners.get(m.method)) cb(m.params); }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = seq++;
    pending.set(id, (m) => m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result));
    ws.send(JSON.stringify({ id, method, params }));
  });
  const on = (method, cb) => { if (!listeners.has(method)) listeners.set(method, []); listeners.get(method).push(cb); };
  const evalJS = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });

  on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') report.consoleErrors.push(p.args.map((a) => a.value || a.description).join(' ')); });
  on('Runtime.exceptionThrown', (p) => report.pageExceptions.push(p.exceptionDetails?.text || 'exception'));
  on('Network.loadingFailed', (p) => { if (!p.canceled) report.failedRequests.push(`${p.errorText}`); });
  on('Network.requestWillBeSent', (p) => report.loadedUrls.push(p.request.url));

  async function snap(file, clip) {
    const params = { format: 'png' };
    if (clip) params.clip = clip;
    const { data } = await send('Page.captureScreenshot', params);
    fs.writeFileSync(path.join(OUT, file), Buffer.from(data, 'base64'));
  }

  // 1. Render & screenshot SVG audit gallery
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 560, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/__svg_audit.html` });
  await sleep(900);
  report.svgGalleryOk = await evalJS(`Array.from(document.querySelectorAll('img')).every(i => i.complete && i.naturalWidth > 0)`);
  await snap('svg_gallery.png');

  // 2. Open isolated prototype on Desktop 1440x900
  report.loadedUrls = [];
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/letter-ui-258/prototype/index.html` });
  await sleep(1100);

  report.desktop.initial = await evalJS(`(() => {
    const imgs = Array.from(document.querySelectorAll('img')).map(i => ({
      src: i.getAttribute('src'),
      complete: i.complete,
      natural: [i.naturalWidth, i.naturalHeight],
      visible: getComputedStyle(i).display !== 'none',
    }));
    const paper = document.querySelector('.paper')?.getBoundingClientRect();
    const receipt = document.querySelector('.receipt')?.getBoundingClientRect();
    const pen = document.querySelector('.pen');
    const penRect = pen?.getBoundingClientRect();
    return {
      dialogOpen: document.querySelector('#letter')?.open,
      allImgsLoaded: imgs.every(x => x.complete && x.natural[0] > 0),
      imgCount: imgs.length,
      imgs,
      paperW: Math.round(paper?.width || 0),
      receiptW: Math.round(receipt?.width || 0),
      ratio: paper && receipt ? Number((paper.width / receipt.width).toFixed(2)) : 0,
      penVisible: pen?.classList.contains('visible'),
      penLeft: pen?.style.left,
      penTop: pen?.style.top,
      penRect: penRect ? { l: Math.round(penRect.left), t: Math.round(penRect.top), w: Math.round(penRect.width), h: Math.round(penRect.height) } : null,
      unitText: document.querySelector('#unit')?.textContent,
      totalText: document.querySelector('#total')?.textContent,
      localStorageLen: localStorage.length,
    };
  })()`);
  await snap('proto_desktop_open.png');

  // 3. Test typing Vietnamese in customerName + caret tracking
  const readPen = () => evalJS(`(() => {
    const p = document.querySelector('.pen');
    const a = document.activeElement;
    return {
      activeName: a?.getAttribute('name') || a?.tagName,
      valueLen: a?.value?.length ?? 0,
      selEnd: a?.selectionEnd ?? -1,
      visible: p?.classList.contains('visible'),
      left: parseFloat(p?.style.left || 'NaN'),
      top: parseFloat(p?.style.top || 'NaN'),
    };
  })()`);

  await evalJS(`(() => { const f = document.querySelector('[name="customerName"]'); f.focus(); f.value = ''; f.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  await sleep(220);
  const nameStart = await readPen();
  await send('Input.insertText', { text: 'Nguyễn Thị Ánh Dương' });
  await sleep(260);
  const nameEnd = await readPen();
  report.typingAndPen.customerName = { start: nameStart, end: nameEnd, movedX: Number((nameEnd.left - nameStart.left).toFixed(1)) };

  // 4. Test multiline Vietnamese typing in giftMessage & capture 18 frames for animated GIF
  await evalJS(`(() => { const f = document.querySelector('[name="giftMessage"]'); f.focus(); f.value = ''; f.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  await sleep(220);
  const paperClip = await evalJS(`(() => { const r = document.querySelector('.paper').getBoundingClientRect(); return { x: Math.max(0, Math.floor(r.left - 12)), y: Math.max(0, Math.floor(r.top + 320)), width: Math.ceil(r.width + 24), height: Math.ceil(r.height - 310), scale: 1 }; })()`);

  const chunks = [
    'Kính chúc ', 'Quý khách ', 'năm mới ', 'Đinh Mùi 2027',
    '\n', 'An khang ', 'thịnh vượng, ', 'vạn sự ', 'như ý!',
    '\n', 'Ấm áp sum vầy ', 'bên gia đình ', 'thân yêu.'
  ];
  let frameIdx = 0;
  report.typingAndPen.frames.push({ idx: frameIdx, chunk: '<empty>', pen: await readPen() });
  await snap(`pen_frame_${String(frameIdx++).padStart(2, '0')}.png`, paperClip);

  for (const ch of chunks) {
    if (ch === '\n') {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    } else {
      await send('Input.insertText', { text: ch });
    }
    await sleep(190);
    report.typingAndPen.frames.push({ idx: frameIdx, chunk: ch, pen: await readPen() });
    await snap(`pen_frame_${String(frameIdx++).padStart(2, '0')}.png`, paperClip);
  }
  // Test Backspace delete (3 chars)
  for (let i = 0; i < 3; i++) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
  }
  await sleep(220);
  const afterDelete = await readPen();
  report.typingAndPen.frames.push({ idx: frameIdx, chunk: '<backspace x3>', pen: afterDelete });
  await snap(`pen_frame_${String(frameIdx++).padStart(2, '0')}.png`, paperClip);
  report.typingAndPen.counterText = await evalJS(`document.querySelector('#count')?.textContent`);
  report.typingAndPen.multilineWrapTopSpan = (() => {
    const ys = report.typingAndPen.frames.map((f) => f.pen.top).filter((v) => !Number.isNaN(v));
    return Number((Math.max(...ys) - Math.min(...ys)).toFixed(1));
  })();

  // 5. Synthetic IME compositionstart/end test
  report.imeSynthetic = await evalJS(`(async () => {
    const f = document.querySelector('[name="giftMessage"]');
    f.focus();
    await new Promise(r => setTimeout(r, 150));
    const before = document.querySelector('.pen').classList.contains('visible');
    document.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: 'a' }));
    await new Promise(r => setTimeout(r, 80));
    const during = document.querySelector('.pen').classList.contains('visible');
    document.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'á' }));
    await new Promise(r => setTimeout(r, 150));
    const after = document.querySelector('.pen').classList.contains('visible');
    return { before, during, after, note: 'Synthetic CompositionEvent (not physical OS IME driver)' };
  })()`);

  // 6. Test corporate toggle, edition switch & validation + sealed state + reopen + close/open
  report.validationAndSeal.corporate = await evalJS(`(() => {
    const corp = document.querySelector('input[name="type"][value="corporate"]');
    corp.click();
    return {
      companyHidden: document.querySelector('#company').hidden,
      qty: document.querySelector('[name="quantity"]').value,
      discount: document.querySelector('#discount').textContent,
      total: document.querySelector('#total').textContent,
    };
  })()`);
  report.validationAndSeal.editionSwitch = await evalJS(`(() => {
    const sel = document.querySelector('[name="editionId"]');
    sel.value = 'ngoc-bich';
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    const visNgoc = document.querySelector('.product').style.visibility;
    const titleNgoc = document.querySelector('#editionName').textContent;
    sel.value = 'son-son';
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('input[name="type"][value="personal"]').click();
    return { titleNgoc, productVisibilityOnNonSonSon: visNgoc };
  })()`);

  // Submit with missing phone/address -> expect error
  report.validationAndSeal.emptySubmit = await evalJS(`(() => {
    document.querySelector('.send').click();
    return {
      errorText: document.querySelector('#error').textContent,
      focusedName: document.activeElement?.getAttribute('name'),
      doneClass: document.querySelector('.scene').classList.contains('done'),
    };
  })()`);

  // Fill synthetic data & submit -> sealed envelope + goat wax seal!
  report.validationAndSeal.validSubmit = await evalJS(`(() => {
    const p = document.querySelector('[name="phone"]');
    const a = document.querySelector('[name="address"]');
    p.value = '0900000000';
    a.value = '123 Đường Hoa Xuân, Quận 1, TP.HCM';
    p.dispatchEvent(new Event('input', { bubbles: true }));
    a.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.send').click();
    return {
      doneClass: document.querySelector('.scene').classList.contains('done'),
      sealedHidden: document.querySelector('.sealed').hidden,
      sealedTitle: document.querySelector('.sealed h2')?.textContent,
      localStorageLen: localStorage.length,
    };
  })()`);
  await sleep(300);
  await snap('proto_desktop_sealed.png');

  // Test Again + Close + Reopen envelope
  report.validationAndSeal.reopenFlow = await evalJS(`(() => {
    document.querySelector('#again').click();
    const afterAgainSealedHidden = document.querySelector('.sealed').hidden;
    document.querySelector('.close').click();
    const afterCloseDialogOpen = document.querySelector('#letter').open;
    document.querySelector('#open').click();
    const afterReopenDialogOpen = document.querySelector('#letter').open;
    return { afterAgainSealedHidden, afterCloseDialogOpen, afterReopenDialogOpen };
  })()`);

  // 7. Mobile 390x844 test
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.reload', { ignoreCache: true });
  await sleep(1000);
  report.mobile = await evalJS(`(() => {
    const dlg = document.querySelector('#letter');
    const envDisplay = getComputedStyle(document.querySelector('.env')).display;
    const penVisible = document.querySelector('.pen').classList.contains('visible');
    const paperR = document.querySelector('.paper').getBoundingClientRect();
    const receiptR = document.querySelector('.receipt').getBoundingClientRect();
    const inputFontSize = parseFloat(getComputedStyle(document.querySelector('[name="phone"]')).fontSize);
    return {
      dialogOpen: dlg.open,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      singleColumnStacked: receiptR.top >= paperR.bottom - 4,
      envDisplay,
      penVisible,
      inputFontSizePx: inputFontSize,
    };
  })()`);
  await snap('proto_mobile_open.png');
  await evalJS(`document.querySelector('#letter').scrollTop = 760`);
  await sleep(250);
  await snap('proto_mobile_receipt.png');

  // 8. Reduced Motion check
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.reload', { ignoreCache: true });
  await sleep(900);
  report.reducedMotion = await evalJS(`({
    penDisplay: getComputedStyle(document.querySelector('.pen')).display,
    flapAnimName: getComputedStyle(document.querySelector('.flap')).animationName,
  })`);

  fs.writeFileSync(path.join(OUT, 'qa_prototype_258.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({
    consoleErrors: report.consoleErrors,
    pageExceptions: report.pageExceptions,
    failedRequests: report.failedRequests,
    svgGalleryOk: report.svgGalleryOk,
    desktopLoaded: report.desktop.initial.allImgsLoaded,
    desktopRatio: report.desktop.initial.ratio,
    customerNameMovedX: report.typingAndPen.customerName.movedX,
    multilineWrapTopSpan: report.typingAndPen.multilineWrapTopSpan,
    frameCount: report.typingAndPen.frames.length,
    imeSynthetic: report.imeSynthetic,
    validationAndSeal: report.validationAndSeal,
    mobile: report.mobile,
    reducedMotion: report.reducedMotion,
  }, null, 2));

  if (report.consoleErrors.length || report.pageExceptions.length || report.failedRequests.length || !report.svgGalleryOk || !report.desktop.initial.allImgsLoaded) {
    process.exitCode = 1;
  }
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { server.close(); } catch {}
  await sleep(300);
}
