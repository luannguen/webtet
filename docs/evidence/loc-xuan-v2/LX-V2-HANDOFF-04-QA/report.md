# LX-V2-HANDOFF-04-QA — Final Cross-Stage Regression Report (Version 2.5.9)

- **Overall Status**: **`HANDOFF_04_COMPLETE` (`PASS` on all automated & visual local gates; hardware GPU / physical mobile / IME / Safari / Firefox explicitly marked `NOT_VERIFIED`)**
- **Baseline**: `HANDOFF-03` (`9c58951c06a2888699b6f3b985f7d625a701a290`), `HANDOFF-04` prompt (`96650b864290b5d46c5823ef02af82e810c21fe1`)
- **Stage Commits Published Directly to `origin/main`**:
  - **Stage A (`RENDER-BUDGET-01`)**: `93d6fdc7f42ec25d57193639469aac472b5f1327`
  - **Stage B (`SCENE-COHESION-01` + `LIGHTING-01`)**: `cd2ab56ff1b9f1dc544d4b3181a25043d8931bbb`
  - **Stage C (`WIND-01` + `BLOSSOM-01` + `LANTERN-01`)**: `04c027dad00b1b6449f19752c8b58c1397f8a285`
  - **Stage D (`VFX-01`)**: `97d6b3525c2bb267e9c4d13c881314e1d6089de8`
  - **Stage E (`PARALLAX-01` + `CINEMATIC-01`)**: `5fc87f12f47c5a1170dbfe5dc8014c2786120fc1`
  - **Stage F (`HANDOFF-04-QA`)**: Published in this final evidence commit (**STOPPED cleanly — `HANDOFF-05` `PRODUCT/UNBOX` NOT executed**).

---

## 1. All 7 Unit Test Suites + Typecheck & Build (`Exit Code 0`)

| Suite | Result | Key Verified Invariants |
|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | `0` TypeScript errors |
| `test-dragon-mesh-rig.mjs` | **PASS** | `570` verts / `914` tris, `maxSeamErrPx = 0`, `maxHeadStretchPct = 0.000246%` |
| `test-phoenix-mesh-rig.mjs` | **PASS** | `515` verts / `888` tris, `maxSeamErrPx = 0`, `farWingSwingPx = 138.16px`, `maxHeadStretchPct = 0.000077%` |
| `test-goat-mesh-rig.mjs` | **PASS** | `facing = screen-left`, `410` verts / `692` tris, `maxHoofDispPx = 0`, gaze `-2.64° -> +13.75° -> +22°` |
| `test-entrance-choreography.mjs` | **PASS** | `8.0s` one-shot, Dragon `0.24 -> 1.0`, Phoenix `0.328 -> 1.0`, `oneShotVerifiedAcross30sWrap = true`, reduced/late-ready skips verified |
| `test-order-service-unit.mjs` | **PASS** | `4` editions, `10` discount tiers, corrupt JSON recovery, `QuotaExceededError` & silent-drop failure handling, summary-only PII |
| `test-render-budget.mjs` | **PASS** | DPR=1 scales (`1.0 / 0.82 / 0.65 / 0`), `-57.7%` low-tier pixels, hysteresis adaptive downgrade, wall-clock 2fps settle in `4` frames |
| `test-wind-field.mjs` | **PASS** | Byte-identical determinism, travelling spatial lag (`7.7s -> 13.4s`), bounded amplitudes (`peach 2.04°`, `lantern 5.0°`, `tassel lag 2.77°`), branch-origin-only petal respawns (`17` peach / `20` apricot), reduced/static rest |

---

## 2. Comparable `>= 20s` Performance Comparison (Same Environment: Headless Chrome `1440×900`, DPR=1, SwiftShader CPU Software)

> **Honest Hardware Distinction**: All timings below were measured on **SwiftShader CPU software rasterization** (`ANGLE Vulkan 1.3.0 SwiftShader`). Physical desktop GPU (`60 FPS` target) and physical mobile GPU (`30 FPS` target) are explicitly **`NOT_VERIFIED`**.

| Quality Tier | Baseline Before (`HANDOFF-03`) Buffer / Draws | Final After (`HANDOFF-04` A–E) Buffer / Draws | Before `p50 / p95 / mean` (ms) | Final Warm `>=20s` `p50 / p95 / mean` (ms) | Delta |
|---|---|---|---|---|---|
| **`high`** | `1425×900` (`1.28M` px) · `24` draws | `1425×900` (`1.28M` px) · `27` draws (`+3` bank/contact shadows) | `499.8 / 5930.2* / 1021.3*` | `533.0 / 633.0 / 635.15` (`32` samples) | Steady warm software high; no bloom pass added |
| **`balanced`** | `1425×900` (`1.28M` px) · `24` draws | `1168×738` (`0.86M` px, **`-32.8%`**) · `25` draws | `499.7 / 583.0 / 512.33` | `449.8 / 483.2 / 454.73` (`45` samples) | **`p50 -10.0%`**, **`p95 -17.1%`**, **`mean -11.2%`** |
| **`low`** | `1425×900` (`1.28M` px) · `24` draws | `926×585` (`0.54M` px, **`-57.8%`**) · `23` draws | `466.5 / 549.7 / 486.77` | `399.8 / 433.0 / 391.71` (`52` samples) | **`p50 -14.3%`**, **`p95 -21.2%`**, **`mean -19.5%`** |
| **`static` (Software Default)** | Forced WebGL (~2 FPS software startup) | `0×0` WebGL, same-art static fallback (`initialSoftwareDefault: true`) | `16.7 / 16.7 / 24.46` (manual only) | **`16.7 / 16.7 / 25.30`** (`793` samples, **`60 FPS`** default on software) | Commerce & dialogs instant & unblocked; hardware GPUs keep WebGL default |

*\*Baseline `high` included cold SwiftShader compile inside its 20s window.*

---

## 3. Clean Production Build (`npm run build` WITHOUT `VITE_LX_QA`) & Cross-Stage Hygiene Checks

| Check | Result | Measured Evidence |
|---|---|---|
| Production Debug Hooks Stripped | **PASS** | `window.__LX_HERO_DEBUG__ === undefined`, `window.__LX_ENGINE__ === undefined` (`hasHeroDebug: false`, `hasEngineDebug: false`) |
| Console / Page / Network Errors | **PASS** | `0` console errors, `0` uncaught exceptions, `0` failed requests across BOTH QA & Production builds |
| Single Shared WebGL Context & rAF | **PASS** | `webglCanvasCount = 1`, single `SeasonalExperienceEngine` rAF loop |
| Asset Lazy-Loading & GLB Hygiene | **PASS** | `leakedLetterAssets = []` (only authorized shared Hero brush font `KolkerBrush-Regular.ttf` loaded for Hero H1), `obsoleteCreatureGlbs = []` |
| WebGL Context-Loss Recovery | **PASS** | `triggerContextLoss()` transitions cleanly to `landscapeMode: "static-fallback"` with static landscape + Dragon + Phoenix + Goat posters visible (`0` blank fallback) |
| Legacy Form Removal (`#dat-qua`) | **PASS** | `closingOldFormCount = 0`, `closingOldInputCount = 0` |
| All `7/7` Order CTA Routes | **PASS** | Navbar desktop, Hero personal, Hero corporate, Collection Gallery, Chapter 04 Unboxing, Chapter 07 Closing, and Mobile `390×844` Navbar (`scrollDelta: 0`, clean open & close on all `7/7`) |
| `OrderLetterDialog` Full Regression (Demo Only) | **PASS** | `<h2>` heading, catalog image loaded, Vietnamese newline input, `QuotaExceededError` displays Vietnamese storage error WITHOUT false sealing (`quotaErrorShown: true, noFalseSealOnQuota: true`), normal submit shows truthful local-demo receipt (`"Đã lưu tóm tắt trên thiết bị, chưa gửi đến Lộc Xuân"`), zero real orders sent |
| Mobile `390×844` Production Layout | **PASS** | `mobileOverflowX = 0`, cohesive full-bleed valley + accessible CTAs |

---

## 4. Source Provenance & Honest `NOT_VERIFIED` Scope

- **100% Supplied Native Artwork Preserved**: Zero new principal creature or scene artworks were generated; Concept 16 (`16-zodiac-hero-concept.png`) was used strictly as visual reference (never as background); all `16` concepts, `19` sources, `10` supplement-256 RGBA PNGs, `15+10` letter-257/letter-ui-258 assets, and `D asset/raw.zip` in the original workspace remain untouched.
- **Explicitly `NOT_VERIFIED`**:
  - Physical hardware Desktop GPU (`60 FPS`) & Mobile GPU (`30 FPS`) frame timings (local test runner uses SwiftShader CPU WebGL).
  - Real physical iOS/Android mobile devices, Safari / WebKit, and Firefox browsers.
  - Native OS Vietnamese IME (Unikey / Telex / mobile Gboard `visualViewport`).
  - Full 360° solid architectural 3D models (landscape remains selective 2.5D displaced relief meshes from supplied native imagery).
- **Clean Stop**: `HANDOFF-04` Stages A–F are complete. `HANDOFF-05` (`PRODUCT` / `UNBOX`) is **NOT** executed and remains queued separately.

## 5. Final Evidence Artifacts

- `docs/evidence/loc-xuan-v2/LX-V2-HANDOFF-04-QA/sheet-final-prod-regression.png` — Concept 16 vs Clean Production Build (`1440×900`), Truthful Demo Receipt, and Production Mobile (`390×844`)
- `docs/evidence/loc-xuan-v2/LX-V2-HANDOFF-04-QA/hero-handoff04-motion.gif` — 12-frame animated motion clip spanning entrance & ambient choreography
- `docs/evidence/loc-xuan-v2/LX-V2-HANDOFF-04-QA/qa-final-perf-and-hygiene.json` — Warm `>=20s` 4-tier metrics, hygiene, context-loss & toggle checks
- `docs/evidence/loc-xuan-v2/LX-V2-HANDOFF-04-QA/qa-final-prod-regression.json` — Clean production build guard, 7/7 CTA routes, and `OrderLetterDialog` regression JSON
