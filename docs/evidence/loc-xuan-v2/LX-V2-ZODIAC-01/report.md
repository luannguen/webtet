# LX-V2-ZODIAC-01 (HANDOFF-03 Stage D) — Left-Facing Đinh Mùi 2027 Goat Mascot & Gaze Rig Report

- **Checkpoint ID / Prompt Version**: `LX-V2-ZODIAC-01` / `HANDOFF-03 v2.5.6` (Active Post-Letter Handoff Stage D)
- **Status**: **`ZODIAC_01_PASS`** (Single shared WebGL Pass 3, zero extra context, `0.00px` hoof lock, canonical `facing=screen-left`, static & mobile fallbacks verified, zero console/page/network errors)
- **Base Commit (`origin/main`)**: `492b779fceb3d71a3e8b54dbdf1a8ffc9de749c4` (`ATMOSPHERE-01` Stage C)
- **Canonical Artwork Source**: `docs/art-references/loc-xuan-v2/production-sources/supplement-256/goat/01-standing-alpha-candidate.png` (horizontally mirrored once at asset preparation — zero duplicate CSS flip, zero upscaling)
- **Canonical Concept Reference**: `docs/art-references/loc-xuan-v2/16-zodiac-hero-concept.png`

---

## 1. Asset & Left-Facing Orientation Proof

| Property | Measured Value |
|---|---|
| Derived Runtime Asset | `asset/seasonal/spring-2027/zodiac/goat-dinh-mui-left.webp` |
| Dimensions / File Size | `441 × 470` px · `80,380 B` (`80.38 kB`), `0%` upscaling |
| SHA-256 | `c18f84342007e96d3b5f79a697892399e1d9783c0c41c24847ede6b4244d521e` |
| Canonical Facing | **`screen-left`** (faces valley dawn sun, bronze plinth, Dragon & Phoenix from lower-right mossy rock plinth) |
| Duplicate CSS Flip Check | `imgTransform: "none"`, `wrapTransform: "none"` (static & mobile) |
| Alpha Cleanliness | Sub-6 residue removed; visually verified clean on Burgundy `#350507`, Deep Jade `#143631`, and Dawn Cream `#f4d7a4` |

---

## 2. 2.5D Mesh Rig & Gaze Architecture

- **Mesh Topology (`animation/creatures/GoatMeshData.ts`)**: `410` vertices, `692` triangles, stride `7` (`[nx, ny, wHead, wNeck, wEar, wBreath, uNeck]`). All legs & all 4 hooves (`ny >= 0.635`) have exact `0.000` weights.
- **Zero-Allocation Deformer (`animation/creatures/GoatMeshRig.ts`)**:
  - Rigid Euclidean rotation of head, golden curled horns, snout, eye, and beard around calibrated `neckPivot (0.2358, 0.1957)` with smooth Hermite neck-fur transition (`lowerNeckPivot (0.2449, 0.3532)`).
  - Anatomical upward sky-gaze math (`computeGoatGazePitchDeg`) strictly clamped to `[-6°, +22°]` (`+` lifts screen-left snout UPWARD in screen Y-down coordinates), damped with `~240ms` natural lag (`tau = 0.24s`), delayed ear flick around `earPivot (0.2766, 0.1362)`, calm `5.0s` breathing (exact `6` cycles per `30s` loop), and brief localized eyelid blink (`0.18s` every `5.0s`).
  - Exposes reusable `GoatGazeOverride` contract ready directly for Stage E (`ENTRANCE-01`).
- **Single-Context WebGL Pass 3 (`src/ui/scene/GoatWebGLOverlay.ts` inside `HeroCreatureStage.tsx`)**:
  - Shares the exact single `WebGLRenderer` (`webglCanvases: 1`, `drawCalls: 24`, `triangles: 6,470` across Pass 0 Landscape/Water/Atmosphere + Pass 1 Dragon + Pass 2 Phoenix + Pass 3 Goat & Grounded Contact Shadow).
  - Grounded directly to `anchors.points.goatGround` (`HERO_WORLD_ANCHORS.goatGround = { x: 10.25, y: -5.12, z: -11.0 }`) atop the lower-right 3D mossy rock plinth with dual-hoof-pair soft elliptical contact shadow.
  - Same-source static fallback (`[data-artwork="goat-01-fallback"]`) on desktop static/reduced-motion/WebGL loss and grounded mobile placement (`[data-artwork="goat-01-mobile"]`) in the mobile portrait valley window.

---

## 3. Automated Verification & Visual Evidence

| Check | Command / Script | Result |
|---|---|---|
| TypeScript & Build | `npm run typecheck && npm run build` | **PASS** (`0` errors, `goat-dinh-mui-left` `80.38 kB`) |
| Goat Rig Unit Suite | `node docs/evidence/loc-xuan-v2/LX-V2-ZODIAC-01/rig/test-goat-mesh-rig.mjs` | **`GOAT_MESH_RIG_UNIT_PASS`** (`maxHoofDispPx: 0`, `maxHeadStretchPct: 0.000069%`, `snoutLiftPxAt18Deg: -32.97 px`, `maxBreathDispPx: 1.54 px`) |
| Real-App Chrome CDP QA | `node docs/evidence/loc-xuan-v2/LX-V2-ZODIAC-01/tools/qa_zodiac_cdp.mjs` | **PASS** (`0` console/page/network errors, `webglCanvases: 1`, `goatMode: "webgl-mesh"`, `maxHoofShiftPx: 0`, Neutral `-6°` → Dragon `+12.88°` → Phoenix `+22°`, static `imgTransform: "none"`, mobile `390×844` `overflowX: false`) |

### Visual Artifacts
- Contact sheet (Full Hero + 3-Ground Alpha/Pivot Audit + Static/Mobile + 3 Side-by-Side Closeups with green hoof-lock baseline): [01-zodiac-gaze-and-alpha-qa.webp](./01-zodiac-gaze-and-alpha-qa.webp)
- Closeup animated GIF (neutral → Dragon → Phoenix gaze + blink + breathing + fixed hooves): [02-goat-gaze-and-breath.gif](./02-goat-gaze-and-breath.gif)
- Raw CDP telemetry JSON: [qa-zodiac.json](./qa-zodiac.json)

---

## 4. Next Stage

Proceeding directly to **Stage E (`LX-V2-ENTRANCE-01`)** — One-Shot `0–8s` Long Phụng Nghênh Xuân Choreography (Dragon ground-corridor ascent, Phoenix Đình Làng roof takeoff, Goat reactive sky gaze, zero repeat at `30s` wrap, plus final steady-state perf, full `OrderLetterDialog` regression, and live Vercel verification).
