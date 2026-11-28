/**
 * Comprehensive Real-Application Chrome Headless CDP QA for LX-V2-LETTER-IMPLEMENT-01 (v2.5.8).
 * Runs directly against production `vite preview` (dist/). Zero mocks on DOM/layout/fonts/assets.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const WT = 'f:\\code duan\\webtet-letter-impl';
const OUT = 'f:\\code duan\\web tet\\.staging\\lx-v2\\letter-impl\\cdp';
const PROF = 'f:\\code duan\\web tet\\.staging\\lx-v2\\letter-impl\\_prof';
fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(PROF, { recursive: true, force: true });

const PORT = 4195;
const CDP_PORT = 9255;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const preview = spawn(
  process.execPath,
  [path.join(WT, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
  { cwd: WT, stdio: 'ignore' },
);
const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${PROF}`,
    '--no-first-run',
    '--disable-background-networking',
    '--window-size=1440,900',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitUp(url, tries = 50) {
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
  initialUrls: [],
  afterOpenUrls: [],
  lazyLoadAudit: {},
  heroNonRegression: {},
  oldFormRemoved: {},
  ctaRoutes: [],
  fontsAndTypography: {},
  editionsAndDiscounts: {},
  caretAndTyping: { samples: [], maxNibErrorPx: 0 },
  imeSynthetic: {},
  draftValidationStorageAndSeal: {},
  viewports: {},
  reducedMotion: {},
};

try {
  await waitUp(`http://127.0.0.1:${PORT}/`);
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

  let phaseUrls = report.initialUrls;
  on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') report.consoleErrors.push(p.args.map((a) => a.value || a.description).join(' ')); });
  on('Runtime.exceptionThrown', (p) => report.pageExceptions.push(p.exceptionDetails?.text || 'exception'));
  on('Network.loadingFailed', (p) => { if (!p.canceled) report.failedRequests.push(`${p.errorText}`); });
  on('Network.requestWillBeSent', (p) => phaseUrls.push(p.request.url));

  async function snap(file, clip) {
    const params = { format: 'png' };
    if (clip) params.clip = clip;
    const { data } = await send('Page.captureScreenshot', params);
    fs.writeFileSync(path.join(OUT, file), Buffer.from(data, 'base64'));
  }

  // =========================================================================
  // 1. INITIAL HERO LOAD — VERIFY ZERO LAZY LETTER LOAD & ZERO HERO REGRESSION
  // =========================================================================
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(3200);

  const LETTER_PATTERNS = ['OrderLetterDialog', 'KolkerBrush', 'PlaywriteVN', 'title-calligraphy', 'fountain-pen-nib', 'envelope-back', 'goat-wax-seal', 'paper-fiber-tile'];
  const leakedBeforeOpen = [...new Set(report.initialUrls.filter((u) => LETTER_PATTERNS.some((p) => u.includes(p))))];
  const obsoleteGlbs = [...new Set(report.initialUrls.filter((u) => /vietnamese-(dragon|phoenix|swallow).*\.glb/.test(u)))];

  report.lazyLoadAudit.beforeOpenRequestsCount = report.initialUrls.length;
  report.lazyLoadAudit.leakedLetterAssetsInHero = leakedBeforeOpen;

  report.heroNonRegression = await evalJS(`(() => {
    const wrap = document.querySelector('[data-phoenix-mode]');
    const plinth = document.querySelector('[data-bronze-artifact="plinth-v255"] img');
    const canvases = wrap ? wrap.querySelectorAll('canvas').length : 0;
    return {
      dragonMode: wrap?.getAttribute('data-dragon-mode'),
      phoenixMode: wrap?.getAttribute('data-phoenix-mode'),
      creatureWebglCanvases: canvases,
      plinthLoaded: Boolean(plinth && plinth.complete && plinth.naturalWidth > 0),
    };
  })()`);
  report.heroNonRegression.obsoleteCreatureGlbs = obsoleteGlbs;

  report.oldFormRemoved = await evalJS(`(() => {
    const sec = document.getElementById('dat-qua');
    return {
      sectionExists: Boolean(sec),
      formsInsideDatQua: sec ? sec.querySelectorAll('form').length : -1,
      inputsInsideDatQua: sec ? sec.querySelectorAll('input,textarea,select').length : -1,
      personalCtaExists: Boolean(sec?.querySelector('[data-closing-order-personal]')),
      corporateCtaExists: Boolean(sec?.querySelector('[data-closing-order-corporate]')),
      dialogPresentBeforeClick: Boolean(document.getElementById('order-letter-dialog')),
    };
  })()`);
  await snap('hero_before.png');

  // =========================================================================
  // 2. ALL CTA ENTRY PATHS, LAZY ASSET/FONT LOAD & ZERO SCROLL JUMP
  // =========================================================================
  phaseUrls = report.afterOpenUrls;

  // 2a. Hero "Quà Doanh Nghiệp" CTA
  const heroCorp = await evalJS(`(() => {
    const y0 = window.scrollY;
    const btn = Array.from(document.querySelectorAll('#top button')).find((b) => b.textContent?.includes('Quà Doanh Nghiệp'));
    btn.focus();
    btn.click();
    return { y0, btnFound: Boolean(btn) };
  })()`);
  await sleep(1100);

  const heroCorpState = await evalJS(`(() => {
    const dlg = document.getElementById('order-letter-dialog');
    return {
      cta: 'hero-corporate',
      open: Boolean(dlg?.open),
      scrollYDelta: Math.abs(window.scrollY - ${heroCorp.y0}),
      orderType: document.querySelector('input[name="orderType"]:checked')?.value,
      qty: Number(document.querySelector('input[name="quantity"]')?.value),
      companyVisible: Boolean(document.querySelector('input[name="companyName"]')),
    };
  })()`);
  report.ctaRoutes.push(heroCorpState);

  // Check lazy fonts & typography (fixing prototype Georgia accent bug!)
  await evalJS(`document.fonts.ready`);
  await sleep(300);
  report.fontsAndTypography = await evalJS(`(() => {
    const titleH2 = document.getElementById('lx-letter-heading');
    const titleImg = document.querySelector('.lx-letter-title-art');
    const nameInput = document.querySelector('input[name="customerName"]');
    const msgArea = document.querySelector('textarea[name="giftMessage"]');
    const edTitle = document.querySelector('[data-receipt-edition-title]');
    const phoneInput = document.querySelector('input[name="phone"]');
    const loadedFaces = Array.from(document.fonts).filter((f) => f.status === 'loaded').map((f) => f.family);
    return {
      semanticHeadingTag: titleH2?.tagName,
      semanticHeadingText: titleH2?.textContent?.trim(),
      titleImgLoaded: Boolean(titleImg && titleImg.complete && titleImg.naturalWidth === 554 && titleImg.naturalHeight === 146),
      loadedFontFamilies: [...new Set(loadedFaces)],
      handFontLoaded: document.fonts.check('16px "LX Letter Hand"'),
      customerNameFont: nameInput ? getComputedStyle(nameInput).fontFamily : '',
      giftMessageFont: msgArea ? getComputedStyle(msgArea).fontFamily : '',
      editionTitleFont: edTitle ? getComputedStyle(edTitle).fontFamily : '',
      editionTitleHasGeorgia: edTitle ? getComputedStyle(edTitle).fontFamily.toLowerCase().includes('georgia') : true,
      phoneFont: phoneInput ? getComputedStyle(phoneInput).fontFamily : '',
    };
  })()`);
  report.lazyLoadAudit.afterOpenLetterUrls = [...new Set(report.afterOpenUrls.filter((u) => LETTER_PATTERNS.some((p) => u.includes(p)) || u.includes('letter')))];

  // Close via Escape & verify focus restored!
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(250);
  report.ctaRoutes[0].closedByEscape = await evalJS(`!document.getElementById('order-letter-dialog')?.open`);
  report.ctaRoutes[0].focusRestored = await evalJS(`Boolean(document.activeElement?.textContent?.includes('Quà Doanh Nghiệp'))`);

  // 2b. Collection Gallery CTA at mid-page scrollY (MUST NOT jump to #dat-qua!)
  const galBefore = await evalJS(`(() => {
    const sec = document.getElementById('bo-suu-tap');
    sec.scrollIntoView({ behavior: 'instant', block: 'start' });
    return Math.round(window.scrollY);
  })()`);
  await sleep(250);
  await evalJS(`(() => {
    const btn = Array.from(document.querySelectorAll('#bo-suu-tap button')).find((b) => b.textContent?.includes('Chọn Hộp Quà Này'));
    btn.focus();
    btn.click();
  })()`);
  await sleep(450);
  const galOpen = await evalJS(`({
    cta: 'collection-gallery',
    open: Boolean(document.getElementById('order-letter-dialog')?.open),
    scrollBefore: ${galBefore},
    scrollAfter: Math.round(window.scrollY),
    scrollYDelta: Math.abs(Math.round(window.scrollY) - ${galBefore}),
  })`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(250);
  galOpen.scrollDeltaAfterClose = await evalJS(`Math.abs(Math.round(window.scrollY) - ${galBefore})`);
  report.ctaRoutes.push(galOpen);

  // 2c. Chapter 04 Scroll Unboxing CTA (scroll CTA into view first so clicking itself is tested for zero scroll jump!)
  await evalJS(`(() => {
    const btn = Array.from(document.querySelectorAll('#ben-trong-hop button')).find((b) => b.textContent?.includes('Đặt hộp'));
    btn.scrollIntoView({ behavior: 'instant', block: 'center' });
  })()`);
  await sleep(200);
  const ch4Before = await evalJS(`Math.round(window.scrollY)`);
  await evalJS(`(() => {
    const btn = Array.from(document.querySelectorAll('#ben-trong-hop button')).find((b) => b.textContent?.includes('Đặt hộp'));
    btn.focus({ preventScroll: true });
    btn.click();
  })()`);
  await sleep(400);
  const ch4Open = await evalJS(`({
    cta: 'chapter-04-unboxing',
    open: Boolean(document.getElementById('order-letter-dialog')?.open),
    scrollYDelta: Math.abs(Math.round(window.scrollY) - ${ch4Before}),
  })`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(200);
  report.ctaRoutes.push(ch4Open);

  // 2d. Chapter 07 Closing Invitation (#dat-qua) screenshot & CTA
  await evalJS(`document.getElementById('dat-qua').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await sleep(400);
  await snap('closing_invitation.png');
  const ch7Before = await evalJS(`Math.round(window.scrollY)`);
  await evalJS(`document.querySelector('[data-closing-order-personal]').click()`);
  await sleep(400);
  report.ctaRoutes.push(await evalJS(`({
    cta: 'closing-invitation-personal',
    open: Boolean(document.getElementById('order-letter-dialog')?.open),
    scrollYDelta: Math.abs(Math.round(window.scrollY) - ${ch7Before}),
  })`));
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(200);

  // 2e. Scroll back to Hero top & open via Navbar "Đặt Quà" CTA
  await evalJS(`window.scrollTo({ top: 0, behavior: 'instant' })`);
  await sleep(300);
  let clipIdx = 0;
  const dlgClip = { x: 100, y: 20, width: 1240, height: 860, scale: 1 };
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 0: Hero before click

  await evalJS(`document.querySelector('[data-nav-order-cta]').click()`);
  await sleep(160);
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 1: opening animation mid
  await sleep(420);
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 2: opened full letter
  await snap('app_desktop_1440_open.png');

  report.ctaRoutes.push(await evalJS(`({
    cta: 'navbar-order-cta',
    open: Boolean(document.getElementById('order-letter-dialog')?.open),
    scrollYDelta: Math.round(window.scrollY),
  })`));

  // =========================================================================
  // 3. ALL 4 CATALOG EDITIONS REAL IMAGES & AUTHORITATIVE PRICING / DISCOUNTS
  // =========================================================================
  const editionChecks = [];
  for (const slug of ['son-son', 'ngoc-bich', 'hoang-kim', 'tram-huong']) {
    await evalJS(`(() => {
      const sel = document.querySelector('select[name="editionId"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
      setter.call(sel, '${slug}');
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await sleep(320);
    editionChecks.push(await evalJS(`(() => {
      const img = document.querySelector('[data-catalog-edition-preview]');
      return {
        slug: '${slug}',
        previewAttr: img?.getAttribute('data-catalog-edition-preview'),
        src: img?.getAttribute('src'),
        loaded: Boolean(img && img.complete && img.naturalWidth > 0),
        visible: img ? getComputedStyle(img).visibility : 'none',
        isConceptThumbnail: Boolean(img?.getAttribute('src')?.includes('concept-only')),
        title: document.querySelector('[data-receipt-edition-title]')?.textContent?.trim(),
        unit: document.querySelector('[data-receipt-unit]')?.textContent?.trim(),
        total: document.querySelector('[data-receipt-total]')?.textContent?.trim(),
      };
    })()`));
  }
  report.editionsAndDiscounts.editions = editionChecks;

  // Test discount tiers in real UI
  const discountChecks = [];
  const setQtyAndType = async (type, qty) => {
    await evalJS(`(() => {
      document.querySelector('input[name="orderType"][value="${type}"]').click();
    })()`);
    await sleep(80);
    await evalJS(`(() => {
      const inp = document.querySelector('input[name="quantity"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(inp, '${qty}');
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await sleep(100);
    return evalJS(`({
      type: '${type}',
      qty: Number(document.querySelector('input[name="quantity"]').value),
      discount: document.querySelector('[data-receipt-discount]').textContent.trim(),
      total: document.querySelector('[data-receipt-total]').textContent.trim(),
    })`);
  };
  // Switch back to son-son (1.850.000đ) for easy verification
  await evalJS(`(() => {
    const sel = document.querySelector('select[name="editionId"]');
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, 'son-son');
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await sleep(100);
  for (const [t, q] of [['personal', 2], ['personal', 5], ['corporate', 10], ['corporate', 20], ['corporate', 50], ['corporate', 100]]) {
    discountChecks.push(await setQtyAndType(t, q));
  }
  await setQtyAndType('personal', 2);
  report.editionsAndDiscounts.discounts = discountChecks;

  // =========================================================================
  // 4. REAL TYPING, EXPLICIT ENTER NEWLINE, INDEPENDENT CARET-VS-NIB ERROR (<=3px),
  //    NFC/NFD, HOME/END, CLICK, PASTE, BACKSPACE, SCROLL & SYNTHETIC IME
  // =========================================================================
  const measureIndependentCaretError = async (label) => evalJS(`(() => {
    const pen = document.querySelector('[data-caret-pen="true"]');
    const active = document.activeElement;
    if (!pen || !(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)) {
      return { label: ${JSON.stringify(label)}, active: false };
    }
    // Independent fresh DOM mirror calculation (completely independent from useCaretPenTracker!)
    const cs = getComputedStyle(active);
    const box = active.getBoundingClientRect();
    const isTA = active instanceof HTMLTextAreaElement;
    const bl = parseFloat(cs.borderLeftWidth) || 0;
    const br = parseFloat(cs.borderRightWidth) || 0;
    const m = document.createElement('div');
    Object.assign(m.style, {
      position: 'fixed', left: box.left + 'px', top: box.top + 'px',
      width: (active.clientWidth + bl + br) + 'px', visibility: 'hidden', pointerEvents: 'none', margin: '0',
      whiteSpace: isTA ? 'pre-wrap' : 'pre', overflowWrap: isTA ? 'break-word' : 'normal',
      fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle,
      lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, wordSpacing: cs.wordSpacing,
      paddingTop: cs.paddingTop, paddingRight: cs.paddingRight, paddingBottom: cs.paddingBottom, paddingLeft: cs.paddingLeft,
      borderTopWidth: cs.borderTopWidth, borderRightWidth: cs.borderRightWidth, borderBottomWidth: cs.borderBottomWidth, borderLeftWidth: cs.borderLeftWidth,
      boxSizing: cs.boxSizing, textIndent: cs.textIndent, textAlign: cs.textAlign, direction: cs.direction, tabSize: cs.tabSize,
    });
    const idx = active.selectionEnd ?? 0;
    const pre = active.value.slice(0, idx);
    const post = active.value.slice(idx);
    m.append(document.createTextNode(pre));
    const s = document.createElement('span');
    s.textContent = '\\u200b';
    m.append(s, document.createTextNode(post.length > 0 ? post : '\\u200b'));
    document.body.append(m);
    const sr = s.getBoundingClientRect();
    m.remove();

    const refX = sr.left - active.scrollLeft;
    const refY = sr.top + (sr.bottom - sr.top) * 0.82 - active.scrollTop;

    // Independent rendered nib tip from ACTUAL CSS computed left/top + pen width/height + calibrated origin (11.5/553, 75.8/93)
    const paperRect = document.querySelector('[data-letter-paper]').getBoundingClientRect();
    const pcs = getComputedStyle(pen);
    const penL = parseFloat(pcs.left) || 0;
    const penT = parseFloat(pcs.top) || 0;
    const ox = pen.offsetWidth * (11.5 / 553);
    const oy = pen.offsetHeight * (75.8 / 93);
    const actualNibX = paperRect.left + penL + ox;
    const actualNibY = paperRect.top + penT + oy;
    const errPx = Math.hypot(actualNibX - refX, actualNibY - refY);

    return {
      label: ${JSON.stringify(label)},
      field: active.name,
      valueLen: active.value.length,
      newlineCount: (active.value.match(/\\n/g) || []).length,
      selEnd: idx,
      scrollTop: Math.round(active.scrollTop),
      penVisible: pen.getAttribute('data-visible') === 'true',
      refX: Number(refX.toFixed(2)),
      refY: Number(refY.toFixed(2)),
      actualNibX: Number(actualNibX.toFixed(2)),
      actualNibY: Number(actualNibY.toFixed(2)),
      errorPx: Number(errPx.toFixed(2)),
    };
  })()`);

  // 4a. Customer Name NFC + NFD Vietnamese
  await evalJS(`document.querySelector('input[name="customerName"]').focus()`);
  await sleep(180);
  await send('Input.insertText', { text: 'Nguyễn Thị Ánh Dương' });
  await sleep(220);
  report.caretAndTyping.samples.push(await measureIndependentCaretError('customerName-nfc'));
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 3: name typed with pen

  // Check NFD preserves user text unmodified
  const nfdSample = 'Nguye\u0302\u0303n A\u0301nh';
  await evalJS(`(() => {
    const f = document.querySelector('input[name="customerName"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(f, '');
    f.dispatchEvent(new Event('input', { bubbles: true }));
    f.focus();
  })()`);
  await send('Input.insertText', { text: nfdSample });
  await sleep(180);
  report.caretAndTyping.nfdPreservedUnmodified = await evalJS(`document.querySelector('input[name="customerName"]').value === ${JSON.stringify(nfdSample)}`);
  // Restore clean NFC name
  await evalJS(`(() => {
    const f = document.querySelector('input[name="customerName"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(f, '');
    f.dispatchEvent(new Event('input', { bubbles: true }));
    f.focus();
  })()`);
  await send('Input.insertText', { text: 'Nguyễn Thị Ánh Dương' });
  await sleep(160);

  // 4b. Textarea giftMessage: EXPLICIT Enter newline (x2), multiline wrap, Home, End, Backspace, Paste, Scroll!
  await evalJS(`(() => {
    const ta = document.querySelector('textarea[name="giftMessage"]');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, '');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.focus();
  })()`);
  await sleep(220);
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 4: wish cleared

  const pressRealEnter = async () => {
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'char', text: '\r', unmodifiedText: '\r', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  };

  await send('Input.insertText', { text: 'Kính chúc Xuân Đinh Mùi 2027' });
  await sleep(200);
  report.caretAndTyping.samples.push(await measureIndependentCaretError('wish-line1-end'));
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 5: line 1

  await pressRealEnter();
  await sleep(200);
  report.caretAndTyping.samples.push(await measureIndependentCaretError('wish-after-explicit-enter-1'));
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 6: explicit newline 1

  await send('Input.insertText', { text: 'An khang thịnh vượng, vạn sự như ý!' });
  await sleep(200);
  report.caretAndTyping.samples.push(await measureIndependentCaretError('wish-line2-end'));
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 7: line 2

  await pressRealEnter();
  await sleep(180);
  await send('Input.insertText', { text: 'Trọn vẹn nghĩa tình gửi trao người thương.' });
  await sleep(220);
  report.caretAndTyping.samples.push(await measureIndependentCaretError('wish-line3-end'));
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 8: line 3

  // Test Home key, End key, Backspace x4, Paste, Textarea scroll!
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Home', code: 'Home', windowsVirtualKeyCode: 36 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Home', code: 'Home', windowsVirtualKeyCode: 36 });
  await sleep(180);
  report.caretAndTyping.samples.push(await measureIndependentCaretError('wish-home-key'));

  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'End', code: 'End', windowsVirtualKeyCode: 35 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'End', code: 'End', windowsVirtualKeyCode: 35 });
  await sleep(180);
  report.caretAndTyping.samples.push(await measureIndependentCaretError('wish-end-key'));

  for (let i = 0; i < 4; i++) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
  }
  await sleep(200);
  report.caretAndTyping.samples.push(await measureIndependentCaretError('wish-after-backspace'));

  // Test explicit textarea scroll (add 2 more explicit newlines so textarea scrolls vertically)
  await pressRealEnter();
  await send('Input.insertText', { text: 'Dòng 4 · Gia đạo bình an.' });
  await pressRealEnter();
  await send('Input.insertText', { text: 'Dòng 5 · Xuân đoàn viên ấm áp.' });
  await sleep(220);
  report.caretAndTyping.samples.push(await measureIndependentCaretError('wish-scrolled-line5'));
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 9: scrolled multiline

  // Synthetic IME CompositionEvent check (explicitly distinct from physical OS IME!)
  report.imeSynthetic = await evalJS(`(async () => {
    const ta = document.querySelector('textarea[name="giftMessage"]');
    const valBefore = ta.value;
    const pen = document.querySelector('[data-caret-pen="true"]');
    const before = pen.getAttribute('data-visible') === 'true';
    ta.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: 'a' }));
    await new Promise((r) => setTimeout(r, 80));
    const during = pen.getAttribute('data-visible') === 'true';
    ta.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'á' }));
    await new Promise((r) => setTimeout(r, 180));
    const after = pen.getAttribute('data-visible') === 'true';
    return {
      before, during, after,
      valueUnmodified: ta.value === valBefore,
      method: 'Synthetic CompositionEvent (physical OS Unikey/Telex NOT_VERIFIED in headless Chrome)',
    };
  })()`);

  report.caretAndTyping.maxNibErrorPx = Math.max(...report.caretAndTyping.samples.filter((s) => typeof s.errorPx === 'number').map((s) => s.errorPx));

  // =========================================================================
  // 5. DRAFT CLOSE/REOPEN, VALIDATION, STORAGE FAILURE + RETRY, CORRUPT STORAGE,
  //    DOUBLE-CLICK GUARD & CONTINUOUS FOLD -> INSERT -> CLOSE -> SINGLE GOAT SEAL
  // =========================================================================
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(220);
  await evalJS(`document.querySelector('[data-nav-order-cta]').click()`);
  await sleep(360);
  report.draftValidationStorageAndSeal.draftPreservedOnReopen = await evalJS(`({
    name: document.querySelector('input[name="customerName"]').value,
    hasExplicitNewlines: (document.querySelector('textarea[name="giftMessage"]').value.match(/\\n/g) || []).length >= 4,
  })`);

  // 5a. Submit with missing phone -> validation alert & focus moves to phone
  await evalJS(`document.querySelector('[data-letter-submit]').click()`);
  await sleep(220);
  report.draftValidationStorageAndSeal.validationCheck = await evalJS(`({
    summaryVisible: Boolean(document.querySelector('[data-validation-summary]')),
    focusedName: document.activeElement?.getAttribute('name'),
    sealedTriggered: Boolean(document.querySelector('[data-letter-receipt-view]')),
  })`);

  // 5b. Storage failure simulation -> MUST return explicit STORAGE_ERROR, NO sealing, preserve draft!
  await evalJS(`(() => {
    const p = document.querySelector('input[name="phone"]');
    const a = document.querySelector('textarea[name="address"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(p, '0912345678');
    p.dispatchEvent(new Event('input', { bubbles: true }));
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(a, '123 Đường Hoa Xuân, Quận 1, TP.HCM');
    a.dispatchEvent(new Event('input', { bubbles: true }));
    window.__origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function() { throw new DOMException('QuotaExceededError', 'QuotaExceededError'); };
  })()`);
  await sleep(120);
  await evalJS(`document.querySelector('[data-letter-submit]').click()`);
  await sleep(260);
  report.draftValidationStorageAndSeal.storageFailureCheck = await evalJS(`({
    storageAlertVisible: Boolean(document.querySelector('[data-storage-error]')),
    storageAlertText: document.querySelector('[data-storage-error]')?.textContent?.trim(),
    sealedTriggered: Boolean(document.querySelector('[data-letter-receipt-view]')),
    draftStillIntact: document.querySelector('input[name="customerName"]')?.value === 'Nguyễn Thị Ánh Dương',
  })`);

  // 5c. Restore storage, seed CORRUPT JSON, click submit TWICE rapidly -> verify recovery, 1 order only, continuous fold->seal->receipt!
  await evalJS(`(() => {
    Storage.prototype.setItem = window.__origSetItem;
    localStorage.setItem('loc-xuan-2027-orders', '{corrupted_json_test!!!');
  })()`);
  await sleep(500); // let synchronous submit cooldown reset after failed test

  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 10: filled ready to submit
  // Double-click synchronously in same tick!
  await evalJS(`(() => {
    const btn = document.querySelector('[data-letter-submit]');
    btn.click();
    btn.click();
  })()`);

  // Capture continuous ceremony phases deterministically (folding -> sealing -> receipt)!
  const waitForPhase = async (targetPhase, maxMs = 2500) => {
    const start = Date.now();
    while (Date.now() - start < maxMs) {
      const p = await evalJS(`document.querySelector('[data-letter-envelope="ceremony"]')?.getAttribute('data-phase')`);
      if (p === targetPhase) return p;
      await sleep(30);
    }
    return evalJS(`document.querySelector('[data-letter-envelope="ceremony"]')?.getAttribute('data-phase')`);
  };

  await sleep(120);
  const phase1 = await evalJS(`document.querySelector('[data-letter-envelope="ceremony"]')?.getAttribute('data-phase')`);
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 11: folding into pocket!
  await sleep(140);
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 12: sliding into crimson pocket

  const phase2 = await waitForPhase('sealing', 1200);
  await sleep(120);
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 13: closing flap in 3D perspective!
  await sleep(260);
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 14: single goat wax seal stamped!

  const phase3 = await waitForPhase('receipt', 1600);
  await sleep(180);
  await snap(`clip_${String(clipIdx++).padStart(2, '0')}.png`, dlgClip); // frame 15: final truthful demo receipt
  await snap('app_desktop_1440_sealed.png');

  report.draftValidationStorageAndSeal.successfulSubmitAndCeremony = await evalJS(`(() => {
    const stored = JSON.parse(localStorage.getItem('loc-xuan-2027-orders') || '[]');
    const first = stored[0] || {};
    const receiptText = document.querySelector('[data-letter-receipt-view]')?.textContent || '';
    return {
      observedPhases: [${JSON.stringify(phase1)}, ${JSON.stringify(phase2)}, ${JSON.stringify(phase3)}],
      savedOrderCountAfterDoubleClick: stored.length,
      persistedKeys: Object.keys(first),
      noUnrequestedPiiPersisted: !('address' in first) && !('email' in first) && !('giftMessage' in first) && !('companyName' in first),
      singleGoatSealCount: document.querySelectorAll('[data-single-goat-seal="true"]').length,
      closedReferenceRasterCount: document.querySelectorAll('img[src*="closed-reference"]').length,
      receiptShowsMaskedPhone: receiptText.includes('0912 *** 678'),
      receiptHonestDemoCopy: receiptText.includes('chưa gửi đến Lộc Xuân') && !receiptText.includes('30 phút'),
    };
  })()`);

  // =========================================================================
  // 6. DESKTOP 1280x720, MOBILE 390x844 & 430x932 & REDUCED MOTION
  // =========================================================================
  await evalJS(`document.querySelector('[data-letter-new]')?.click()`);
  await sleep(250);
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(350);
  await snap('app_desktop_1280_open.png');
  report.viewports.desktop1280 = await evalJS(`({
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
    dialogOpen: Boolean(document.getElementById('order-letter-dialog')?.open),
  })`);

  // Mobile 390x844
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(450);
  report.viewports.mobile390 = await evalJS(`(() => {
    const shell = document.querySelector('.lx-letter-shell');
    const paper = document.querySelector('[data-letter-paper]')?.getBoundingClientRect();
    const receipt = document.querySelector('.lx-letter-receipt')?.getBoundingClientRect();
    const penDisp = getComputedStyle(document.querySelector('[data-caret-pen="true"]')).display;
    const phoneFs = parseFloat(getComputedStyle(document.querySelector('input[name="phone"]')).fontSize);
    return {
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      shellOverflowX: shell ? shell.scrollWidth > shell.clientWidth + 2 : false,
      singleColumnStacked: Boolean(paper && receipt && receipt.top >= paper.bottom - 4),
      penDisplay: penDisp,
      inputFontSizePx: phoneFs,
    };
  })()`);
  await snap('app_mobile_390_open.png');
  await evalJS(`document.querySelector('.lx-letter-shell').scrollTop = 900`);
  await sleep(250);
  await snap('app_mobile_390_receipt.png');

  // Mobile 430x932 check
  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });
  await sleep(250);
  report.viewports.mobile430 = await evalJS(`({
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
    dialogOpen: Boolean(document.getElementById('order-letter-dialog')?.open),
  })`);

  // Reduced Motion check on Desktop 1440x900
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(300);
  report.reducedMotion = await evalJS(`({
    penDisplay: getComputedStyle(document.querySelector('[data-caret-pen="true"]')).display,
    dialogMotionAttr: document.getElementById('order-letter-dialog')?.getAttribute('data-motion'),
  })`);
  await snap('app_reduced_motion.png');

  fs.writeFileSync(path.join(OUT, 'qa_letter_implement.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({
    consoleErrors: report.consoleErrors,
    pageExceptions: report.pageExceptions,
    failedRequests: report.failedRequests,
    leakedLetterAssetsInHero: report.lazyLoadAudit.leakedLetterAssetsInHero,
    afterOpenLetterUrlsCount: report.lazyLoadAudit.afterOpenLetterUrls.length,
    heroNonRegression: report.heroNonRegression,
    oldFormRemoved: report.oldFormRemoved,
    ctaRoutes: report.ctaRoutes,
    fontsAndTypography: report.fontsAndTypography,
    editionsAllLoaded: report.editionsAndDiscounts.editions.every((e) => e.loaded && e.visible === 'visible' && !e.isConceptThumbnail),
    discounts: report.editionsAndDiscounts.discounts,
    maxNibErrorPx: report.caretAndTyping.maxNibErrorPx,
    caretSamplesCount: report.caretAndTyping.samples.length,
    explicitNewlinesCount: report.caretAndTyping.samples.find((s) => s.label === 'wish-line3-end')?.newlineCount,
    nfdPreservedUnmodified: report.caretAndTyping.nfdPreservedUnmodified,
    imeSynthetic: report.imeSynthetic,
    draftValidationStorageAndSeal: report.draftValidationStorageAndSeal,
    viewports: report.viewports,
    reducedMotion: report.reducedMotion,
    clipFrames: clipIdx,
  }, null, 2));

  const failed =
    report.consoleErrors.length > 0 ||
    report.pageExceptions.length > 0 ||
    report.failedRequests.length > 0 ||
    report.lazyLoadAudit.leakedLetterAssetsInHero.length > 0 ||
    report.heroNonRegression.obsoleteCreatureGlbs.length > 0 ||
    report.oldFormRemoved.formsInsideDatQua !== 0 ||
    report.oldFormRemoved.inputsInsideDatQua !== 0 ||
    !report.fontsAndTypography.handFontLoaded ||
    report.fontsAndTypography.editionTitleHasGeorgia ||
    !report.editionsAndDiscounts.editions.every((e) => e.loaded && e.visible === 'visible' && !e.isConceptThumbnail) ||
    report.caretAndTyping.maxNibErrorPx > 3.0 ||
    (report.caretAndTyping.samples.find((s) => s.label === 'wish-line3-end')?.newlineCount ?? 0) < 2 ||
    !report.draftValidationStorageAndSeal.storageFailureCheck.storageAlertVisible ||
    report.draftValidationStorageAndSeal.storageFailureCheck.sealedTriggered ||
    report.draftValidationStorageAndSeal.successfulSubmitAndCeremony.savedOrderCountAfterDoubleClick !== 1 ||
    report.draftValidationStorageAndSeal.successfulSubmitAndCeremony.singleGoatSealCount !== 1 ||
    report.draftValidationStorageAndSeal.successfulSubmitAndCeremony.closedReferenceRasterCount !== 0 ||
    report.viewports.mobile390.overflowX ||
    report.viewports.mobile390.inputFontSizePx < 16;

  if (failed) process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { preview.kill(); } catch {}
  await sleep(400);
}
