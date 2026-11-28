# LX-V2-COMPOSITION-01 — Product Composition & Whole-Site Visual Polish Report (HANDOFF-06 v2.6.1)

- **Checkpoint ID**: `LX-V2-COMPOSITION-01` (HANDOFF-06 Stages A + B + D Visual Proof)
- **Technical Status**: **`COMPOSITION_01_TECH_PASS`** (*Technical verification PASS; final subjective aesthetic sign-off remains separate with owner review — technical PASS is NOT equated with artistic PASS.*)
- **Baseline SHA**: `65eeff8be5cb07b591d232322d22c71a868989e8` (HANDOFF-05) / Prompt SHA `af98fe550a1b89205faef62d699a6d890bb9f3a5`
- **Implementation Commits on `main`**:
  - Stage A (Product Composition, Seat Calibration, Strip Hardening & Unified Presentation): `3649e7f3d0ba5cb3abeaf2258ef3f8cf91fcb5e0`
  - Stage B (Whole-Site Composition across 7 Chapters, Mobile First-Viewport Hero & Concept 15 Letter Polish): `c3139a9d1d5eb2b12e86a63e905de86707498adc`
- **Canonical Concepts Referenced (Read-Only)**:
  - Hero: `docs/art-references/loc-xuan-v2/16-zodiac-hero-concept.png`
  - Order Letter: `docs/art-references/loc-xuan-v2/15-handwritten-order-concept.png`
- **Immutable Original Assets Preserved**: All 4 original upright concept artworks (`edition-*.webp`), all 4 Cycles GLBs (`gift-box-*.glb`), all 4×12 strips (`unbox-strip-*.webp`), all `production-sources/`, `D asset/raw.zip`, and user local files untouched.

---

## 1. Stage A — Product Composition, Grounded Contact & Strip Hardening

### Root Causes Diagnosed & Fixed
1. **Gift Box Floating & Under-Scaled on Bronze Drum**:
   - Measured true alpha bounds of `studio-closed-*.webp`, `opened-*.webp`, `unbox-strip-*.webp`, and `drum-plinth-v255.webp` (`593×475`).
   - Built deterministic camera-projection contact solver `animation/product/productSeatCalibration.ts` (`BLENDER_PRODUCT_FOV_DEG = 35.6378°`, matching Cycles `56mm / 36mm` to `< 1 px / 840 px`) and `BRONZE_PLINTH_SEAT_GEOMETRY` (`plinthTopPctOfStage = 55%`, `widthToStageRatio = 1.18`), locking the front-right base corner flush onto the bronze drum tympanum across `0%..100%` open, reverse close, all 4 editions (`son-son`, `ngoc-bich`, `hoang-kim`, `tram-huong`), live 3D GLB toggle, camera/viewport changes, and pointer/scroll parallax.
   - Increased commanding Hero gift stage (`giftToPlinthWidthRatio = 0.847` stage-to-plinth / `~68%` visual box span) with calibrated projected contact shadow and restrained hover tilt (`±2.4° X`, `±4.2° Y`, `transformOrigin: 50% 78%`).
2. **Matched Strip ↔ 3D GLB Scale & Lighting (Zero Pop / Zero Blank Flash)**:
   - Aligned `GiftBox3DCanvas.tsx` vertical FOV to exact `35.6378°`, calibrated warm lighting (`exposure: 0.68`, key `2.15`, rim `1.25`, non-metal `envMapIntensity: 0.09`, metal `1.18`), and kept `ContinuousUnboxStripView` visible underneath `GiftBox3DCanvas` until first 3D frame renders.
3. **Strip Risks Hardened (`ContinuousUnboxStripView.tsx` + `unboxStripCache.ts`)**:
   - Eliminated double-lid ghosting by switching to single-layer crisp discrete nearest-frame stepping across the **honest 12 source frames** (explicitly NOT claiming 12 source frames = 60 unique animation frames).
   - Eliminated closed+opened crossfade ghosting while strip loads or errors (clean opaque endpoint hold).
   - Enforced strict 1:1 `aspect-square` inner stage, URL-bound status (`idle | loading | ready | error`) preventing stale cross-edition frames, explicit `img.decode()` + `onerror` handling, and bounded LRU cache (`BoundedStripCache`, capacity `2`).
4. **Cross-Surface Product Identity Consistency (`src/services/productPresentation.ts`)**:
   - Unified all 6 surfaces (`hero-stage`, `collection-spotlight`, `collection-card`, `chapter-04-unboxing`, `closing-preview`, `letter-receipt`) to display the exact same lacquer hamper model (`studioClosed` / `opened` / `unboxStrip` / `glb`), while preserving original `edition-*.webp` concept artworks unchanged and accessible via an explicit labeled `"Ý tưởng gốc"` tab in Chapter 03.
5. **Unobstructed Goat & Đình Làng + Static Goat Bug Fix**:
   - Docked desktop `HeroInspectionTray` in Hero's lower-left crimson lacquer safe alcove (`0 px²` overlap with Goat, Đình Làng, Gift Box, H1, and CTAs across `1920/1440/1280/1024`; `0.0 px` H1/CTA shift).
   - Fixed `HeroCreatureStage.tsx` / `HeroScene.tsx` `ResizeObserver` `0×0 -> 320×320` stale anchor fallback that previously caused the static Goat to misposition on fallback.

---

## 2. Stage B — Whole-Site Composition (7 Chapters, 9 Components, Mobile & Letter)

- **Design System Continuity** (`asset/materials/materials.css`): Extended existing tokens without any new UI framework — added `.lx-section-seam`, `.lx-chapter-eyebrow`, `.lx-do-folio-card`, `.lx-btn-secondary`, unified `rounded-full` button hierarchy, and refined `.mat-lacquer-surface` / `.mat-do-paper` tactile depth.
- **All 9 Components / 7 Chapters Refined**:
  - `HeritageNavbar`: Vietnamese quality labels (`Cao / Cân bằng / Nhẹ / Tĩnh`), scrolled lacquer border contrast, topmost modal Escape protection.
  - `HeroScene` & `HeroLandscapeStatic` (**Ch.01 — Xuân Đến**): Feathered right river edge behind Goat; muted motion bar; **Mobile `< lg` first-viewport redesign** bringing concise calligraphic title, non-truncated 2-col CTAs (`Bộ Sưu Tập →` / `Đặt Quà Ngay`), feathered-mask sunlit valley with Rồng/Phụng/Đình Làng/Dê, AND **100% of the Gift Box on Bronze Drum Plinth** into the first mobile viewport (`390×844`: `giftTop 481..729`, `360×800`: `478..726`, `430×932`: `490..738`, `0px` horizontal overflow!).
  - `HeritageStorySection` (**Ch.02 — Hồn Việt**): Numbered craft indices (`01`–`06`), brass double-ring material medallions, imperial lotus-divider craft promise crest band.
  - `CollectionGallerySection` (**Ch.03 — Sắc Xuân**): Ornamental spotlight corner hairlines, explicit `"Đang chọn"` active badge, same-model hamper cards & `"Hộp đóng / Mở nắp / Ý tưởng gốc"` tabs.
  - `ScrollUnboxingSection` (**Ch.04 — Mở Lộc**): Engraved dashed bronze halo ring, balanced heading width, refined `.lx-do-folio-card` tasting panel.
  - `RegionalSpecialtiesSection` (**Ch.05 — Phong Vị**): Single-row desktop region filter pills (`singleRow: true`), fixed dynamic tab-filter `opacity: 0` visibility bug (`useScrollReveal.ts` `MutationObserver` + removed `data-reveal` from filtered cards; verified `minOpacity: 1` across `all/bac/trung/nam`), defensive empty-state fallback.
  - `TraditionsSection` (**Ch.06 — Tết Việt**): Engraved chapter watermarks, gold inner inset framing, lotus hairline footers.
  - `ClosingOrderSection` (**Ch.07 — Trao Lộc**): Warm Dó-paper & crimson wax-seal invitation ribbon (lightweight CSS/SVG, `0` eager letter chunk imports), unambiguous Primary Gold vs Secondary Outline CTA hierarchy, unified footer hairline.
  - `OrderLetterDialog` & `letter-dialog.css` (Concept 15 Polish): Subtle inline SVG sepia mountain-wash header silhouette, enriched Giấy Dó deckle shadow & fold seam, visible Đinh Mùi crimson goat wax seal peek on left envelope edge, realistic dual-layer fountain pen shadow, warm amber-ivory input focus wash, mobile `overscroll-behavior: contain` + `scroll-padding-bottom: 120px` + safe-area padding. Zero changes to input fields, caret tracking, local fonts, validation, or demo order semantics.

---

## 3. Visual & Quantitative Evidence

| Artifact | Size | Content |
|---|---|---|
| [sheet-before-after-hero-and-concept16.webp](./sheet-before-after-hero-and-concept16.webp) | `295.7 KB` (`< 800 KB`) | Concept 16 vs BEFORE vs AFTER Hero (closed, opened + docked tray, live 3D GLB, contact zoom) |
| [sheet-before-after-all-7-chapters.webp](./sheet-before-after-all-7-chapters.webp) | `151.7 KB` (`< 800 KB`) | BEFORE vs AFTER Chapters `02..07` at `1440×900` |
| [sheet-responsive-desktop-mobile-and-concept15.webp](./sheet-responsive-desktop-mobile-and-concept15.webp) | `162.6 KB` (`< 800 KB`) | Desktop `1920/1280/1024`, Full-Page BEFORE\|AFTER, Mobile `390` BEFORE vs AFTER & `360`, Concept 15 vs AFTER Letter (Desktop + Mobile + Receipt) |
| [clip-hero-unbox-contact-and-reverse.gif](./clip-hero-unbox-contact-and-reverse.gif) | `1,981.8 KB` (`16` frames) | Continuous Hero unboxing `0% → 100% → 0%` reverse with flush bronze drum seat & unobstructed Goat/Pavilion |
| [qa-composition-01.json](./qa-composition-01.json) | Clean prod JSON | Full clean production regression telemetry (`0` QA globals, `0` leaks, `0` errors) |
| [tools/test-product-composition.mjs](./tools/test-product-composition.mjs) | Unit suite | `STAGE_A_PRODUCT_COMPOSITION_UNIT_PASS` (`35.6378°` FOV, 4-edition seat math, LRU capacity 2, 6 unified surfaces) |

## 4. Honest Limitations & Scope Boundaries
- **Subjective Aesthetic Approval**: Technical visual alignment against Concepts 15 & 16 is verified; final owner artistic sign-off remains separate.
- **12 Source Strip Frames**: Continuous strip uses the existing 12 Cycles renders cleanly without double-lid ghosting — NOT claimed as 60 unique rendered frames.
- **Illustrative 3D Renders**: Product visuals remain clearly labeled as `"Mô hình minh họa thiết kế"`, not physical product photography.
- **Unverified Environments**: Safari/WebKit, Firefox, physical mobile touch screens, and real OS Unikey/Telex IME remain `NOT_VERIFIED`.
