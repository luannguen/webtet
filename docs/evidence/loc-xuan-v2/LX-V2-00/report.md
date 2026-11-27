# LX-V2-00 — Baseline Audit, Asset Inventory & Pipeline ADR (v2.3.0)

- **ID / prompt version**: `LX-V2-00` / `2.3.0`
- **Status**: `PASS`
- **Base SHA / HEAD SHA**: `c30da9c9cd44d0230205bb0721dd74f69a858fb7`
- **Skills read & applied**:
  - `.agents/skills/creative-engineering/SKILL.md`
  - `.agents/skills/blender-core/SKILL.md`
  - `.agents/skills/blender-pbr-materials/SKILL.md`
  - `.agents/skills/blender-export-pipelines/SKILL.md`
  - `.agents/skills/blender-asset-qa/SKILL.md`
- **Live Browser Baseline Capture (Chrome Headless CDP on `http://127.0.0.1:4173`)**:
  - Desktop `1440×900` Hero: `.staging/lx-v2/baseline/desktop-1440-hero.png`
  - Desktop `1440×900` Chapter 04 Open (100%): `.staging/lx-v2/baseline/desktop-1440-chapter04-open.png`
  - Mobile `390×844` Hero: `.staging/lx-v2/baseline/mobile-390-hero.png`
  - Telemetry: `desktopOverflowX: false`, `mobileOverflowX: false`, `consoleErrors: 0`, `pageErrors: 0`, `failedRequests: 0`, SwiftShader WebGL baseline frame time `avg 95.45ms` (`p50 99.9ms`, `p95 116.7ms`, note: software SwiftShader headless baseline — re-measured consistently under identical conditions in LX-V2-08).
  - Baseline mouse parallax transform delta (left `180,240` → right `1260,660`): landscape `-2.01→+1.64px`, drum `-4.68→+3.84px`, creatures `-6.69→+5.48px` (very weak visual depth; blossom/lantern/cloud layers missing distinct depth separation).

## Asset & Renderer Inventory (KEEP / IMPROVE / REPLACE)

| Asset / Component | V1 Status & Observed Defects | Decision | Target Checkpoint |
|---|---|---|---|
| `VietnameseDragonLayer.tsx` | Canvas 2D overlapping ellipses ("thân lò xo") + spiky triangles glued to WebP head | **REPLACE** | `LX-V2-02` + `LX-V2-03` |
| `PhoenixDanceLayer.tsx` | Flat 2D WebP layers; head & wing clipped under navbar buttons at top viewport | **REPLACE** | `LX-V2-02` + `LX-V2-03` |
| `BirdsAndPetalsLayer.tsx` (swallows) | Primitive 2D Canvas polygon swallows; fly across mobile copy safe zone | **REPLACE** (swallows) / **IMPROVE** (petals/dust) | `LX-V2-02`, `LX-V2-03`, `LX-V2-04` |
| `BronzeDrumArtifact.tsx` + `dong-son-bronze-drum.glb` | Flat SVG circles lacking physical bronze relief, patina, beveled rim depth | **REPLACE** | `LX-V2-01` + `LX-V2-04` |
| `heritage-landscape.svg` + `auspicious-cloud.svg` | Flat cartoonish teal triangle hills & flat vector clouds | **REPLACE** | `LX-V2-01` + `LX-V2-04` |
| `loc-xuan-gift-box.glb` + `GiftBox3DCanvas.tsx` | Solid red cube, checkerboard weave, harsh blown-out lid glare, 6 primitive cylinders/boxes floating on top, flat cyan charm, 1 model tinted for 4 editions | **REPLACE** | `LX-V2-06A` |
| `opened-box.webp` (shared across 4 editions) | Only depicts Sơn Son 6 items; reused identically for 8/10/12-item editions | **REPLACE** (keep Sơn Son ref, generate per-edition opened views & 3D GLBs) | `LX-V2-06A` + `LX-V2-06` |
| `edition-son-son/ngoc-bich/hoang-kim/tram-huong.webp` | Clean commercial design concept reference; minor cutout edge artifacts on tassel/bow | **KEEP** as verified closed references + studio 3D parity | `LX-V2-06A` |
| Hero Blossoms & Palace Lanterns | Flat single-image rigid sway; SVG lanterns with zero dynamic light spill onto background | **IMPROVE / REPLACE** (multi-layer sway + Blender-crafted lantern + real light spill) | `LX-V2-04` |
| `SeasonalExperienceEngine.ts`, `TimelineController.ts`, `ScrollController.ts` | Single 30s clock & clean subscriber architecture; needs deeper parallax, editor overrides, pause offscreen | **IMPROVE** (no parallel engine) | `LX-V2-05`, `LX-V2-07` |
| `catalogData.ts`, `catalogService.ts`, `orderService.ts`, `ClosingOrderSection.tsx` | Commercial copy, prices, 4 editions (6/8/10/12 items), 23 Chạp delivery batches working cleanly | **KEEP** (preserve business logic, fix `imageOpened` per edition & honest illustration labels) | `LX-V2-06A`, `LX-V2-06` |

## Pipeline ADR (Local-First Blender 5.3 + Hybrid Three.js / 2.5D)
1. **Asset Production**: Local Blender 5.3.0 CLI + embedded `bpy` using **Cycles CPU + OpenImageDenoise** (verified 25× faster than EEVEE on host Intel UHD 620) for high-craft PBR texture baking, sculpted geometry, skeletal rigging, keyframe animation, studio renders, and GLB export.
2. **Hero Creatures Runtime**: Single shared Three.js WebGL creature stage (`HeroCreatureStage.tsx`) driven strictly by `seasonalEngine` (zero extra rAF loops!) playing real rigged GLBs (`vietnamese-dragon.glb`, `vietnamese-phoenix.glb`) with PBR metallic-roughness shading, studio warm/rim lighting, and cloud occlusion masks, paired with photoreal Cycles-rendered swallow sprite atlas (`swallow-atlas.webp`) in `BirdsAndPetalsLayer` and static high-res Cycles posters for `low`/`static`/`prefers-reduced-motion` + WebGL fallback.
3. **Product 3D Runtime (LX-V2-06A)**: Four dedicated per-edition hollow-body GLBs (`gift-box-son-son/ngoc-bich/hoang-kim/tram-huong.glb`) with exact 6/8/10/12 catalog specialty meshes named by `specialtyId`, calibrated PMREM + ACES studio lighting in `GiftBox3DCanvas.tsx`, synchronized across Hero & Chapter 04.
4. **Budget Target**: Keep initial critical Hero above-the-fold transfer lean (HTML + closed box LCP + optimized WebP plates), lazy-load deferred creature GLBs & 3D gift box GLBs on demand. Zero paid services, zero new npm dependencies unless strictly justified.

- **Next ID**: `LX-V2-01`
