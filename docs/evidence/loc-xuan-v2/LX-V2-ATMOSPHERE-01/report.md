# LX-V2-ATMOSPHERE-01 (Stage C · HANDOFF-03 v2.5.6) — Verification Report

- **Date**: 2026-11-28
- **Status**: `ATMOSPHERE_01_PASS` (Supplement-256 clean RGBA clouds & mist with crop-seam fade masks, GLSL wide-valley depth fog & sun shafts, slow 18–36s drift, static fallback)
- **Base Commit**: `acebf9c1a4587aaf2456e86370e486c0bb913902` (Stage B `WATER-01`)

## 1. Derived Assets & Edge-Seam Remediation (`asset/seasonal/spring-2027/atmosphere/`, `54.8 kB` total)
Derived strictly from canonical `docs/art-references/loc-xuan-v2/production-sources/supplement-256/atmosphere/01..04` (genuine RGBA; old RGB checkerboard source `atmosphere/01-cloud-and-mist-source.png` was **not** shipped as transparent). All 4 derivatives passed visual inspection on dark burgundy, deep jade, and warm ivory with `leftEdgeMaxAlpha === 0` and `topEdgeMaxAlpha === 0`:

| File | Native Size | Bytes | Edge Audit | SHA-256 |
| --- | --- | ---: | --- | --- |
| `cloud-auspicious-large.webp` | `389×164` | 18,128 | `L=0, T=0` (14px top fade) | `9f2fb0d7dbedb36c6d81202e1574b1aae3ce10d50fa44536f19f44b8bf8f7eda` |
| `cloud-auspicious-wide.webp` | `344×127` | 13,806 | `L=0, T=0` (12px top fade) | `e9cc022421e3b0aba6456ad64919e6a0a9c8accecfd9e9e28086b82606ccaf67` |
| `mist-valley-low.webp` | `413×118` | 11,132 | `L=0, T=0` (20px side fade) | `d7ef41559dc34b98e6116fbccbc73f670d9c58621c4d10f0f8cca5c5be3fb90b` |
| `mist-valley-drift.webp` | `434×90` | 11,786 | `L=0, T=0` (**64px left fade-mask removes `x=0` crop seam!**) | `099f9c69b4b68e2272ab9512344a857a3c7821372e24abaa2315452ed4bd40db` |

## 2. Shader & Scene Integration
- **Wide-Valley Depth Fog & Dawn Sun Shafts (`src/ui/scene/shaders/valleyAtmosphereShader.ts`)**:
  - Wide-valley warm/cool depth fog band (`z = -42.5`) softly separates far jade ridges from mid forested limestone hills without stretching small mist crops across the viewport and without creating a white veil over headline/CTAs or roofs.
  - Additive occluded dawn sun shafts (`z = -31.0`) radiate diagonally from the sunrise mountain gap across the valley haze (disabled automatically on `low` quality or `lighting.enabled = false`).
- **Multi-Depth Drifting Mist & Auspicious Clouds (`HeroLandscapePass.ts`, `HeroScene.tsx`, `HeroLandscapeStatic.tsx`)**:
  - Mid-valley mist wisps (`z = -25.8` & `-15.4`) drift over `28–34s` cycles; golden-rimmed auspicious clouds (`cloud-auspicious-large.webp`, `cloud-auspicious-wide.webp`) replace the old cushion spheres around the Bronze Drum Plinth and frame the lower-left Dragon launch corridor (`z = -11.0`, `24–36s` drift).
  - Respects `layers.clouds`, `layers.landscape`, `lighting.fogOpacity`, and `prefers-reduced-motion` / `static` fallback (`HeroLandscapeStatic.tsx`).

## 3. Verification Results (`qa-atmosphere.json`)
- `npm run typecheck`: PASS · `npm run build`: PASS
- Chrome CDP audit: `consoleErrors: 0`, `pageExceptions: 0`, `failedRequests: 0`, `landscapeMode: "webgl-3d"`, `webglCanvases: 1`, `renderStats: { drawCalls: 22, triangles: 5776, geometries: 22, textures: 19 }`, `staticOk: true`.

## 4. Evidence Artifacts
- [01-atmosphere-depth-and-alpha-qa.webp](01-atmosphere-depth-and-alpha-qa.webp) (`351,216 B`, SHA-256 `9894d0316dfb291f81beef160cb1ea1cace5e6eb35d3cc13956b8b0cc3d9dd29`)
- [qa-atmosphere.json](qa-atmosphere.json) (`489 B`, SHA-256 `1ef0c6c6e421685d484007b6e8c39551c835de113ca0e3d62a657681ede1a222`)

## 5. Honest Source Note
- `supplement-256/atmosphere/01..04` are native small/medium ornamental crops (`344–434px` wide); wide-valley haze is driven cleanly by the GLSL depth-fog shader rather than stretching raster crops.
