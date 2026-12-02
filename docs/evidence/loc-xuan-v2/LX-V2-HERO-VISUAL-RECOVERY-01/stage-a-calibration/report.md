# LX-V2-HERO-VISUAL-RECOVERY-01 — Stage A (`CONCEPT-CALIBRATION-01`) Report

- **Command / Version**: `RUN LX-V2-HERO-VISUAL-RECOVERY-01 VERSION 2.6.3`
- **Stage**: `A — CONCEPT-CALIBRATION-01` (Layout Truth, Pixel Verification & Single Coordinate Contract)
- **Status**: `STAGE_A_CALIBRATION_PASS` *(Technical calibration & audit PASS; visual recovery execution begins in Stage B; subjective aesthetic approval remains with the owner)*
- **Base SHA**: `01e0484cd6d808973d6c6641781639daa23d2c16`

---

## 1. Canonical Reference vs. Owner Re-Supplied Local File

Both files were decoded and compared pixel-by-pixel using Python Pillow (`calibration-audit.json`):

| File | Dimensions & Mode | Byte Size | SHA-256 |
|---|---|---|---|
| Canonical `docs/art-references/loc-xuan-v2/16-zodiac-hero-concept.png` | `1672 × 941` RGB | `2,976,601 B` | `4cb911e96c3f3a60488563bd2b9ccce6734a7769a00fff079c9074eff84f83be` |
| Local owner file `docs/art-references/loc-xuan-v2/Lộc Xuân Đinh Mùi 2027.png` | `1672 × 941` RGB | `2,976,601 B` | `4cb911e96c3f3a60488563bd2b9ccce6734a7769a00fff079c9074eff84f83be` |

- **Decoded RGB comparison**: `1,573,352` pixels compared, `rgbMae = 0.0`, `rgbMaxDiff = 0`, `100.0%` exact identical (`PIXEL_IDENTICAL_RGB`).
- Canonical `16-zodiac-hero-concept.png` and its manifest were preserved completely untouched. Neither image is used as a runtime background.

---

## 2. Measured Baseline Gaps vs. Concept 16 (`1920×1080`, `1440×810`, `1440×900`, `1280×800`, `1024×768`, `390×844`)

Visual board (compact WebP, `352.7 KB` < `800 KB`):
- [sheet-stage-a-calibration-overlay.webp](sheet-stage-a-calibration-overlay.webp)
- Raw measurements & sprite alpha bounds: [calibration-audit.json](calibration-audit.json)

### Key Quantified Deviations & Root Causes
1. **Desktop Hero Height Capped at `900px` on `1920×1080` (`CRITICAL`)**:
   - `HeroScene.tsx` sets `lg:h-[min(100svh,900px)]` and wraps content in `max-w-[1380px]`.
   - At `1920×1080`, `#top` measures `1905 × 900` (`y1 = 0.8333`), exposing Chapter 02 in the lower `180px` and boxing all Hero subjects upward and inward.
2. **Under-Scaled Title, Dragon, Phoenix & Goat**:
   - **H1 Title**: Concept 16 target `x .105–.380 (w=.275), y .235–.470`. Current `1440×810`: `x .099–.320 (w=.221), y .141–.360`; `1920×1080`: `x .199–.369 (w=.170), y .111–.280`.
   - **Dragon / Phoenix / Goat caps**: Hardcoded across 3 files (`DragonWebGLOverlay`, `PhoenixWebGLOverlay`, `EntranceChoreography`, `HeroScene`, `GoatWebGLOverlay`) at `max 575px`, `max 455px`, and `max 248px` (`12.9%` width at `1920px`).
3. **Product Silhouette & Bronze Drum Proportion Mismatch**:
   - **Gift Box**: Concept 16 expects upright portrait `Sơn Son` (`x .53–.72, y .41–.73`, matching `edition-son-son.webp` `740×660` with `98.1% × 97.9%` visible alpha). Current `studio-closed-son-son.webp` (`840×840`) has a horizontal low box with visible alpha only `86.4% × 51.2%`.
   - **Bronze Drum**: Concept 16 expects a low wide pedestal (`x .475–.765, y .69–.88, h=.19`, top `~y .72`). Current `drum-plinth-v255.webp` (`593×475`) spans `y .571–.986 (h=.415)` on `1440×810` (>2× taller than concept).
   - **Anchor Offset Drift**: `HeroSceneAnchors.ts` previously subtracted `0.05` from X and added `0.04` to Y on top of `BRONZE_PLINTH_ANCHOR`. Reconciled in Stage A to a single unified center `(0.62, 0.785)` with zero downstream override drift.
4. **Occluded & Misaligned Dawn Sunrise Disc**:
   - Concept 16 bright sunrise core sits at `(.659, .322)` (spec target `(.638, .31)` cleanly above mountain saddle).
   - Current `HeroLandscapePass` sets `uSunUv = (0.625, 0.565)` on `skyMesh` (`z = -66`), which projects to `~x=0.725` BEHIND opaque `farMountainsDawn` (`top = 11.05 > sun worldY = 9.44`), while `HERO_WORLD_ANCHORS.sunHorizon` projects to `(.541, .357)` — disconnected from the sky shader.
5. **Fresh-Load Entrance Skipped (`late-readiness-cutoff`)**:
   - At `1920×1080` and `1024×768` fresh load, `EntranceChoreography` logged `{ state: "AMBIENT", playCount: 0, skipReason: "late-readiness-cutoff" }` because cold texture upload exceeded `LATE_READY_CUTOFF_SEC = 2.4s`. Scheduled for Stage D recovery.
6. **Lantern Incandescence & Breakpoint Visibility**:
   - `palace-lantern-body.webp` (`244×444`) reads pale beige under a detached `220px` back halo, and lanterns + spills are hidden below `xl` (`1024px` has `lanternLeft: null, lanternRight: null`). Scheduled for Stage C recovery.

---

## 3. Single Normalized Art Direction Coordinate Contract Implemented

Updated `animation/environment/BronzeDrumMotion.ts`, `animation/environment/HeroSceneAnchors.ts`, and `animation/index.ts`:
- Added `CONCEPT16_ART_DIRECTION_CONTRACT` storing reference targets (including `giftHoverFocus` for mandatory `GIFT-HOVER-FOCUS-01`: rest `0.90`, hover/open `1.03`, `260ms`, `<= 2px` contact drift) and measured `spriteAlphaBounds`.
- Added shared pure helpers: `mapConceptNormToStage`, `mapConceptBoxToStage`, `computeVisibleAlphaRect`, `rectsOverlapAreaPx`, `computeDragonConceptSlot`, `computePhoenixConceptSlot`, and `computeGoatConceptSlot`.
- Unified `BRONZE_PLINTH_ANCHOR.stageNormalizedCenter` (`{ x: 0.62, y: 0.785 }`) and `HERO_NORMALIZED_DEFAULTS.bronzePlinth` directly (zero hardcoded `-0.05/+0.04` drift).

---

## 4. Verification Results

- `npx tsc --noEmit` — PASS
- `npm run build` (clean production build, no `VITE_LX_QA`) — PASS
- All `10` existing unit suites + new Stage A `test-concept-calibration.mjs` (`11/11` suites) — PASS

---

## 5. Next Stage

Proceed directly to **Stage B — `HERO-FRAME-01` + `PRODUCT-SILHOUETTE-02` + Mandatory `GIFT-HOVER-FOCUS-01`**.
