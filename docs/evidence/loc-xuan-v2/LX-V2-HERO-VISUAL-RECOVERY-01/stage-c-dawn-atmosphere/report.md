# LX-V2-HERO-VISUAL-RECOVERY-01 — Stage C Report (`DAWN-LIGHT-02` + `LANDSCAPE-COHESION-02` + `CLOUD-02` + `LANTERN-02`)

- **ID / Prompt Version**: `LX-V2-HERO-VISUAL-RECOVERY-01` Stage C / `2.6.3`
- **Status**: `STAGE_C_TECH_PASS` *(Technical verification, Same-Frame Lighting ON/OFF proof, and resting-scene visual recovery PASS; subjective owner aesthetic acceptance remains separate — proceeding to Stage D `ENTRANCE-02` + `GAZE-02`)*
- **Base SHA**: `6977713f361b33e3b0a6c36c250d93d8bbc00580` (Stage B)
- **Tools Actually Used**: TypeScript `tsc`, Vite `6.4.6`, Node `24.11.0`, Chrome Headless CDP, Python `Pillow`. Zero new principal artwork generated, zero paid services, zero full-concept background usage, zero `HANDOFF-07` scope.

---

## 1. Deliverables Implemented

### 1.1 Single Coaxial Visible Dawn Sun & Shared Lighting (`DAWN-LIGHT-02`)
- Calibrated `HERO_WORLD_ANCHORS.sunHorizon` (`animation/environment/HeroSceneAnchors.ts`) to `{ x: 11.4, y: 8.15, z: -56.0 }`, projecting cleanly to `(0.6319, 0.3141)` at `1920×1080` (matching Concept 16 `(0.638, 0.310)` right above the mountain saddle).
- Added dynamic camera-ray plane intersection `projectSunRayOntoPlaneZ` in `src/ui/scene/HeroLandscapePass.ts` so **all 5 dawn elements share ONE coaxial sun source** under parallax, aspect changes, and presets:
  1. `DAWN_SKY_FRAG` (`uSunUv`, rich imperial crimson-plum upper-left sky → golden-peach horizon, `uLightGain`)
  2. `farMountainsDawn` plate aligned 1:1 with its baked sunrise saddle
  3. Crisp soft-edge `sunDiscMesh` (`SUN_DISC_FRAG`, golden-white core + warm peach corona, zero full-screen washout)
  4. Volumetric `sunShaftsMesh` (`valleyAtmosphereShader.ts`, `uSunUv`) + DOM `skyRaysRef` (`HeroScene.tsx`, coaxial to `resolvedAnchors.points.sunHorizon`)
  5. River specular ribbon (`riverWaterShader.ts`, `uSunAzimuth` + `uLightGain`) & unified dawn rim warmth across landscape reliefs, Dragon, Phoenix, Goat, and Gift/Bronze Drum (`giftDawnHaloRef`).
- Mirrored visible sunrise disc & palette parity into `HeroLandscapeStatic.tsx` (`data-static-sun-disc="true"`), keeping daylight clearly lit in `static` and `effects-off` modes (`static1920` solar peak luma `251`, `p99 = 247`).

### 1.2 Landscape Cohesion & River Reflections (`LANDSCAPE-COHESION-02`)
- Eliminated the flat dark teal-green void behind the Goat / right of the Đình Làng pavilion by adding right-edge forested ridge continuity (`midLimestoneHills`), expanded feathered `villageTerracesBank`, right-side `peachTree`, layered `apricotTree` & `riverReeds`, and soft `boatGroup` water contact shadow (`HeroLandscapePass.ts` & `HeroLandscapeStatic.tsx`).
- Upgraded `riverWaterShader.ts` to Concept 16's luminous jade-turquoise palette with elongated golden-amber sunrise reflection, soft feathered shoreline masks (`edgeL`, `edgeR`, `edgeNear` eliminating straight bank cuts), and warm Đình Làng & sampan lantern reflections.

### 1.3 Ornamental Auspicious Clouds vs Distant Valley Mist (`CLOUD-02`)
- Separated delicate horizontal valley mist (`farFogMesh` lowered cleanly below the solar disc + `mistValleyLow`/`mistValleyDrift`) from sculpted golden-cream ornamental auspicious clouds (`supplement-256` RGBA `cloudAuspiciousLarge` `389×164` & `cloudAuspiciousWide` `344×127`).
- Added soft glowing clouds hugging Dragon's belly in 3D (`HeroLandscapePass.ts`) and a full-width multi-layered lower ornamental cloud ribbon (`data-foreground-cloud-ribbon="true"` in `HeroScene.tsx`, `z-[13]`) composed of crisp native-scale plates (`<= 1.0×` natural width, zero stretching) tying left foreground blossoms, Bronze Drum pedestal, and right Goat rock together without blocking H1, CTAs, Gift Box, or Goat hooves.

### 1.4 Incandescent Glowing Palace Lanterns (`LANTERN-02`) & Foreground Blossoms
- Upgraded `src/ui/scene/PalaceLanternRig.tsx` so all glow geometry anchors to the actual silk globe center (`50% X, 66% Y`) and scales proportionally with the lantern (`w-[265%] aspect-square`, zero fixed `220px`/`top-[68px]` offset), tracking real pendulum swing + parallax.
- Added alpha-masked (`mask-image` to `palace-lantern-body.webp`) vivid red-orange silk tint + incandescent yellow-white inner candle core (`data-lantern-core`) directly inside the lantern silhouette (eliminating the dim beige wash while keeping bronze ribs crisp), darkened & sharpened the left `"Xuân Đinh Mùi 2027"` plaque, and enabled both lanterns + light spills from **`lg:block` (`1024px+`)** with `0px` horizontal overflow (`overflowX <= 0`).
- Enriched foreground peach/apricot corner framing (including mid-left apricot accent rooted outside left edge matching Concept 16) while keeping `"BỘ SƯU TẬP QUÀ TẾT"` & H1 100% unobstructed across `1024 / 1440 / 1920`.

---

## 2. Verification & Same-Frame Lighting ON vs OFF Proof

### 2.1 Automated Checks
- `npx tsc --noEmit`: **PASS**
- Clean production `npm run build` (no `VITE_LX_QA`): **PASS**
- All **`11/11` unit suites**: **PASS**
- Chrome CDP Console / Page Errors: **`0` / `0`**

### 2.2 Same-Frame Lighting ON vs OFF Measurements (`1440×810`, paused `t = 12.0s`, zero unrelated motion)
- **SHA-256 (Lighting ON)**: `43c5118d9ac1040bb48a1f97d2be3ceb4ccdcc8ffd551d65371a0c2ba21d3908`
- **SHA-256 (Lighting OFF)**: `a4214836f3eacbf589f6cc83bc603d7f306219f41df852071926f2dca5683086`
- **Hashes Distinct**: `true`

| Region (Normalized Viewport) | MAE | Max Channel Diff | Pixels > 5 Diff | Mean Luma ON → OFF (`Δ`) |
|---|---:|---:|---:|---:|
| `leftLanternAndBlossom` (`0..0.16, 0.05..0.42`) | `18.576` | `140` | `81.79%` | `84.80 → 66.84` (`+17.96`) |
| `rightLanternAndBlossom` (`0.86..1.0, 0.05..0.36`) | `17.918` | `131` | `86.72%` | `123.52 → 105.89` (`+17.63`) |
| `sunDiscAndRays` (`0.48..0.78, 0.18..0.44`) | `19.529` | `169` | `54.15%` | `165.69 → 146.17` (`+19.52`) |
| `pavilionAndRightBank` (`0.76..1.0, 0.34..0.72`) | `4.408` | `93` | `33.79%` | `129.70 → 125.30` (`+4.40`) |
| `riverAndReflections` (`0.35..0.85, 0.48..0.76`) | `3.531` | `99` | `27.73%` | `95.00 → 91.74` (`+3.26`) |
| `giftAndDrumHalo` (`0.47..0.77, 0.36..0.84`) | `2.969` | `99` | `25.13%` | `97.60 → 94.91` (`+2.69`) |
| `fullFrame` (`0..1, 0..1`) | `6.829` | `169` | `31.80%` | `97.67 → 90.93` (`+6.74`) |

- **Sun Disc Brightness Verification**: `1920×1080 High` peak luma `255`, `p99 = 255` (`26.62%` pixels `> 225` in sun saddle patch); `1920×1080 Static` peak luma `251`, `p99 = 247` (`12.80%` `> 225`).
- **`1024×768` Lantern Verification**: Left (`left: 11.1, w: 66, display: block, opacity: 1`) & Right (`left: 934.9, w: 64, display: block, opacity: 1`), `overflowX <= 0`.

---

## 3. Compact Visual Evidence Boards (`< 800 KB` WebP)

1. [`sheet-stage-c-resting-vs-concept16.webp`](sheet-stage-c-resting-vs-concept16.webp) (`~354 KB`): Concept 16 vs Stage C `1920×1080` High, Balanced, Static, `1024×768`, and `390×844` Mobile.
2. [`sheet-stage-c-lighting-on-off-and-closeups.webp`](sheet-stage-c-lighting-on-off-and-closeups.webp) (`~344 KB`): Same-frame Lighting ON vs OFF, 4.5× regional diff heatmap, canonical anchor debug overlay, lantern closeups (Left ON | Left OFF | Right ON), sunrise disc closeup, right-bank/Goat continuity closeup, and full-width lower ornamental clouds closeup.
3. [`qa-stage-c.json`](qa-stage-c.json): Raw Chrome CDP & pixel diff measurements.

---

## 4. Honest Remaining Notes & Source Lineage
- Lower ornamental clouds reuse supplied clean RGBA `supplement-256/atmosphere/01-cloud-large` (`389×164`) & `02-cloud-wide` (`344×127`) layered at native crisp resolution (`<= 1.0×`). If the owner later desires a single custom panoramic bottom cloud swirl painting with unique non-repeating tendrils across `1920px`, a standalone `1920×320` RGBA foreground ornamental cloud matte would be needed.
- Next immediate stage: **Stage D (`ENTRANCE-02` + `GAZE-02`)** — fix fresh-load `late-readiness-cutoff`, recalibrate Dragon ground-launch & Phoenix roof-hover scale/paths + Goat gaze + optional replay control + natural fresh-load `0–10s` clip (no `seek`).
