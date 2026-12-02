# LX-V2-HERO-VISUAL-RECOVERY-01 — Stage E Final Report (`VISUAL-DEMO-QA-01`)

- **ID / Prompt Version**: `LX-V2-HERO-VISUAL-RECOVERY-01` Stage E / `2.6.3` (incl. Mandatory Addendum `GIFT-HOVER-FOCUS-01`)
- **Status**: **`LX_V2_HERO_VISUAL_RECOVERY_01_TECH_COMPLETE` / `AWAITING_OWNER_VISUAL_APPROVAL`**
  *(All technical, visual-recovery, interaction, and clean-production QA gates across Stages A–E PASS; final subjective aesthetic acceptance rests with the owner. **STOPPED cleanly after Stage E — `HANDOFF-07` (v2.6.2) was NOT executed per owner override.**)*
- **Base SHA**: `9d160e40b3f48f92ce279334e5369f8d8dff6edd` (Stage D)
- **Stage Commit Lineage**:
  - Stage A (`CONCEPT-CALIBRATION-01`): `7a0b04b0ae49b5f3b1f78864f494f36dc13f3a5c`
  - Stage B (`HERO-FRAME-01` + `PRODUCT-SILHOUETTE-02` + `GIFT-HOVER-FOCUS-01`): `6977713f361b33e3b0a6c36c250d93d8bbc00580`
  - Stage C (`DAWN-LIGHT-02` + `LANDSCAPE-COHESION-02` + `CLOUD-02` + `LANTERN-02`): `f99b2017bae1447ffb8958ac5599d060a50cd1d1`
  - Stage D (`ENTRANCE-02` + `GAZE-02`): `9d160e40b3f48f92ce279334e5369f8d8dff6edd`
  - Stage E (`VISUAL-DEMO-QA-01`): *(this commit)*

---

## 1. Clean Production Verification Summary (NO `VITE_LX_QA`)

### 1.1 Typecheck, Build & Unit Test Suites
- `npx tsc --noEmit`: **PASS** (exit 0)
- Clean production `npm run build` (without `VITE_LX_QA`): **PASS** (exit 0)
- **`11/11` Unit Test Suites PASS**:
  1. `CONCEPT_CALIBRATION_01_UNIT_PASS` (`test-concept-calibration.mjs`)
  2. `UNBOX_01_AND_GIFT_HOVER_FOCUS_01_UNIT_PASS` (`test-unboxing-state-machine.mjs`)
  3. `STAGE_A_PRODUCT_COMPOSITION_UNIT_PASS` (`test-product-composition.mjs`)
  4. `STAGE_C_INTERACTION_UNIT_PASS` (`test-stage-c-interaction.mjs`)
  5. `ENTRANCE_CHOREOGRAPHY_UNIT_PASS` (`test-entrance-choreography.mjs`)
  6. `DRAGON_MESH_RIG_UNIT_PASS` (`test-dragon-mesh-rig.mjs`)
  7. `PHOENIX_MESH_RIG_UNIT_PASS` (`test-phoenix-mesh-rig.mjs`)
  8. `GOAT_MESH_RIG_UNIT_PASS` (`test-goat-rig.mjs`)
  9. `ORDER_SERVICE_REAL_UNIT_PASS` (`test-order-service.mjs`)
  10. `RENDER_BUDGET_UNIT_PASS` (`test-render-budget.mjs`)
  11. `WIND_BLOSSOM_LANTERN_UNIT_PASS` (`test-wind-field.mjs`)

### 1.2 Clean Production Chrome CDP Matrix (`qa-stage-e.json`)
- **Browser / Environment**: Chrome Headless CDP on Windows, Intel UHD Graphics 620 hardware WebGL, serving clean `dist/` over `127.0.0.1`.
- **QA Global Leakage Check**: `qaGlobalsAbsentAll: true` (`__LX_HERO_DEBUG__`, `__LX_ENGINE__`, `__LX_UNBOX_DEBUG__` all strictly `undefined` across all 7 viewports).
- **Initial Lazy Network Discipline**: `glbRequestsOnInitialLoad: []`, `letterChunkOnInitialLoad: []`, `obsoleteCreatureGlbs: []`.
- **Runtime Errors**: `console: []`, `page: []`, `failedRequests: []` (`0` errors).
- **Viewport & Layout Matrix** (all `overflowX <= 0`, `closingFormsCount === 0`, single Hero WebGL canvas on desktop `heroWebglCanvases === 1`):
  - Desktop: `1920×1080` (`heroHeight: 1080px`), `1440×810` (`810px`), `1440×900` (`900px`), `1280×800` (`800px`), `1024×768` (`768px`, both glowing lanterns visible, `0` overflow).
  - Mobile Portrait: `390×844` (`overflowX: 0`), `430×932` (`overflowX: 0`).
- **Mandatory `GIFT-HOVER-FOCUS-01` (Clean Production)**:
  - `widthRatio: 1.1444×` (`0.90 → 1.03`), `contactDriftPx: 1.95 px` (`<= 2 CSS px`), `drumDeltaPx: 0.33 px`.
  - `remainedClosedAfter2250msHover: true`, `glbLoadedDuringHover: 0`, `remainedOpenAfterLeave: true`, `returnedToRestAfterClose: true`.
  - Chapter 04 scroll/manual slider regression: `before: 42 → after: 100` (`changed: true`, completely unaffected).
- **`8/8` Order CTA Routes → Single `OrderLetterDialog`**:
  - Verified **`8/8` PASS** (`Navbar Desktop`, `Hero Personal`, `Hero Corporate`, `Hero Opened Tray`, `Ch.03 Collection Gallery`, `Ch.04 Unboxing`, `Ch.07 Closing Personal`, `Ch.07 Closing Corporate`) opening `"Thư gửi Lộc Xuân"` with matching `personal`/`corporate` selection, unified upright `Sơn Son` thumbnail, `1.850.000đ` pricing, and truthful local-demo persistence notice (`"Chỉ lưu tóm tắt trên thiết bị, chưa gửi đơn hàng thật đến Lộc Xuân"`).
- **Accessibility & Safety Modes**:
  - `Effects-Off` (`Hiệu ứng: Tắt`): switches cleanly to static fallback retaining visible sunrise disc, lit lanterns, upright gift box, and zero blank canvas.
  - `prefers-reduced-motion: reduce`: settles immediately to `AMBIENT` (`entrancePlays: 0`, replay button hidden, zero forced entrance, clear explicit gift open/close).
- **Basic Smoothness Sanity** *(NOT a HANDOFF-07 benchmark campaign)*: Single Hero WebGL context (`heroWebglCanvases: 1`), single unified `seasonalEngine` rAF loop; `1920×1080 High` 3s rAF sample `p50 = 33.2 ms / p95 = 49.6 ms / mean ~34.0 FPS` on Intel UHD 620.

---

## 2. Complete Visual Evidence Index (`< 800 KB` WebP Boards + Real Motion Clips)

| Stage | Compact Evidence Boards & Motion Clips | Size |
|---|---|---:|
| **A** | [`stage-a-calibration/sheet-stage-a-calibration-overlay.webp`](../stage-a-calibration/sheet-stage-a-calibration-overlay.webp) | `352.7 KB` |
| **B** | [`stage-b-frame-product/sheet-pilot-son-son-and-plinth.webp`](../stage-b-frame-product/sheet-pilot-son-son-and-plinth.webp) | `163.2 KB` |
| **B** | [`stage-b-frame-product/sheet-stage-b-hero-vs-concept16.webp`](../stage-b-frame-product/sheet-stage-b-hero-vs-concept16.webp) | `257.7 KB` |
| **B** | [`stage-b-frame-product/sheet-gift-hover-focus-states.webp`](../stage-b-frame-product/sheet-gift-hover-focus-states.webp) | `214.5 KB` |
| **B** | [`stage-b-frame-product/clip-gift-hover-focus-and-open.gif`](../stage-b-frame-product/clip-gift-hover-focus-and-open.gif) | `1,695.1 KB` |
| **C** | [`stage-c-dawn-atmosphere/sheet-stage-c-resting-vs-concept16.webp`](../stage-c-dawn-atmosphere/sheet-stage-c-resting-vs-concept16.webp) | `351.9 KB` |
| **C** | [`stage-c-dawn-atmosphere/sheet-stage-c-lighting-on-off-and-closeups.webp`](../stage-c-dawn-atmosphere/sheet-stage-c-lighting-on-off-and-closeups.webp) | `343.6 KB` |
| **D** | [`stage-d-entrance-gaze/sheet-stage-d-entrance-keyframes-and-gaze.webp`](../stage-d-entrance-gaze/sheet-stage-d-entrance-keyframes-and-gaze.webp) | `413.6 KB` |
| **D** | [`stage-d-entrance-gaze/clip-stage-d-natural-fresh-load-0-10s.gif`](../stage-d-entrance-gaze/clip-stage-d-natural-fresh-load-0-10s.gif) | `1,939.3 KB` |
| **E** | [`stage-e-visual-demo-qa/sheet-stage-e-final-hero-matrix.webp`](sheet-stage-e-final-hero-matrix.webp) | `348.9 KB` |
| **E** | [`stage-e-visual-demo-qa/sheet-stage-e-interaction-safety-mobile.webp`](sheet-stage-e-interaction-safety-mobile.webp) | `243.5 KB` |

---

## 3. Source Lineage, Remaining Visual Deviations & `NOT_VERIFIED` Scope

1. **Source Lineage Preserved**: Canonical `16-zodiac-hero-concept.png` (`SHA-256 4cb911e9...`), `15-handwritten-order-concept.png`, all `production-sources/` & `supplement-256/` & `letter-257/` & `letter-ui-258/`, `edition-son-son.webp`, and local `D asset/raw.zip` remain untouched. Full Concept 16 is NEVER used as a runtime background.
2. **Remaining Aesthetic Differences vs Concept 16 (Honest Assessment)**:
   - **Other 3 Editions**: Only the `Sơn Son Hồng Phúc` upright pilot was upgraded per spec; `Ngọc Bích`, `Hoàng Kim`, and `Trầm Hương` remain on their verified baseline models until the owner approves the pilot and authorizes upgrading them.
   - **Panoramic Bottom Cloud Swirls**: Lower foreground ornamental clouds are cleanly layered from supplied `supplement-256/atmosphere/01-cloud-large` (`389×164`) & `02-cloud-wide` (`344×127`) at `<= 1.0×` native scale (zero upscaling/stretching). A bespoke non-repeating `1920×320` RGBA cloud ribbon illustration would be needed if unique continuous foreground swirl tendrils are desired later.
   - **Phoenix Start Pose**: Starts in a near-roof hovering/gathered pose (`0.832×` projected roof width) rather than physically perched talon-on-tile, because only the flying `03-downstroke-crop.png` source exists.
   - **Dragon & Gift Bright Highlight Contrast**: In Concept 16's hand-painted concept, the Dragon's golden scales and red woven lacquer box carry stronger painted rim highlights than the neutral source sprite / Cycles PBR albedo; Stage C added unified dawn rim shading without washing out sRGB fidelity.
3. **Explicitly `NOT_VERIFIED` / `DEFERRED`**:
   - **`HANDOFF-07` (v2.6.2)**: Explicitly deferred per owner override (not executed).
   - **Real backend / payment API**: `NOT_IMPLEMENTED` (frontend practice/demo site).
   - **Cross-browser / physical hardware**: Safari, Firefox, physical mobile touchscreens/keyboards, and GPUs other than Intel UHD 620 remain `NOT_VERIFIED`.
   - **Owner Aesthetic Signoff**: Technical PASS is not aesthetic approval; awaiting owner visual review.
