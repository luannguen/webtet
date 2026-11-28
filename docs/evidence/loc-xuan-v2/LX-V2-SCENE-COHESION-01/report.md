# LX-V2-SCENE-COHESION-01 + LIGHTING-01 — Verification Report (HANDOFF-04 Stage B)

- **Status**: `SCENE_COHESION_01_PASS` (with honest provenance & 2.5D architectural relief boundary noted)
- **Canonical Reference**: `docs/art-references/loc-xuan-v2/16-zodiac-hero-concept.png`
- **Worktree / Branch**: `handoff-04-259` (direct-main push after Stage A `93d6fdc7f42ec25d57193639469aac472b5f1327`)

## 1. Visual Cohesion & Lighting Upgrades Implemented (Using 100% Supplied Native Artwork)

1. **Bold Gold Calligraphic H1 & Safe Content Hierarchy (`asset/materials/materials.css`, `src/ui/scene/HeroScene.tsx`)**:
   - Upgraded `.lx-hero-calligraphy` with bolder metallic gold-leaf stroke (`-webkit-text-stroke: 1.5px rgba(255, 224, 134, 0.56); paint-order: stroke fill`), rich gold gradient, and deep crimson-bronze emboss shadow; increased desktop H1 size to `clamp(4.15rem, 7.2vw, 6.65rem)` (`leading-[0.82]`) while keeping semantic `<h1>` and full Vietnamese diacritics crisp against the feathered left crimson-lacquer corridor.
   - Adjusted top-left peach branch offset (`lg:-left-11 lg:-top-5 lg:w-[218px]`) and left column padding (`lg:pl-8 xl:pl-16`) so corner blossoms frame cleanly without colliding with `"BỘ SƯU TẬP QUÀ TẾT"` or `"Lộc Xuân"`.
2. **Low Wide Antique Đông Sơn Bronze Drum Plinth & Gift Seat (`BronzeDrumArtifact.tsx`, `InteractiveGiftShowcase.tsx`, `HeroSceneAnchors.ts`)**:
   - Reduced exposed tall dark drum urn into Concept 16's low wide golden-bronze plinth by trimming the lower skirt into a soft auspicious-cloud fade mask (`66%..94%`) with zero squashing of the Đông Sơn relief ornament, brightening antique bronze patina, and adding a warm top-rim dawn gold highlight.
   - Widened pedestal (`w-[148%]`, bottom spacer `pt-[56%]`) and balanced Gift Box (`lg:max-w-[274px]`) seated flush atop the tympanum with `0.00px` H1/CTA shift on open/close (`<= 2px` PASS).
3. **Continuous Valley Grounding & Unified Dawn Lighting (`HeroLandscapePass.ts`, `HeroLandscapeStatic.tsx`, `Dragon/Phoenix/GoatWebGLOverlay.ts`)**:
   - Deepened upper dawn sky to Concept 16 imperial crimson-plum, tightened sunrise into a compact golden disc (`uSunUv = (0.625, 0.565)`) eliminating the washed-out white hotspot, and added continuous right-bank verdant terrace extension + soft ground contact shadows beneath Đình Làng pavilion and Stone Arch Bridge abutments.
   - Added feathered `uEdgeFade` grounding and `uGroundAO` on near/mid rocks, reeds, and banks (removing hard rectangular crops & floating rock cutouts) plus localized warm window/lantern glow (`uWarmWindow`) under Đình Làng eaves and aligned directional dawn sunlight rim (`uSunRim` / `uSunRimIntensity`, toggleable via `lighting.enabled`, zero double tone-mapping) across landscape, Dragon, Phoenix, and Goat.
   - Matched `HeroLandscapeStatic.tsx` continuous water, right-bank terrace, peach tree, reeds, and warm palette so Static fallback & WebGL High align 1:1.
4. **Dragon, Phoenix & Goat Composition + Revalidated Entrance (`EntranceChoreography.ts`, `HeroSceneAnchors.ts`, `HeroCreatureStage.tsx`)**:
   - Aligned Dragon (`left: 33.5%, top: 6.8%, w: min(35.5vw, 575px)`) and Phoenix (`right: 1.5%, top: 7.5%, w: min(30.5vw, 455px)`) identically across WebGL overlays, `EntranceChoreography`, and Static fallback; scaled grounded left-facing Đinh Mùi Goat (`stageWidthFrac: 0.162`, `230.8×246px` at `1440×900`) with deeper dual-hoof contact shadow and `0.00px` hoof drift across camera poses and entrance keyframes.
   - Reset `sustainedSlowIntroFrames = 0` inside `seekForQA` so QA entrance inspection remains deterministic on SwiftShader.
5. **Cohesive Mobile Portrait Valley (`HeroScene.tsx`)**:
   - Replaced the disconnected rounded bordered box on `< 1024px` with a full-bleed seamless vertical valley stage (`-mx-5 sm:-mx-8 h-[285px]`) blending smoothly from the upper crimson commercial zone through the river/creatures/goat directly into the low Bronze Drum + Gift Box (`0px` horizontal overflow on `390×844` and `430×932`).

## 2. Measured Verification Results (`qa-stage-b-summary.json`)

| Check | Result | Measured Details |
|---|---|---|
| TypeScript & QA Build | **PASS** | `tsc --noEmit` + `vite build` (`0` errors) |
| Unit Tests | **PASS** | `ENTRANCE_CHOREOGRAPHY_UNIT_PASS`, `RENDER_BUDGET_UNIT_PASS` |
| Console / Runtime Errors | **PASS** | `0` errors across all desktop/mobile/camera/entrance/static states |
| Open/Close Gift Shift (`1440×900`) | **PASS** | `h1DeltaY = 0.00px`, `ctaDeltaY = 0.00px` (budget `<= 2px`) |
| Desktop Matrix (`1920/1440/1280/1024`) | **PASS** | `0px` horizontal overflow, `ctaVisibleAboveFold = true` on all 4 viewports |
| Mobile Matrix (`390×844`, `430×932`) | **PASS** | `0px` horizontal overflow, cohesive full-bleed valley + mobile goat + Order CTA |
| 3 Camera Poses (`left/center/right`) | **PASS** | Strict monotonic perspective parallax: Pavilion `1264.4 -> 1170.4 -> 1076.2`, Bridge `1121.7 -> 1025.3 -> 928.5`, Goat ground `1319.2 -> 1201.8 -> 1083.6` |
| Revalidated Entrance (`0.6 -> 8.0s`) | **PASS** | Dragon `0.286 -> 1.00`, Phoenix `0.328 -> 1.00`, Goat gaze `-6° -> -0.42° -> +22° -> +1.72°`, **0.00px hoof displacement** |
| WebGL High Cost Delta | **MEASURED** | `27` draws / `6554` tris / `21` textures (`+3` tiny draws for right-bank continuity + 2 contact shadows; no bloom/shadow-map pass added) |

## 3. Visual Evidence Artifacts

- `docs/evidence/loc-xuan-v2/LX-V2-SCENE-COHESION-01/sheet-concept16-vs-app.png` — Side-by-side Concept 16 vs `1440×900` WebGL High, Static Fallback, and Lighting OFF
- `docs/evidence/loc-xuan-v2/LX-V2-SCENE-COHESION-01/sheet-viewports-desktop.png` — Desktop responsive matrix (`1920×1080`, `1440×900`, `1280×800`, `1024×768`)
- `docs/evidence/loc-xuan-v2/LX-V2-SCENE-COHESION-01/sheet-cameras-and-entrance.png` — 3 camera poses + revalidated `0.6s / 2.0s / 4.5s` entrance keyframes
- `docs/evidence/loc-xuan-v2/LX-V2-SCENE-COHESION-01/sheet-mobile-portrait.png` — Cohesive Mobile portrait valley (`390×844` & `430×932`)
- `docs/evidence/loc-xuan-v2/LX-V2-SCENE-COHESION-01/qa-stage-b-summary.json` — Raw telemetry & anchor coordinates

## 4. Honest Art-Source & Modeling Boundary

- All landscape elements remain selective 3D displaced relief meshes textured from the supplied `01-environment-source.png` and `supplement-256` RGBA plates (not full 360° solid architectural 3D models). If full multi-angle 3D buildings/trees/riverbanks are desired in a future milestone, dedicated standalone 3D-ready right-bank hillside/pavilion side-elevation artwork or sculpted low-poly architectural assets would be needed.
- Product Gift Box geometry and unboxing interaction were intentionally preserved without redesign (reserved for future `HANDOFF-05`).
