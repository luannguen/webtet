# LX-V2-UNBOX-01 — Continuous Reversible Cinematic Unboxing Report (v2.6.0)

- **Status**: **`UNBOX_01_PASS`** (`UNBOX_01_UNIT_PASS` + `UNBOX_01_CDP_PASS`, `0` console/page/runtime errors)
- **Visual & Animated Evidence**:
  - [sheet-unbox-continuous-sequence.webp](./sheet-unbox-continuous-sequence.webp) (`236 KB`) — Hero Continuous `0% / 25% / 50% / 75% / 100%` + Reverse `50%` + Matched On-Demand Live 3D GLB (`0%` & `100%`)
  - [sheet-unbox-viewports-and-ch4.webp](./sheet-unbox-viewports-and-ch4.webp) (`160 KB`) — Opened Hero across `1920/1440/1280/1024` + Mobile `390/430` + Chapter 04 Live 3D `Ngọc Bích (8)` & `Trầm Hương (12)`
  - [unboxing-hero-open-close.gif](./unboxing-hero-open-close.gif) — Real-app 18-frame continuous reversible Hero opening & closing animation
  - [qa-stage-c-unbox.json](./qa-stage-c-unbox.json)

---

## 1. Architecture Delivered (Single Engine, Zero Separate rAF, Zero Preload Leak)

1. **Continuous Reversible State Machine (`animation/product/GiftUnboxingStateMachine.ts`)**:
   - Replaced hard discontinuous jumps (`0 → 0.65 → 1`, `1 → 0`) with cubic ease-in-out continuous reversible progress `0.0..1.0` (`1.35s` open / `0.95s` close), stepped exclusively inside **`seasonalEngine.subscribeFrame(...)`** (ZERO extra `requestAnimationFrame` loop!).
   - Separated semantic state subscriptions (`Closed | HoverArmed | Opening | Opened | Closing`) from high-frequency visual progress subscriptions (`subscribeVisualProgress`) — ZERO 60fps React re-renders!
   - Exported `evaluateUnboxingChoreography(p)` synchronizing:
     - `claspRelease` (`0.00..0.18`, `BrassClaspLatch` unlatching `0 → -42°`),
     - `lidOpenNorm` (`0.10..0.90`, `BoxLidHinge` opening `0 → -96°`),
     - `seamWarmGlow` (`0.14..0.78`),
     - `cameraElevate` (`0.08..0.94`, box base anchored at `Y=0`),
     - `trayHighlight` (`0.45..1.00`), and `stripFrameFloat` (`0..11`).
2. **Interaction Ownership & Modal Precedence Fixes**:
   - **Hover-open click locks open**: Clicking the box while hover-opening/hover-open locks `isLockedOpen = true` instead of unexpectedly closing; leaving pointer while locked keeps the box open. Clicking again when already locked closes smoothly & sets `suppressHoverUntilLeave = true` until pointer leaves.
   - **Capture-phase Escape precedence (`useUnboxingExperience.ts` + `OrderLetterDialog.tsx`)**: Pressing `Escape` while `OrderLetterDialog` (`<dialog open>`) is open closes ONLY the dialog while preserving the opened Gift Box (`firstEscapeClosesOnlyDialog: true`); a second `Escape` closes the Gift Box cleanly.
   - **Reduced Motion / Static Mode**: Snaps cleanly and stably between `0` and `1` with zero forced animation.
3. **Same-Model Continuous Strip + Single Active On-Demand 3D Viewer**:
   - `ContinuousUnboxStripView.tsx`: Displays matched `studio-closed-{id}.webp` at `0%`, lazily loads `unbox-strip-{id}.webp` (`182–222 KB`, 12 frames) strictly on hover/click/scroll approach, cross-interpolates smoothly across frames `0..11` without extra `<canvas>` or WebGL context, and displays full-res `opened-{id}.webp` at `100%`.
   - `GiftBox3DCanvas.tsx`: Removed independent `requestAnimationFrame` loop, removed initial double GLB load bug, removed competing double exponential damping on `openProgress`, wired `BrassClaspLatch`, `BoxLidHinge`, damped pendulum `JadeConicalCharm`, `getQualityRenderScale`, stale-load GPU disposal, and `webglcontextlost` recovery.
   - `productViewerCoordinator.ts` + `ScrollUnboxingSection.tsx`: Enforces at most `1` active product WebGL canvas across Hero and Chapter 04; Chapter 04 is strictly gated behind `IntersectionObserver` (`rootMargin: '220px'`) eliminating the Stage A initial offscreen GLB/WebGL leak (`initialGlbCount: 0`, `initialProductWebGL: 0`).
4. **Non-Obscuring Hero Inspection Drawer (`InteractiveGiftShowcase.tsx`)**:
   - Repositioned compact specialty inspection drawer strictly **beside** the opened gift box on desktop (`0.0%` coverage across `1920×1080`, `1440×900`, `1280×800`, `1024×768`; `0.00px` H1/CTA/base shift; `0px` horizontal overflow on desktop & mobile `390×844` / `430×932`).

---

## 2. Verification Summary
- **Unit Suites**: `8/8` PASS (`DRAGON`, `PHOENIX`, `GOAT`, `ENTRANCE`, `ORDER_SERVICE`, `RENDER_BUDGET`, `WIND_FIELD`, **`UNBOX_01_UNIT_PASS`**).
- **Chrome CDP (`qa-stage-c-unbox.json`)**: `UNBOX_01_CDP_PASS` (`initialGlbCount: 0`, `initialStripCount: 0`, `initialProductWebGL: 0`, `hoverClickLocksOpen: true`, `firstEscapeClosesOnlyDialog: true`, `h1DeltaY: 0`, `ctaDeltaY: 0`, `trayCoversStagePct: 0%` at all viewports, `hero3dReady: true`, `afterProductContextLoss.stripFallbackVisible: true`, Chapter 04 manual `78%` lock preserved across scroll + `OrderLetterDialog`, exact `6/8/10/12` items across all 4 editions, `0` errors).

---

## 3. Stage D Separate Warm Benchmarks (`>= 20s`) & Clean Production Smoke

> **Honest Environment Disclosure**: Benchmarks were recorded under headless Chrome with **ANGLE SwiftShader (CPU software rasterizer — NOT hardware GPU)**. Static fallback 60 FPS is strictly reported separately from active WebGL FPS and never conflated; physical hardware GPU FPS remains **`NOT_VERIFIED`**.

### Separate `>= 20s` Warm Benchmarks (`qa-stage-d-benchmarks.json` — `STAGE_D_PERF_PASS`)

| Scenario | Renderer / Active Canvases | Duration | p50 | p95 | p99 | Avg | Effective FPS | GLB / Hygiene |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **Default Hero (Initial Software-Safe Static)** | `1` canvas (`0` product WebGL) | `20,203 ms` | **`16.7 ms`** | **`16.7 ms`** | **`16.8 ms`** (`-74.8%` vs baseline `66.6 ms`) | `19.92 ms` | `50.19 FPS` *(60 FPS steady-state)* | **`0` GLB, `0` strip, `0` letter leak** |
| **Hero WebGL High (Single Context)** | `2` canvases (`0` product WebGL) | `20,697 ms` | `533.1 ms` | `599.7 ms` | `707.0 ms` | `544.66 ms` | `1.84 FPS` *(SwiftShader CPU)* | **`0` GLB before 3D click** |
| **Active 3D Product Viewer (Ch.04 Upgraded GLB)** | `3` canvases (`1` product WebGL) | `20,718 ms` | `1,032.8 ms` | `2,377.0 ms` | `2,377.0 ms` | `1,090.42 ms` (`-20.4%` vs baseline `1,370 ms`) | `0.92 FPS` *(SwiftShader CPU)* | `1` WebP-GLB (`632 KB`, `-48%`), TTI `10,322 ms` (CPU), **disposed cleanly (`0` WebGL after toggle off)** |

### Clean Production Build Regression (`qa-stage-d-prod.json` — `STAGE_D_PROD_PASS`)
- **Evidence Board**: [sheet-stage-d-prod-regression.webp](./sheet-stage-d-prod-regression.webp) (`131 KB`)
- **Production Hygiene (No `VITE_LX_QA`)**: `__LX_HERO_DEBUG__ === undefined`, `__LX_ENGINE__ === undefined`, `__LX_UNBOX_DEBUG__ === undefined`, `0` old forms in `#dat-qua`, `0` initial GLBs, `0` leaked letter assets, `0` obsolete creature GLBs, `0` console/page/network errors.
- **Commerce & Interaction Parity**: **`8/8` CTA routes PASS** (Desktop Navbar, Hero Personal, Hero Corporate, Hero Opened Tray + Escape precedence verified, Chapter 03 Collection, Chapter 04 Unboxing, Chapter 07 Closing, Mobile `390×844` Navbar with `0px` overflow), all `4` edition prices verified (`1.850.000`, `2.250.000`, `2.850.000`, `3.650.000`), `QuotaExceededError` handled cleanly with alert, truthful local-demo receipt (`LX27-...`, no real order sent).

### Explicitly `NOT_VERIFIED`
- Physical desktop/mobile hardware GPU FPS & thermal behavior
- Real physical iOS/Android touch devices
- Safari / Firefox engines
- Real OS Vietnamese IME composition (Telex/VNI) inside `OrderLetterDialog`

