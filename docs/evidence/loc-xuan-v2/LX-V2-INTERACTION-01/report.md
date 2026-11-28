# LX-V2-INTERACTION-01 — Integrated UX, Lazy Dialog Hardening, Benchmarks & Regression QA Report (HANDOFF-06 v2.6.1)

- **Checkpoint ID**: `LX-V2-INTERACTION-01` (HANDOFF-06 Stages C + D Regression QA)
- **Technical Status**: **`INTERACTION_01_PASS`** / **`HANDOFF_06_TECH_PASS`** (*Technical verification PASS; subjective visual sign-off remains separate.*)
- **Implementation Commit (Stage C)**: `f2957332ea40b60a04f9c5f77800d6f690fb0f74`
- **Next Stage**: **STOP after HANDOFF-06** (`HANDOFF-07` NOT executed automatically).

---

## 1. Stage C — Interaction Hardening Summary

1. **All 8/8 CTA Routes Unified to Single `OrderLetterDialog` (`0` Duplicate Form)**:
   - Verified Desktop Navbar (`[data-nav-order-cta]`), Hero Personal (`[data-hero-order-cta]`), Hero Corporate (`[data-hero-corporate-cta]`), Hero Opened Tray (`[data-hero-tray-order-btn]`), Ch.03 Collection (`[data-collection-order-cta]`), Ch.04 Unboxing (`[data-ch4-order-cta]`), Ch.07 Closing Personal (`[data-closing-order-personal]`) & Corporate (`[data-closing-order-corporate]`), and Mobile `390×844` Navbar all open the single lazy-loaded `OrderLetterDialog` with exact `editionId`, `orderType`, unit price, quantity, discount tier, and `scrollYDelta === 0` (`oldFormsInClosing: 0`).
2. **Stale `inspectedItemId` Eliminated on Edition Switch**:
   - Added `GiftUnboxingStateMachine.syncValidItemIds(validIds)` wired through `useUnboxingExperience.ts` & `App.tsx`.
   - Verified switching from `tram-huong` (12 items, inspecting `tieu-phu-quoc-thot-not`) to `son-son` (6 items) immediately clears `inspectedItemId` to `null` and shows strictly the 6 valid `son-son` specialties.
3. **Resilient Lazy-Loading of `OrderLetterDialog` (`OrderLetterLazyBoundary.tsx` + `retryableLazy.ts`)**:
   - Replaced bare `<Suspense fallback={null}>` with a zero-leak accessible boundary (`0` eager letter fonts/CSS/images/chunks on Hero load).
   - **Slow load**: displays accessible lacquer loading dialog (`data-letter-lazy-state="loading"`) with working `"Hủy mở thư"` button, backdrop close, and Escape support.
   - **Chunk load failure**: displays accessible error alertdialog (`data-letter-lazy-state="error"`) with working **"Thử tải lại"** (creates fresh `React.lazy` attempt via `createRetryableLazy`, verified live in Chrome CDP to re-fetch and open `OrderLetterDialog`) and **"Đóng lại"**.
   - **Zero indefinite Hero freeze**: `App.tsx` updates `seasonalEngine.setExternalOverlayPaused(orderFlow.isDialogOpen && !letterLoadError)` so Hero **immediately resumes** (`heroOverlayPaused: false`) upon chunk load error!
4. **Strict Topmost-Only `Escape` Precedence & Focus/Scroll Restoration**:
   - Enforced OrderLetterDialog (loaded/loading/error `[data-lx-topmost-modal="true"]`) → Mobile Nav Drawer (`#mobile-nav-drawer`, restores focus to menu button) → Hero Gift Box (`GiftUnboxingStateMachine`).
   - Preserved and restored exact `window.scrollY` and opener focus (with safe fallback if opener unmounted) on dialog close; added `break-words` on demo receipt fields for long Vietnamese names.
5. **Data Integrity & Input Safety**:
   - Verified draft preservation across close/reopen, multi-line `Enter` newlines in `giftMessage`, synchronous double-click submit protection (`savedDeltaOnDoubleClick: 1`), `QuotaExceededError` storage failure handling (explicit error alert, draft intact, NO false sealing), and Ch.04 native scroll vs manual slider non-conflict (`modeAfterScroll: "manual"`, `pctAfterScroll: "100%"`).

---

## 2. Stage D — Automated Verification Matrix

### Build & Unit Test Suites (`10/10` PASS)
| Suite | Result |
|---|---|
| `npx tsc --noEmit` & clean `npm run build` | PASS (`0` errors; `0` QA globals in clean `dist/`) |
| `test-dragon-mesh-rig.mjs` | `DRAGON_MESH_RIG_UNIT_PASS` |
| `test-phoenix-mesh-rig.mjs` | `PHOENIX_MESH_RIG_UNIT_PASS` |
| `test-goat-mesh-rig.mjs` | `GOAT_MESH_RIG_UNIT_PASS` |
| `test-entrance-choreography.mjs` | `ENTRANCE_CHOREOGRAPHY_UNIT_PASS` |
| `test-order-service-unit.mjs` | `ORDER_SERVICE_REAL_UNIT_PASS` |
| `test-render-budget.mjs` | `RENDER_BUDGET_UNIT_PASS` |
| `test-wind-field.mjs` | `WIND_BLOSSOM_LANTERN_UNIT_PASS` |
| `test-unboxing-state-machine.mjs` | `UNBOX_01_UNIT_PASS` |
| `test-product-composition.mjs` (Stage A) | `STAGE_A_PRODUCT_COMPOSITION_UNIT_PASS` |
| `test-interaction-ux.mjs` (Stage C) | `STAGE_C_INTERACTION_UNIT_PASS` |

### Clean Production Chrome CDP Matrix (`qa-composition-01.json` + `qa-interaction-01.json`)
- **Production Purity**: `__LX_HERO_DEBUG__`, `__LX_ENGINE__`, `__LX_UNBOX_DEBUG__` all `false`; `0` console errors, `0` page errors, `0` failed requests; `0` initial GLBs / strips / letter chunks / obsolete creature GLBs.
- **Responsive & Zoom**: Desktop `1920×1080`, `1440×900`, `1280×800`, `1024×768` (`overflowX <= 0`, H1 visible); Mobile `430×932`, `390×844`, `360×800` (`overflowX: 0`, Gift Box 100% inside 1st viewport, Mobile Letter `minInputFontSizePx: 16`); `200%` Zoom (`720×450` DPR 2: `overflowX <= 0`); Long Vietnamese strings wrapped cleanly.
- **Pricing & Discounts (6/6 tiers verified in live DOM)**:
  - `son-son` personal ×1: `1.850.000đ` (`0%`), ×5: `8.787.500đ` (`-5%`)
  - `ngoc-bich` corporate ×10: `21.150.000đ` (`-6%`)
  - `hoang-kim` corporate ×20: `51.300.000đ` (`-10%`)
  - `tram-huong` corporate ×50: `156.950.000đ` (`-14%`), ×100: `299.300.000đ` (`-18%`)
- **Accessibility & Fault Tolerance**: `prefers-reduced-motion`, Effects-Off toggle (`Hiệu ứng: Tắt`), Static fallback, WebGL context loss fallback (`goat-01-fallback`, `dragon-03-fallback`, `phoenix-02-fallback` restored, app alive), Sprite load error fallback (`data-unbox-strip-state="error"`, opaque endpoint loaded, zero ghosting), GLB load error fallback (strip preserved, zero crash), Lazy dialog chunk error + Retry recovery (`prodLazyErr.state: "error"`, `prodLazyRecovered: true`).

---

## 3. Separate `>=20s` Warm Benchmarks (`qa-benchmarks-separate.json`)

> **Strict Separation**: Static FPS (0 WebGL) is NEVER used to claim WebGL FPS. Hero and Product Viewer are measured separately on `1440×900` DPR=1 (`>=20.5s` warm runs each).

| Workload | Renderer | Quality / Mode | Duration | Frames | p50 | p95 | p99 | Mean FPS |
|---|---|---|---:|---:|---:|---:|---:|---:|
| **Hero Static (0 WebGL)** | Intel UHD Graphics 620 (D3D11) | `static` (0 WebGL canvases) | `20.51s` | `1,216` | `16.6 ms` | `17.4 ms` | `19.6 ms` | **`59.28 FPS`** |
| **Hero WebGL Default** | Intel UHD Graphics 620 (D3D11) | `balanced` (1 WebGL canvas, `0` GLB) | `20.51s` | `1,204` | `16.7 ms` | `16.9 ms` | `33.4 ms` | **`58.70 FPS`** |
| **Hero WebGL High (Run 1 / 2)** | Intel UHD Graphics 620 (D3D11) | `high` (1 WebGL canvas, `0` GLB) | `20.51s / 20.57s` | `802 / 680` | `33.0 / 33.2 ms` | `33.6 / 50.3 ms` | `49.9 / 69.7 ms` | **`39.10 / 33.06 FPS`** |
| **Product Viewer 3D Ch.04 (Run 1 / 2)** | Intel UHD Graphics 620 (D3D11) | `3d-glb` (`647 KB` GLB, clean dispose → `strip-continuous`) | `20.52s / 20.50s` | `1,233 / 1,201` | `16.7 / 16.7 ms` | `16.8 / 17.1 ms` | `16.8 / 33.3 ms` | **`60.10 / 58.57 FPS`** |
| **Software SwiftShader Check** | ANGLE Vulkan SwiftShader | Auto safe fallback | — | — | — | — | — | `isSoftwareRendererDetected: true → autoSafeQuality: "static"` |

*(Note: Hardware GPU WebGL `high` runs at `33–39 FPS` on integrated Intel UHD 620 while default `balanced` achieves `58.7 FPS` and Ch.04 active 3D GLB achieves `58.6–60.1 FPS`; further deep shader/FPS tuning belongs to separate `HANDOFF-07` and is intentionally not executed here.)*

---

## 4. Visual & Motion Evidence
- [sheet-interaction-8ctas-lazy-zoom-and-a11y.webp](./sheet-interaction-8ctas-lazy-zoom-and-a11y.webp) (`169.1 KB`, `< 800 KB`)
- [clip-chapters-and-letter-typing-receipt.gif](./clip-chapters-and-letter-typing-receipt.gif) (`1,265.6 KB`, `14` frames: Ch.03 → Ch.04 → Ch.05 filters → OrderLetterDialog live typing/newline/caret pen → fold/seal ceremony → local-demo receipt)
- [qa-interaction-01.json](./qa-interaction-01.json) & [qa-benchmarks-separate.json](./qa-benchmarks-separate.json)

## 5. Honest `NOT_VERIFIED` / `NOT_IMPLEMENTED` Scope
- **`NOT_IMPLEMENTED` (by design per scope)**: Real backend order submission API, payment gateway, server-side persistence (remains honest browser-local demo summary).
- **`NOT_VERIFIED`**: Safari/iOS WebKit, Firefox, physical mobile touch devices & real OS virtual keyboards, physical OS Unikey/Telex IME, and discrete/mobile hardware GPUs beyond Intel UHD 620.
