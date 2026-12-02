# LX-V2-HERO-VISUAL-RECOVERY-01 — Stage B Report (`HERO-FRAME-01` + `PRODUCT-SILHOUETTE-02` + `GIFT-HOVER-FOCUS-01`)

- **ID / Prompt Version**: `LX-V2-HERO-VISUAL-RECOVERY-01` Stage B / `2.6.3`
- **Status**: `STAGE_B_TECH_PASS` *(Technical verification & visual composition improvement PASS; final subjective aesthetic acceptance remains with owner review — proceeding to Stage C `DAWN-LIGHT-02` + `LANDSCAPE-COHESION-02` + `CLOUD-02` + `LANTERN-02`)*
- **Base SHA**: `7a0b04b0ae49b5f3b1f78864f494f36dc13f3a5c` (Stage A `CONCEPT-CALIBRATION-01`)
- **Tools Actually Used**: Local Blender `5.3.0` (`CYCLES` CPU + OpenImageDenoise, AgX color management), TypeScript `tsc`, Vite `6.4.6`, Node `24.11.0`, Chrome Headless CDP, Python `Pillow`/`numpy`. Zero paid services, zero external AI APIs, zero `HANDOFF-07` work.

---

## 1. Deliverables Implemented

### 1.1 Low Wide Antique Đông Sơn Bronze Drum Plinth (`BRONZE-02`)
- **Generator**: [`scripts/blender/build_bronze_plinth_low.py`](../../../../scripts/blender/build_bronze_plinth_low.py) using supplied canonical sources `production-sources/bronze-drum/02-drum-face-crop.png` (tympanum concentric star/Lạc-bird face) and `04-drum-relief-crop.png` (auto-cropped white margin & seamless 40px cosine-wrapped sidewall frieze) with hammered antique bronze patina bevels.
- **Outputs**:
  - Real 3D GLB: [`asset/models/dong-son-bronze-plinth.glb`](../../../../asset/models/dong-son-bronze-plinth.glb) (`497.9 KB`)
  - Hero pedestal WebP: [`asset/seasonal/spring-2027/bronze-drum/drum-plinth-v263.webp`](../../../../asset/seasonal/spring-2027/bronze-drum/drum-plinth-v263.webp) (`960×440`, `63.3 KB`, natural aspect `2.18:1`, visible alpha `76.0% × 76.6%`)
- **Runtime wiring**: `asset/assetRegistry.ts`, `src/ui/scene/BronzeDrumArtifact.tsx` (`data-bronze-artifact="plinth-v263"`), unified `BRONZE_PLINTH_ANCHOR` at `(0.62, 0.785)` in `animation/environment/BronzeDrumMotion.ts`.

### 1.2 Upright `Sơn Son Hồng Phúc` Pilot ONLY (`PRODUCT-SILHOUETTE-02`)
- **Generator**: [`scripts/blender/build_son_son_upright_pilot.py`](../../../../scripts/blender/build_son_son_upright_pilot.py) reusing `build_gift_boxes.py` catalog specialty vessels & ribbon primitives under Blender `5.3.0` Cycles AgX (`qaPass=True`, `worldMinZ=0.0`, `clips=0`, `0` non-manifold edges, `8,956` verts / `16,954` tris).
- **Silhouette & Fidelity**: Tall upright red woven-bamboo body + central glossy crimson lacquer sash + parametric twist-free arched gold handle + crimson brocade bow with emerald knot + round jade mountain/nón-lá medallion + plush emerald tassel + twin golden apricot pins + hollow 4-rail burgundy-velvet 3×2 tray holding all **6 real `son-son` catalog specialties** (`tra-sen-tay-ho`, `hat-sen-tinh-tam`, `hat-dieu-binh-phuoc`, `mat-ong-bac-ha`, `mut-gung-kim-long`, `hong-treo-gio-da-lat`).
- **Matched Outputs** (same upright camera & lighting; `edition-son-son.webp` and `ngoc-bich`/`hoang-kim`/`tram-huong` preserved untouched):
  - [`asset/models/gift-box-son-son.glb`](../../../../asset/models/gift-box-son-son.glb) (`685.1 KB`)
  - [`asset/seasonal/spring-2027/product/studio-closed-son-son.webp`](../../../../asset/seasonal/spring-2027/product/studio-closed-son-son.webp) (`63.6 KB`, alpha `64.9% × 67.0%` upright)
  - [`asset/seasonal/spring-2027/product/opened-son-son.webp`](../../../../asset/seasonal/spring-2027/product/opened-son-son.webp) (`61.4 KB`)
  - [`asset/seasonal/spring-2027/product/unbox-strip-son-son.webp`](../../../../asset/seasonal/spring-2027/product/unbox-strip-son-son.webp) (`236.7 KB`, truthful 12-frame continuous open sequence)
- **Unified Seat Calibration**: `animation/product/productSeatCalibration.ts` (`widthToStageRatio: 1.34`, `plinthTopPctOfStage: 56.4`, `targetBoxFrontContactNormY: 0.84`, `GIFT_HOVER_FOCUS_SCALES: { rest: 0.90, focused: 1.03, transitionMs: 260 }`), synchronized in `src/ui/scene/GiftBox3DCanvas.tsx` (fixed `charmOnLid` parent lookup for upright `son-son`).

### 1.3 Full-Bleed Concept 16 Hero Frame (`HERO-FRAME-01`)
- Removed `900px` desktop height cap & `max-w-[1380px]` inner boxing in `src/ui/scene/HeroScene.tsx` (`lg:h-[100svh] lg:min-h-[720px]`), widened `src/ui/layout/HeritageNavbar.tsx`, strengthened calligraphic gold brush `<h1>` in `asset/materials/materials.css` & `HeroScene.tsx`, docked motion/quality bar at subordinate lower-left corner, compacted `HeroInspectionTray` to 3 columns on desktop (`0 px²` overlap with CTAs).
- Removed old pixel width caps (`575/455/248px`) across `DragonWebGLOverlay.ts`, `PhoenixWebGLOverlay.ts`, `GoatWebGLOverlay.ts` (`HERO_WORLD_ANCHORS.goatGround.x = 11.65`), `EntranceChoreography.ts`, and static fallbacks in `HeroScene.tsx` — all now consume `CONCEPT16_ART_DIRECTION_CONTRACT` slots (`computeDragonConceptSlot`, `computePhoenixConceptSlot`, `computeGoatConceptSlot`).

### 1.4 Mandatory Hero Interaction Addendum (`GIFT-HOVER-FOCUS-01`)
- **State Machine & Hook**: Updated `animation/product/GiftUnboxingStateMachine.ts` (`openPolicy: 'click-only' | 'hover-dwell'`, `isPreviewFocused`, `holdEnlarged`, `hasInteriorFocus` cleared on `forceClose()`) and `src/hooks/useUnboxingExperience.ts` (enforces `'click-only'` for Hero without adding a second controller or rAF loop). Chapter 04 (`ScrollUnboxingSection.tsx`) remains 100% untouched.
- **Contact-Pivoted Focus Scaling**: `src/ui/scene/InteractiveGiftShowcase.tsx` scales around calibrated contact pivot `50% 84%` (`scale3d(0.90)` rest ↔ `scale3d(1.03)` focused, `260ms ease-out`), keeps contact shadow coupled to width, ignores `pointerEnter` on touch, requires `:focus-visible` for keyboard preview, keeps strip & GLB lazy on hover, holds enlarged through full close until lid settles closed (`0`), and respects `prefers-reduced-motion` (skips decorative scale, instant explicit open/close).

---

## 2. Verification & Measured Metrics

### 2.1 Automated Checks
- `npx tsc --noEmit`: **PASS** (exit 0)
- Clean production `npm run build` (no `VITE_LX_QA`): **PASS** (exit 0)
- All **`11/11` unit test suites PASS**, including updated:
  - `test-unboxing-state-machine.mjs` (`UNBOX_01_AND_GIFT_HOVER_FOCUS_01_UNIT_PASS`)
  - `test-product-composition.mjs` (`STAGE_A_PRODUCT_COMPOSITION_UNIT_PASS`)
  - `test-concept-calibration.mjs` (`CONCEPT_CALIBRATION_01_UNIT_PASS`)
  - `test-entrance-choreography.mjs`, `test-render-budget.mjs`, `test-dragon-mesh-rig.mjs`, `test-phoenix-mesh-rig.mjs`, `test-goat-rig.mjs`, `test-order-service.mjs`, `test-wind-field.mjs`, `test-stage-c-interaction.mjs`

### 2.2 Chrome CDP Live Browser Measurements (`qa-stage-b.json` + Direct Dialog Verification)
| Metric / Check | Measured Result | Acceptance Target | Status |
|---|---|---|---|
| Hero full-bleed height @ `1920×1080` | `1080 px` (no `900px` cap) | `1080 px` full viewport | PASS |
| Hover-to-rest visible gift width ratio | `1.1445×` (`0.90 → 1.03`) | `1.10–1.17×` | PASS |
| Contact pivot drift (hover vs rest) | `1.96 CSS px` | `<= 2 CSS px` | PASS |
| Bronze drum dimension/position delta | `0.26 CSS px` | `<= 2 CSS px` (drum stationary) | PASS |
| H1 & CTA layout shift (hover / open) | `0.0 px` / `0.0 px` | `0 px` | PASS |
| `HeroInspectionTray` vs CTA overlap (`1440×810`) | `0.0 px²` | `0 px²` | PASS |
| Lid progress after `2.35s` continuous hover | `0` (`targetOpen = 0`) | Strictly `0` (no hover-to-open) | PASS |
| GLB loaded during hover | `0` | `0` (lazy on hover) | PASS |
| `holdEnlarged` mid-close → after close settled | `"true"` → `"false"` | Hold enlarged until lid = 0 | PASS |
| Keyboard `:focus-visible` preview + Enter open | `focusEnlargedOnly: true`, `enterOpened: true` | Focus previews only; Enter opens | PASS |
| Rapid click toggle (`click → click → click`) | `Opening → Closing → Opening` | Clean reversible state | PASS |
| Reduced motion (`prefers-reduced-motion: reduce`) | `restScale: 1`, `instantOpenProgress: 1` (`Opened`) | Skip decorative enlarge, clear open | PASS |
| Mobile `390×844` first tap opens directly | `state: "Opening"`, `isLockedOpen: true`, `overflowX: 0` | First tap opens, 0 overflow | PASS |
| Chapter 04 slider regression | `beforeVal: 42 → afterVal: 100` | Unchanged manual/scroll control | PASS |
| Hero CTA → `OrderLetterDialog` (`dist/`) | `ok: true` (`300ms`, `"Thư gửi Lộc Xuân"`) | Single letter dialog intact | PASS |
| Console / Page errors | `[]` / `[]` | `0` | PASS |

---

## 3. Compact Visual Evidence Boards (`< 800 KB` WebP + Motion GIF)

1. [`sheet-pilot-son-son-and-plinth.webp`](sheet-pilot-son-son-and-plinth.webp) (`163.2 KB`): Upright `Sơn Son` closed/open/12-frame strip + low wide Đông Sơn bronze drum close-up QA.
2. [`sheet-stage-b-hero-vs-concept16.webp`](sheet-stage-b-hero-vs-concept16.webp) (`257.7 KB`): `1920×1080` & `1440×810` actual Hero vs canonical `16-zodiac-hero-concept.png`, plus `1280×800`, `1024×768`, and `390×844` mobile layout checks.
3. [`sheet-gift-hover-focus-states.webp`](sheet-gift-hover-focus-states.webp) (`214.5 KB`): 6-state `GIFT-HOVER-FOCUS-01` proof (Rest → Hover `2.35s` closed → Leave Rest → Opening 50% → Opened + Leave locked enlarged → Close settled).
4. [`clip-gift-hover-focus-and-open.gif`](clip-gift-hover-focus-and-open.gif) (`1,695.1 KB`): Real recorded hover `>2s` (`lid = 0`) → click continuous open → pointer leave stays open → close settles before smooth shrink.
5. [`qa-stage-b.json`](qa-stage-b.json): Raw Chrome CDP measurements.

---

## 4. Honest Remaining Visual Gaps (Scoped Directly to Stage C & D)
Visual comparison of `sheet-stage-b-hero-vs-concept16.webp` against `16-zodiac-hero-concept.png` confirms Stage B fixed the Hero framing, upright `Sơn Son` silhouette, low wide Bronze Drum, and hover-focus interaction, while these specific visual gaps remain for **Stage C** and **Stage D**:
1. **Stage C**: Sunrise disc is still partially pale/occluded behind `farMountainsDawn`; dark flat teal-green region persists at far right behind Goat/pavilion; river needs warmer golden sunrise reflections & softer banks; lower foreground needs lush wide ornamental auspicious cloud swirls; hanging palace lanterns are still dim pale beige and hidden below `xl` (`1280px`); foreground peach/apricot framing needs richer warm rim light.
2. **Stage D**: Cold fresh desktop load still triggers `late-readiness-cutoff` (`2.4s`) skipping the visible `0–8s` Long Phụng entrance; Phoenix start wingspan multiplier (`0.68`) & Dragon start corridor need recalibration plus natural fresh-load `0–10s` video without `seek`.
3. **Other 3 editions** (`ngoc-bich`, `hoang-kim`, `tram-huong`) remain unchanged until owner approves the `Sơn Son` upright pilot per spec.
