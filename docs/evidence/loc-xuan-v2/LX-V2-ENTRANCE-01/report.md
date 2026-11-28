# LX-V2-ENTRANCE-01 (HANDOFF-03 Stage E) — One-Shot `0–8s` Long Phụng Nghênh Xuân & Final HANDOFF-03 Verification Report

- **Checkpoint ID / Prompt Version**: `LX-V2-ENTRANCE-01` / `HANDOFF-03 v2.5.6` (Active Post-Letter Handoff Stage E + Full Final Regression & Perf Audit)
- **Status**: **`ENTRANCE_01_PASS` / `HANDOFF_03_COMPLETE`** (All Stages A–E implemented, verified via all 5 unit suites + Chrome CDP against production `dist/`, pushed directly to `origin/main` per `DIRECT-MAIN-253.md`)
- **Base Commit (`origin/main`)**: `8920d59050066ec9fcbbe5ca4962c79a5104486e` (`ZODIAC-01` Stage D)
- **Canonical Concept Reference**: `docs/art-references/loc-xuan-v2/16-zodiac-hero-concept.png`
- **Scope Boundary**: Completed Stages A (`LANDSCAPE-01`), B (`WATER-01`), C (`ATMOSPHERE-01`), D (`ZODIAC-01`), and E (`ENTRANCE-01`). **Stopped cleanly — `HANDOFF-04` NOT executed.**

---

## 1. One-Shot `0–8s` Entrance Architecture (`animation/engine/EntranceChoreography.ts`)

- **Strict State Machine (`WAIT_READY -> INTRO (0.0..8.0s active time) -> AMBIENT`)**:
  - Driven exclusively by the single `SeasonalExperienceEngine` rAF loop inside `HeroCreatureStage.tsx` (`0` extra rAF loops, `0` `setTimeout` chains, `0` modulo-30s repeats).
  - Session-level one-shot latch (`sessionEntranceSettled`) ensures re-enabling effects after toggling `static` or `prefers-reduced-motion` resumes directly in `AMBIENT` without ever replaying the intro.
  - Skips straight to `AMBIENT` on `prefers-reduced-motion`, `quality === 'static'`, `!config.enabled`, user already scrolled (`heroExitProgress > 0.22`), or late asset readiness (`> 2.4s`). Pauses cleanly while hidden/offscreen and recalculates smoothly on resize without restarting.
- **Dragon Ground-Corridor Ascent (`DragonEntranceOverride`)**:
  - Emerges visibly at `t = 0.0..0.6s` from the illuminated lower-left mossy riverbank & auspicious cloud corridor (`anchors.points.groundLaunch` at `normX = 0.3375, normY = 0.7794`, cleanly clear of the crimson left headline/CTA safe zone and 4-pillar block).
  - Climbs along a smooth cubic Bézier arc through open river mist and valley sky with strictly monotonic scale growth `0.24 -> 1.00`, restrained climb pitch, and quintic smoothstep handoff (`6.75..8.0s`) into exact `DRAGON-03` ambient.
- **Phoenix Đình Làng Roof Takeoff (`PhoenixEntranceOverride`)**:
  - Anchored directly atop projected `anchors.points.pavilionRoof` (`normX = 0.8213, normY = 0.4592`, `pavilionRoofWidthPx = 211.7 px`) with initial scale matched to architectural roof width (`0.351`). *Honest limitation*: uses calm gathered wing deformation of the supplied flying Phoenix artwork (`PHOENIX-01/02`) rather than a separate perched pose sprite.
  - Launches cleanly at `t = 1.9..2.0s` with elevated articulated wingbeat tempo (`1.55×` frequency, `1.18×` amplitude easing back to `1.0×`), strictly monotonic scale growth `0.351 -> 1.00`, and seamless handoff into `PHOENIX-02` ambient.
- **Left-Facing Đinh Mùi Goat Reactive Gaze (`GoatGazeOverride`)**:
  - Tracks live projected stage coordinates: calm neutral (`0..0.6s`) → ascending Dragon (`0.6..2.2s`, pitch rising `-5.99° -> +0.48°`) → launching Phoenix (`2.2..4.8s`, lifting smoothly to `+22°`) → Reunion sky midpoint (`4.8..6.8s`) → calm ambient breathing (`6.8..8.0s`).
  - All 4 hooves remain locked at **`0.000 px`** across every entrance keyframe (`maxEntranceHoofShiftPx: 0`).
- **Mobile (`< 1024px`) Behavior**:
  - Mobile portrait renders the dedicated compact valley art window (`HeroLandscapeStatic` + `DragonMobileCanvas` + `PhoenixMobileCanvas` + grounded left-facing `goat-01-mobile`) in immediate calm ambient/static presentation without desktop long-arc takeoff to preserve vertical readability and mobile frame budget (`0px` horizontal overflow on `390×844` and `430×932`).

---

## 2. All 5 Unit Suites & Build Verification

| Suite / Command | Result | Key Metrics |
|---|---|---|
| `npm run typecheck && npm run build` | **PASS** | `0` TS errors; `HeroCreatureStage` `72.74 kB`, `OrderLetterDialog` `31.72 kB` (lazy) |
| `test-entrance-choreography.mjs` | **`ENTRANCE_CHOREOGRAPHY_UNIT_PASS`** | Monotonic Dragon `[0.24..1]`, Phoenix `[0.351..1]`, `oneShotVerifiedAcross30sWrap: true`, reduced-motion & late-readiness skip verified |
| `test-goat-mesh-rig.mjs` | **`GOAT_MESH_RIG_UNIT_PASS`** | `facing: "screen-left"`, `maxHoofDispPx: 0`, `maxHeadStretchPct: 0.000069%`, `snoutLiftPxAt18Deg: -32.97 px` |
| `test-dragon-mesh-rig.mjs` | **`DRAGON_MESH_RIG_UNIT_PASS`** | `570` verts / `914` tris, `maxSeamErrPx: 0`, `maxHeadStretchPct: 0.000246%` |
| `test-phoenix-mesh-rig.mjs` | **`PHOENIX_MESH_RIG_UNIT_PASS`** | `515` verts / `888` tris, `maxSeamErrPx: 0`, `farWingSwingPx: 138.16` |
| `test-order-service-unit.mjs` | **`ORDER_SERVICE_REAL_UNIT_PASS`** | `4` editions, `10` discount tiers, corrupt recovery, storage throw/drop handling, summary-only PII |

---

## 3. Real-App Chrome CDP Final QA, Performance & Full `OrderLetterDialog` Regression

Executed via `node docs/evidence/loc-xuan-v2/LX-V2-ENTRANCE-01/tools/qa_handoff03_final_cdp.mjs` against production `dist/` (`vite preview`):

- **Zero Runtime Errors & Strict Lazy Hygiene**:
  - `consoleErrors: 0`, `pageExceptions: 0`, `failedRequests: 0`
  - `leakedLetterAssets: []` before opening dialog (`PlaywriteVN-Variable.ttf`, `OrderLetterDialog`, stationery images strictly lazy-loaded; `lazyLetterLoadedAfterOpen: true`)
  - `obsoleteCreatureGlbs: []` (zero legacy dragon/phoenix GLB fetches)
- **Single WebGL Context & 30s Non-Repeat Proof**:
  - `webglCanvases: 1`, `drawCalls: 24`, `triangles: 6,470`, `geometries: 24`, `textures: 20`
  - All 4 passes active (`landscapeMode: "webgl-3d"`, `dragonMode: "webgl-mesh"`, `phoenixMode: "webgl-mesh"`, `goatMode: "webgl-mesh"`)
  - After seeking `30.4s -> static -> high -> 31.0s`: `after30sWrap = { state: "AMBIENT", introActiveSec: 8, playCount: 1 }`
  - `maxEntranceHoofShiftPx: 0` across all keyframes (`0.6s, 1.8s, 2.0s, 3.0s, 4.5s, 6.5s, 8.0s`)
- **Comparable Steady-State Performance (`>= 20s` Continuous AMBIENT High Quality, `1440×900`)**:
  - **Measured Environment**: Headless Chrome software WebGL — `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` (**CPU software rasterizer, NOT hardware GPU**).
  - **Metrics**: `durationMs: 20,558 ms`, `sampleCount: 40`, `p50Ms: 533.0 ms`, `p95Ms: 599.7 ms`, `meanMs: 513.94 ms`, `maxMs: 599.8 ms`, `totalTransferBytes: 3,898,558 B` (`3.90 MB`).
  - *Honest interpretation*: Full-viewport 4-pass alpha-blended WebGL (`6,470` triangles, `24` draw calls, custom GLSL sky/water/fog/shafts) is CPU-fillrate-bound on SwiftShader software rasterizer; real hardware GPU FPS (`60fps` target) remains explicitly **`NOT_VERIFIED`** in this headless environment.
- **Hero Layout Stability & Multi-Viewport**:
  - Gift open/close shift: `h1DeltaPx: 0`, `ctaDeltaPx: 0`, `pedestalDeltaPx: 0`
  - Viewports `1920×1080`, `1440×900`, `1280×800`, `390×844`, `430×932`: all `overflowX: false`
  - `prefers-reduced-motion: reduce`: immediate static/AMBIENT fallback (`staticLandscapeVisible: true`, `staticGoatVisible: true`)
- **Full `OrderLetterDialog` Regression (`LETTER-IMPLEMENT-01` 100% Preserved)**:
  - Closing section `#dat-qua`: `oldFormsInClosing: 0`, `oldInputsInClosing: 0`
  - CTA routes verified (`hero-personal`, `hero-corporate`, `navbar-order`, `closing-section`): `4/4` `openOk: true`, `closedOk: true`, `scrollDelta: 0`
  - Semantic `<h2>` present, real catalog product image loaded (`productImgLoaded: true`), `QuotaExceededError` handled cleanly without false seal (`storageErrorHandled: true`), truthful local-demo receipt rendered (`hasTruthfulDemoCopy: true`)

### Visual Evidence
- Animated full 0–8s entrance + ambient handoff GIF: [01-entrance-full-8s-and-ambient.gif](./01-entrance-full-8s-and-ambient.gif)
- 8-keyframe contact sheet + `OrderLetterDialog` regression + Mobile 390 valley + perf summary: [02-entrance-keyframes-and-regression.webp](./02-entrance-keyframes-and-regression.webp)
- Raw final CDP telemetry JSON: [qa-handoff03-final.json](./qa-handoff03-final.json)

---

## 4. Honest `NOT_VERIFIED` Limitations

- Real hardware GPU desktop FPS (measured under CPU SwiftShader only).
- Safari / WebKit, Firefox, and physical mobile devices (iOS / Android touch & mobile keyboard `visualViewport`).
- Separate perched Phoenix artwork (current takeoff uses calm gathered wing articulation of supplied flying `PHOENIX-01` artwork).
- Physical OS Unikey/Telex IME composition (synthetic `CompositionEvent` only).
- Real backend/payment integration (order letter remains truthful browser-local demo summary).
