# LX-V2-LETTER-IMPLEMENT-01 — Verification Report (v2.5.7 + v2.5.8 Addendum)

- **Date**: 2026-11-28
- **Status**: `LETTER_IMPLEMENT_PASS` (Real production app implemented, built, unit-tested, and verified via headless Chrome CDP)
- **Base Commit**: `4e323cd2a48fb1fc2748cbd5e51533f5f4694efe` (following ChatGPT-verified `SOURCE_INTAKE_PASS` at `ed8a4833fdffd3e87de44be68d7b1d6910a8e29f`)
- **Scope Boundary**: Implemented interactive handwritten order-letter dialog (`OrderLetterDialog`) replacing the legacy editable bottom-of-page form in `ClosingOrderSection` (`#dat-qua`). Zero changes to canonical `docs/art-references/loc-xuan-v2/` sources, zero new art generation, zero duplicated font binaries, zero backend/payment additions. `HANDOFF-03` was **not** executed.

---

## 1. Architecture & Canonical Changes

### Service & Hook Layer (Single Source of Truth)
- `src/services/types.ts`: Added `ErrorCodes.STORAGE_ERROR` and `OrderPricingSummary`.
- `src/services/orderService.ts`:
  - Added single authoritative `computeOrderPricing(editionId, orderType, quantity)` shared between UI and persistence (exact parity across all 4 editions and 6 discount tiers: personal `1–4: 0%`, `5–50: 5%`; corporate `5–19: 6%`, `20–49: 10%`, `50–99: 14%`, `100–2000: 18%`).
  - Added `maskPhoneForDisplay(phone)` (`0912 *** 678`) for privacy-safe receipt presentation.
  - Added defensive `parseStoredOrderSummaries()` recovering cleanly from corrupt/non-JSON existing `localStorage` entries.
  - Added explicit `STORAGE_ERROR` failure when `localStorage.setItem` throws (`QuotaExceededError` / disabled storage) or silently drops writes on readback — zero false success and zero sealing on failed write.
  - Preserved summary-only local persistence (`orderCode`, `createdAtIso`, `editionName`, `quantity`, `unitPriceVnd`, `discountPercent`, `totalPriceVnd`, `formattedTotal`, `customerName`, `phone`, `orderType` — **no** `address`, `email`, `giftMessage`, or `companyName` written to `localStorage`).
- `src/hooks/useOrderFlow.ts`:
  - Replaced `scrollIntoView('#dat-qua')` with in-place `isDialogOpen` modal state at the user's current `scrollY`.
  - Saves and restores focus to the triggering CTA without scrolling (`focus({ preventScroll: true })`).
  - Preserves in-memory form draft across close/reopen while applying the newly chosen edition/order type.
  - Synchronous `submittingRef` double-click guard holds a 400ms cooldown strictly after a verified save (preventing same-tick duplicate writes) and releases immediately on validation/storage errors so users can retry right away.
  - Truthful local-demo toast copy (`"Đã lưu tóm tắt trên thiết bị (bản demo) · ... · Chưa gửi đến Lộc Xuân."`).

### Lazy-Loaded Interactive Order Letter UI & Old Form Removal
- `src/App.tsx`: Lazy-loads `OrderLetterDialog` via `React.lazy` and mounts it **only** when `orderFlow.isDialogOpen` is `true`. Wires every order CTA across Navbar (desktop & mobile), Hero (corporate & opened-box personal), Collection Gallery, Chapter 04 Unboxing, and Chapter 07 Closing (`#dat-qua`) to `orderFlow.startOrderFor`.
- `src/ui/sections/ClosingOrderSection.tsx`: Old editable `<form>` and inputs completely removed (`0` forms, `0` inputs inside `#dat-qua`); replaced by a compact Chapter 07 invitation card with quick edition preview pills, live pricing preview, personal/corporate letter triggers, and optional local-demo recent summaries.
- `src/ui/layout/HeritageNavbar.tsx`: Closes mobile drawer cleanly before opening `OrderLetterDialog`.
- `src/ui/letter/OrderLetterDialog.tsx`: Native `<dialog>` top-layer modal (`aria-modal="true"`, Escape & backdrop close, Tab/Shift+Tab focus trap, body scroll lock, immediate editing with zero animation lock). Semantic `<h2 id="lx-letter-heading">Thư gửi Lộc Xuân</h2>` paired with decorative `title-calligraphy.webp` (`554×146`) and `LX Letter Brush` fallback on image error.
- `src/ui/letter/LetterReceiptPanel.tsx`: Uses real catalog imagery (`activeEdition.imageClosed`) for **all 4 editions** (never hidden, never `concept-only` thumbnail), single synchronized quantity stepper, authoritative `pricingSummary`, explicit `storageError` & validation alerts, and truthful demo button/disclaimer.
- `src/ui/letter/useCaretPenTracker.ts`: Coalesced single-shot `requestAnimationFrame` caret tracker (no permanent rAF loop), DOM mirror using safe `Text` nodes, explicit `\n` + trailing `\n` handling, `clientWidth` scrollbar safety, `scrollLeft`/`scrollTop` offset, hides during `compositionstart..compositionend`, blur, mobile/coarse pointer, and `prefers-reduced-motion` / effects-off.
- `src/ui/letter/EnvelopeStage.tsx`: Independent 3-layer namespaced SVG envelope (`envelope-back.svg`, `envelope-front-pocket.svg`, `envelope-flap.svg` with CSS `perspective` & `y=9` hinge `3%`) for both desktop open backdrop and continuous post-save **fold → insert into crimson pocket → close flap → single embossed Đinh Mùi goat wax seal → truthful demo receipt** (zero closed-reference raster, zero baked `"Lộc"` seal).
- `src/ui/letter/letter-dialog.css`: Scoped styles lazily bundled into `OrderLetterDialog-*.css`; imports local `@asset/fonts/letter/letter-fonts.css`; sets `--lx-letter-display: 'Noto Serif Display', 'Be Vietnam Pro', serif` (eliminating the prototype's `Georgia` Vietnamese diacritic defect); restricts `LX Letter Hand` (`PlaywriteVN-Variable.ttf`) strictly to `customerName` and `giftMessage`; stacks 1-column on mobile (`<= 768px`) with `>= 16px` inputs and hidden pen/envelope backdrop.

---

## 2. Derived Runtime Assets (`asset/seasonal/spring-2027/letter/`)

All 12 runtime assets were derived cleanly from immutable canonical `docs/art-references/loc-xuan-v2/production-sources/letter-257/` and `letter-ui-258/` sources (0% upscaling, low-alpha edge haze suppressed on title/blossoms, unique namespaced SVG `<defs>` IDs fixing `#red`/`#gold`/`#motif` collisions). Total derived asset footprint: **104.27 kB** (strictly lazy-loaded only on dialog open).

| File | Dimensions | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `title-calligraphy.webp` | `554×146` | 19,180 | `31e15b22f16099f0d51a00e4cc9669957ae2646142aa000f66125a4dd041474d` |
| `paper-fiber-tile.webp` | `520×244` | 16,288 | `028a4290259f5d3cad0a6f215feebaf62a2b24b21d77454d3e547e2d057ce13b` |
| `fountain-pen-nib.webp` | `553×93` | 21,650 | `f437bbdd76cafbfa9c80ccfe712fecca6138c132936c44650c3355fbdfdcb2ae` |
| `peach-branch.webp` | `283×92` | 16,900 | `2c8946deebef80f7fa7bd96c80b9f9fc1ec2eb46f6696440d69dc334ebf36e38` |
| `apricot-branch.webp` | `320×99` | 17,968 | `6d8bdba9e3a9b7df1df9084e530770a8b42d81d7924feb9a71fb57d254e2a0c5` |
| `gold-cloud-ornament.webp` | `164×82` | 7,296 | `89f3d6e7e818e334b0d8fbc366b08a98098100488b8c494ae699126aba58f131` |
| `envelope-back.svg` | `800×480` viewBox | 969 | `7f664f5f17699ee4b06e149f6b24f35f3f1b8148fbc88c8411215657e5ec245e` |
| `envelope-front-pocket.svg` | `800×480` viewBox | 1,013 | `d09998ec02c1aabff18b2357a488c8384069218d782919ca2fb099405b44c350` |
| `envelope-flap.svg` | `800×300` viewBox | 950 | `e65c3284ea61be2fd078d18c097d1f1b2205748e509e1e3a63fdc7ea38f4f540` |
| `goat-wax-seal.svg` | `160×160` viewBox | 1,324 | `2cb196c4da5f27782a0893d6f9d733ca8534a8b987d30495abc13671ebec73fb` |
| `paper-corner.svg` | `140×140` viewBox | 456 | `5b649bb6803c2fa0a7163bbd25bdaa271e6c62cb7ebd58bea7aee4b1e073e908` |
| `receipt-divider.svg` | `320×14` viewBox | 275 | `5527f6aad77f1d7189f9c8643733b619115a37624a68763a44d7558917f7d7bb` |

---

## 3. Build, Unit Tests & Real-App Chrome CDP QA Results

### Build & Unit Verification
- `npm run typecheck` (`tsc --noEmit`): **PASS** (`exit 0`)
- `npm run build` (`vite build`): **PASS** (`exit 0`, clean code-split chunk `OrderLetterDialog-XLMi2Y0p.js` + `OrderLetterDialog-B0FcGyRL.css` `12.86 kB` / `3.61 kB` gzip)
- `node docs/evidence/loc-xuan-v2/LX-V2-LETTER-01/tools/test-order-service-unit.mjs`: **ORDER_SERVICE_REAL_UNIT_PASS** (`4` editions, `10` discount tier/boundary cases, corrupt JSON recovery, `QuotaExceededError` throw -> `STORAGE_ERROR`, silent drop -> `STORAGE_ERROR`, summary-only PII verification)
- `node docs/evidence/loc-xuan-v2/LX-V2-DRAGON-03/rig/test-dragon-mesh-rig.mjs`: **DRAGON_MESH_RIG_UNIT_PASS** (`maxSeamErrPx: 0`)
- `node docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-02/rig/test-phoenix-mesh-rig.mjs`: **PHOENIX_MESH_RIG_UNIT_PASS** (`maxSeamErrPx: 0`)

### Production Real-App Chrome CDP QA (`qa-letter-implement.json`)
Executed via `node docs/evidence/loc-xuan-v2/LX-V2-LETTER-01/tools/qa_letter_implement_cdp.mjs` against production `vite preview` (`dist/`):
- **Errors**: `consoleErrors: 0`, `pageExceptions: 0`, `failedRequests: 0`
- **Strict Lazy Loading**: `leakedLetterAssetsInHero: []` (`0` letter JS/CSS/font/image requests in the `60` initial Hero requests); `6` tracked letter assets (`OrderLetterDialog-*.js`, `OrderLetterDialog-*.css`, `title-calligraphy`, `fountain-pen-nib`, `paper-fiber-tile`, `PlaywriteVN-Variable.ttf`) loaded only after first CTA click.
- **Hero Non-Regression**: `dragonMode: "webgl-mesh"`, `phoenixMode: "webgl-mesh"`, `creatureWebglCanvases: 1`, `plinthLoaded: true`, `obsoleteCreatureGlbs: []`.
- **Legacy Form Removal (`#dat-qua`)**: `formsInsideDatQua: 0`, `inputsInsideDatQua: 0`, `dialogPresentBeforeClick: false`.
- **All CTA Routes & Zero Scroll Jump**:
  - `hero-corporate`: `open: true`, `scrollYDelta: 0`, `orderType: "corporate"`, `qty: 20`, `companyVisible: true`, `closedByEscape: true`, `focusRestored: true`
  - `collection-gallery`: `open: true`, `scrollBefore: 1769`, `scrollAfter: 1769`, `scrollYDelta: 0`, `scrollDeltaAfterClose: 0`
  - `chapter-04-unboxing`: `open: true`, `scrollYDelta: 0`
  - `closing-invitation-personal`: `open: true`, `scrollYDelta: 0`
  - `navbar-order-cta`: `open: true`, `scrollYDelta: 0`
- **Typography & Semantic Heading**: `<h2 id="lx-letter-heading">Thư gửi Lộc Xuân</h2>`, `titleImgLoaded: true` (`554×146`), `handFontLoaded: true`, `editionTitleFont: "\"Noto Serif Display\", \"Be Vietnam Pro\", serif"` (`editionTitleHasGeorgia: false`).
- **All 4 Real Catalog Editions & Authoritative Pricing**:
  - `son-son` (`/assets/closed-box-C1aPRR5N.webp`), `ngoc-bich` (`/assets/edition-ngoc-bich-DcWmojc_.webp`), `hoang-kim` (`/assets/edition-hoang-kim-bsy2Vifl.webp`), `tram-huong` (`/assets/edition-tram-huong-CezCvr0G.webp`) — all `loaded: true`, `visible: "visible"`, `isConceptThumbnail: false`.
  - Live UI discounts verified: `personal 2 -> 0% (3.700.000đ)`, `personal 5 -> -5% (8.787.500đ)`, `corporate 10 -> -6% (17.390.000đ)`, `corporate 20 -> -10% (33.300.000đ)`, `corporate 50 -> -14% (79.550.000đ)`, `corporate 100 -> -18% (151.700.000đ)`.
- **Independent Caret-vs-Nib Accuracy & Multiline Vietnamese Typing**:
  - Calibrated nib anchor `(11.5, 75.8)` of native `553×93` (`transform-origin: 2.0796% 81.5054%`, `rotate(-38deg)`).
  - Independent DOM mirror error across `9` caret positions (`customerName-nfc`, `wish-line1-end`, `wish-after-explicit-enter-1`, `wish-line2-end`, `wish-line3-end`, `wish-home-key`, `wish-end-key`, `wish-after-backspace`, `wish-scrolled-line5`): **`maxNibErrorPx: 0.01` CSS px** (`<= 3.0` CSS px gate).
  - Explicit `Enter` keypress inserted real `\n` characters (`newlineCount: 1` after Enter #1, `2` at line 3, `4` at scrolled line 5 with `scrollTop: 76`); NFD decomposed Vietnamese preserved unmodified (`nfdPreservedUnmodified: true`).
  - Synthetic `CompositionEvent`: hides pen during `compositionstart..compositionend` (`before: true, during: false, after: true`) without altering textarea value.
- **Draft, Validation, Storage Failure, Corrupt Recovery, Double-Click & Continuous Ceremony**:
  - Draft preserved across Escape close/reopen (`Nguyễn Thị Ánh Dương`, `>= 4` explicit newlines).
  - Validation focuses first invalid field (`phone`), shows summary alert, does **not** seal.
  - Forced `QuotaExceededError`: shows explicit `[data-storage-error]` alert, does **not** seal (`sealedTriggered: false`), preserves draft (`draftStillIntact: true`).
  - Corrupt `localStorage` JSON recovered + rapid synchronous double-click persisted strictly `1` summary record (`noUnrequestedPiiPersisted: true`), rendered continuous 3-layer SVG fold → crimson flap close + single Đinh Mùi goat wax seal (`singleGoatSealCount: 1`, `closedReferenceRasterCount: 0`) → truthful local-demo receipt (`receiptShowsMaskedPhone: true`, `receiptHonestDemoCopy: true`).
- **Responsive & Reduced Motion**:
  - Desktop `1280×720`: `overflowX: false`, `dialogOpen: true`.
  - Mobile `390×844`: `overflowX: false`, `shellOverflowX: false`, `singleColumnStacked: true`, `penDisplay: "none"`, `inputFontSizePx: 16`.
  - Mobile `430×932`: `overflowX: false`, `dialogOpen: true`.
  - `prefers-reduced-motion: reduce`: `penDisplay: "none"`, `dialogMotionAttr: "off"`, immediate static accessible state.

---

## 4. Visual Evidence Artifacts

| Artifact | Size | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| [01-real-app-desktop-1440-1280-and-concept15.webp](01-real-app-desktop-1440-1280-and-concept15.webp) | `1920×1240` | 274,152 | `bc230768a9b287435d92d9de0b27c12d60d9474604f1664542486e497d3b6302` |
| [02-real-app-mobile-390-and-closing-invitation.webp](02-real-app-mobile-390-and-closing-invitation.webp) | `1920×1020` | 179,322 | `7b35f22d562893763cafd03c4d5c4fd44fff5c5ccdd8a7d2aa8ed65a09f052be` |
| [03-real-app-open-type-fold-seal.gif](03-real-app-open-type-fold-seal.gif) | `840×582` | 2,344,594 | `5d5c36764734bc8929f73299b3cb0c7f7c89f2a9384096e6790a7a9b5808f979` |
| [qa-letter-implement.json](qa-letter-implement.json) | JSON | 27,289 | `f5ab2518009fd2ee9c63a0c829eac11ca9a06b4cb0597c5280a998a086465cad` |

---

## 5. Honest Limitations & `NOT_VERIFIED` Matrix

- **Physical OS Vietnamese IME (Unikey / macOS Telex / VNI)**: `NOT_VERIFIED` — automated verification used Chrome CDP `Input.insertText` (NFC & NFD) plus synthetic `CompositionEvent` (`compositionstart`/`compositionend`), which is explicitly **not** a substitute for real OS-level Vietnamese IME composition.
- **Cross-browser engines (Firefox, Safari, iOS WebKit)**: `NOT_VERIFIED` — verified on desktop/emulated mobile Chromium (Windows Chrome headless CDP) only.
- **Physical mobile soft keyboard viewport resizing (`visualViewport`)**: `NOT_VERIFIED` — verified on emulated `390×844` and `430×932` viewports only.
- **Local-demo persistence scope**: No backend order submission or online payment exists; only local device summary persistence (`loc-xuan-2027-orders`) is implemented and truthfully disclosed to users.
