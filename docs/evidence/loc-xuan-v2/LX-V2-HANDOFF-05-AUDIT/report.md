# LX-V2-HANDOFF-05 — Stage A Audit & Lighting ON/OFF Verification Report (v2.6.0)

- **Baseline Commit**: `c821a7b3ff8b8102fe74824caaf36fe5b2039056` (built atop `HANDOFF-04` commit `dff30be83c581541c6155ba793e5f4e2e39db871`)
- **Tooling Verified**: Blender `5.3.0` (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`), Node/Chrome CDP headless WebGL (ANGLE SwiftShader CPU software rasterizer).
- **Evidence Boards (Compact WebP `< 800 KB`)**:
  - [sheet-lighting-on-off-verified.webp](./sheet-lighting-on-off-verified.webp) (`246 KB`)
  - [sheet-stage-a-product-audit.webp](./sheet-stage-a-product-audit.webp) (`190 KB`)
  - [baseline-handoff05.json](./baseline-handoff05.json)

---

## 1. Lighting ON vs OFF Retest & Root-Cause Resolution

### Root Cause of Identical Blob in `HANDOFF-04` Stage B
- Confirmed via `git ls-tree`: `desktop-1440x900-webgl-high.png`, `lighting-on-1440.png`, and `lighting-off-1440.png` in `LX-V2-SCENE-COHESION-01` shared Git blob `ca691e2ae7b691777d295484b47b15159ac0e3cd`.
- **Exact Root Cause**: Stage B (`cd2ab56`) executed `window.__LX_ENGINE__?.updateConfig?.({ lighting: { enabled: false } })` **before** Stage C (`04c027d`) exposed `updateConfig` on `window.__LX_ENGINE__`. Because optional chaining silenced the missing method, `lighting.enabled` remained `true` during the Stage B capture.

### Live Verification on Current `HEAD` (Identical Camera / `t = 15.0s` / `high` WebGL / Paused State)
- **Lighting ON SHA-256**: `21441a8e169b88f1a132d8374caaa8d3cff4c6731186e2b2052c5999ded8322e`
- **Lighting OFF SHA-256**: `40b4d05e8f4203602ef8f430b32545ea9ae423e738777b5076c3f68dd1a5c5fa`
- **Distinct ON/OFF Output**: **PASS (`true`)** — `0` runtime lighting defect found (no `LIGHTING-01` redo required).
- **WebGL & DOM State Deltas**:
  - `drawCalls`: `27` (ON) → `26` (OFF) — `sunShaftsMesh` culled cleanly when `lighting.enabled === false`.
  - `leftSpillOpacity`: `0.261` → `0`, `rightSpillOpacity`: `0.251` → `0`.
  - **Full Frame (`1440×900`)**: `16.62%` pixels changed (`215,339 px`), max RGB delta `87`, RMSE `4.027`.
  - **ROI — Left Lantern Spill + Peach Blossom Rim**: `54.30%` changed, max RGB delta `87`, mean luma shift `+5.926`.
  - **ROI — Right Lantern Spill + Apricot Rim**: `53.35%` changed, max RGB delta `82`, mean luma shift `+3.816`.
  - **ROI — Đình Làng Warm Windows + Eave Sun Rim**: `45.84%` changed, max RGB delta `47`, mean luma shift `+2.908`.
  - **ROI — Valley Sun Shafts + Dragon/Phoenix Dawn Sun Rim**: `26.82%` changed, max RGB delta `23`, mean luma shift `+1.076`.

---

## 2. Complete Product Artwork, 3D Model & Unboxing Audit (Current Baseline Defects)

### A. Visual & Structural 3D Model Audit (`scripts/blender/build_gift_boxes.py` & `asset/models/gift-box-*.glb`)
1. **CRITICAL MESH NORMAL / CULLING BUG**: In `sheet-stage-a-product-audit.webp` Tile 3 (`Chapter 04 Current 3D GLB @ 0%`), the **front woven wall of the closed box is see-through (backface-culled)** in Three.js, exposing the interior specialty jars even at `0%` closed!
2. **Closed Artwork vs Opened 3D Visual Mismatch**:
   - `edition-son-son.webp` (`78.5 KB`) is a rich front-facing lacquer/rattan luxury hamper with crisp brocade bow, emerald knot, curved golden nón-lá lines inlaid on domed translucent jade, lush emerald tassel, deep crimson satin sash, and 2 golden 5-petal apricot blossom pins.
   - Current `opened-*.webp` (`44–50 KB`) & `gift-box-*.glb` (`1.22–1.31 MB`) exhibit severe CG degradation:
     - **Bow (`SilkBowRibbon`)**: thin open-strip pale pinkish loop instead of a voluminous pleated crimson-gold silk brocade bow.
     - **Center Sash (`BoxCenterSash`)**: washed-out pale dusty pink slab (`sheen: 0.75` washing out dark red).
     - **Velvet Tray (`InnerTray`)**: pale greyish-taupe dividers (`sheen: 0.85` under Cycles 5.3 washes dark crimson/emerald velvet to grey).
     - **Woven Rattan (`BoxBodyWovenShell`)**: overly coarse dark-creviced brick grid instead of fine Vietnamese twill/diagonal woven bamboo lacquer.
     - **Jade Charm (`JadeConicalCharm`)**: 11 floating gold icospheres stuck onto the disc instead of flush engraved curved golden nón-lá ridge lines; rigid straight pin-like tassel strands.
     - **Lid Inner Lining (`BoxLidLining`)**: flat pale beige plane instead of rich embossed satin champagne-gold brocade with mitered trim.
     - **Proportions & Camera Mismatch**: Hero `edition-*.webp` presents a tall standing/front-rich luxury box whereas current GLB is a shallow `36×28×12 cm` flat tray viewed from a high camera, making closed Hero and opened 3D look like two unrelated boxes.
3. **Catalog Contract Preservation (Confirmed 100% Intact)**:
   - All 4 editions (`son-son`: `1.850.000đ`/6, `ngoc-bich`: `2.650.000đ`/8, `hoang-kim`: `3.850.000đ`/10, `tram-huong`: `5.600.000đ`/12) and all 12 `Specialty__<id>` IDs in `catalogData.ts` match `build_gift_boxes.py`.

### B. Unboxing Architecture, Interaction & Lifecycle Audit
1. **Discontinuous Unboxing Motion (`animation/product/GiftUnboxingStateMachine.ts`)**:
   - `beginOpening` hard-jumps `openProgress` `0 → 0.65`, then `setTimeout` jumps to `1`; `beginClosing` hard-jumps `1 → 0`. Zero continuous eased reversible motion.
2. **Hover-Open Click Bug**:
   - Clicking a box that is already open from hover closes it instead of locking it open (`isLockedOpen = true`).
3. **Escape Precedence Bug (`src/hooks/useUnboxingExperience.ts`)**:
   - Global `window.addEventListener('keydown')` closes the gift box on `Escape` even when `<dialog open>` (`OrderLetterDialog`) is the topmost modal.
4. **Separate rAF Loop, Double Damping & Double GLB Load (`src/ui/scene/GiftBox3DCanvas.tsx`)**:
   - Runs an independent `window.requestAnimationFrame` loop (violating single-engine architecture).
   - Applies extra exponential damping on top of `openProgress` (competing with scroll/state machine).
   - Both `useEffect([editionId])` and mount `useEffect([])` invoke `loader.load(...)` on initial mount (double load race).
   - Ignores `getQualityRenderScale` from `renderBudget.ts` (hard-coded `Math.min(2, dpr)`).
5. **Eager Offscreen Chapter 04 WebGL & GLB Load (`src/ui/sections/ScrollUnboxingSection.tsx`)**:
   - `use3DStage` defaults to `true` with NO `IntersectionObserver` gate, so Chapter 04 mounts a **2nd WebGL context** offscreen at initial page load, causing a `4064.6 ms` main-thread stall on SwiftShader and downloading `gift-box-son-son.glb` before user interaction!
   - 2D fallback switches sharply at `effectiveProgress >= 0.45`.
6. **Hero Showcase Issues (`src/ui/scene/InteractiveGiftShowcase.tsx`)**:
   - Default `'art'` mode simply CSS-crossfades two mismatched images; inspection panel (`lg:bottom-[58px]`) sits over the box area; `setTiltState` triggers React re-renders inside `subscribeFrame` in 3D mode.

---

## 3. Baseline Performance Measurements (Separate `>= 20s` Warm Runs)

> **Honest Environment Disclosure**: Measured in headless Chrome with **ANGLE SwiftShader (CPU software rasterizer — NOT hardware GPU)**. Static fallback FPS is explicitly reported separately from active WebGL FPS and never conflated.

| Benchmark Scenario | Renderer / Mode | Duration | Samples | Avg Frame | p95 | Max Spike | Effective FPS | Active WebGL Canvases |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| **Default Hero (Initial Load)** | Software-safe `static` + offscreen Ch.04 WebGL leak! | `20,503 ms` | `830` | `24.70 ms` | `16.70 ms` | `4,064.6 ms` | `40.48 FPS` | `1` *(leaked by eager Ch.04!)* |
| **Active 3D Product Viewer (Ch.04 + Hero High)** | 2 concurrent WebGL contexts (SwiftShader CPU) | `21,920 ms` | `16` | `1,370.0 ms` | `1,699.2 ms` | `1,699.2 ms` | `0.73 FPS` | `2` *(must cap to 1 active!)* |

---

## 4. Stage B–C Remediation Plan
- **Stage B (`PRODUCT-01`)**: Fix backface normals (`recalc_face_normals` + closed solid shells), overhaul weave/velvet/sash/bow/jade/tassel/lining/12-vessels PBR & studio camera/lighting in `build_gift_boxes.py`, verify **Sơn Son Hồng Phúc pilot FIRST** via `blender-asset-qa` & Cycles renders (same model, same camera, closed `0%` + continuous frame sequence + open `100%` + close-ups), then expand to all 4 editions (`6/8/10/12`).
- **Stage C (`UNBOX-01`)**: Continuous reversible `0..1` state machine driven by `seasonalEngine.subscribeFrame` (ZERO separate rAF, ZERO 60fps React re-renders), click-lock on hover-open, Escape modal precedence, lazy-mounted single active 3D viewer (`0` initial GLB/WebGL leak from Chapter 04), and smooth continuous Hero + Chapter 04 unboxing without obscuring the gift box.
