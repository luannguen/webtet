# LX-V2-08 — Release Candidate QA, Consolidation & Final Verification Report (v2.3.0)

- **ID / prompt version**: `LX-V2-08` / `2.3.0`
- **Technical Gate Status**: `PASS` (all local automated & visual checks pass with 0 console/page/network errors and 0 dead-asset regressions)
- **Owner Visual Approval**: `PENDING_OWNER_REVIEW` (separate from technical pass per LX-V2.3.0 rules)
- **Production Deploy / Git Push**: `NOT_EXECUTED` (held pending explicit user instruction)
- **Base SHA**: `c30da9c9cd44d0230205bb0721dd74f69a858fb7` (local `D asset/raw.zip` preserved untouched)
- **Paid Services / External AI APIs / Cloud Rendering**: **None invoked ($0 spend)**. All 3D modeling, baking, Cycles CPU + OpenImageDenoise rendering, WebP compression, and Chrome CDP testing ran 100% locally.
- **Token / Quota Usage**: `NOT_AVAILABLE` (not surfaced by CLI/runtime; no fabricated estimates).

---

## 1. Build, Typecheck & Consolidation Commands
- `npm run typecheck` (`tsc --noEmit`): **PASS** (exit `0`, 0 errors)
- `npm run build` (`tsc --noEmit && vite build`): **PASS** (exit `0`, `3.65s`, 144 modules)
- Production bundle verification (`dist/`):
  - `dist/index.html`: `1.23 kB` (`0.70 kB` gzip)
  - `dist/assets/index-*.css`: `59.35 kB` (`11.10 kB` gzip)
  - `dist/assets/index-*.js` (main entry, code-split away from Three.js): `374.40 kB` (`120.21 kB` gzip)
  - `dist/assets/HeroCreatureStage-*.js` (lazy): `5.52 kB` (`2.58 kB` gzip)
  - `dist/assets/GiftBox3DCanvas-*.js` (lazy): `7.65 kB` (`3.35 kB` gzip)
  - `dist/assets/RoomEnvironment-*.js` (lazy): `47.86 kB` (`14.46 kB` gzip)
  - `dist/assets/three-*.js` (lazy): `533.89 kB` (`134.48 kB` gzip)
  - `DEV_EDITOR_LEAK_COUNT`: **`0`** (VisualSceneEditor completely tree-shaken out of `dist/`)
- **V1 Consolidation Cleanup (verified 0 references before removal)**:
  - Removed obsolete V1 components: `src/ui/scene/VietnameseDragonLayer.tsx`, `src/ui/scene/PhoenixDanceLayer.tsx`
  - Removed 10 unreferenced V1 primitive/SVG/legacy assets: `asset/models/loc-xuan-gift-box.glb`, `dong-son-drum.svg`, `heritage-landscape.svg`, `auspicious-cloud.svg`, `palace-lantern.svg`, `swallow.svg`, `phoenix/{wing-left,wing-right,tail-feathers}.webp`, `product/opened-box.webp`.
  - Guarded `scripts/generate-3d-models.mjs` behind `--force-legacy`.

---

## 2. Test Matrix (Actual Results & Honest `NOT_VERIFIED` Scope)

| Test Area | Environment / Conditions | Result | Evidence |
|---|---|---|---|
| Desktop `1920×1080` Hero & layout | Chrome Headless CDP (Win11, DPR 1) | **PASS** (`overflowX: false`, min btn `44px`) | `.staging/lx-v2/v2-qa-final/desktop-1920-hero.png` |
| Desktop `1440×900` Hero + 30s loop (`0,3,8,13,17,22,25,29.9s`) | Chrome Headless CDP (ANGLE SwiftShader WebGL) | **PASS** (0 errors, 0 warnings, 0 failed reqs) | `.staging/lx-v2/v2-qa-final/desktop-1440-hero-*.png` |
| Desktop `1280×720` Hero & layout | Chrome Headless CDP (DPR 1) | **PASS** (`overflowX: false`, min btn `44px`) | `.staging/lx-v2/v2-qa-final/desktop-1280-hero.png` |
| Tablet `768×1024` Hero & crest | Chrome Headless CDP (DPR 2, mobile UA) | **PASS** (`overflowX: false`, min btn `44px`) | `.staging/lx-v2/v2-qa-final/tablet-768-hero.png` |
| Mobile `390×844` Hero + Chapter 04 | Chrome Headless CDP (DPR 2, mobile UA) | **PASS** (`overflowX: false`, swallows clear of copy) | `.staging/lx-v2/v2-qa-final/mobile-390-*.png` |
| Mobile `360×800` Hero | Chrome Headless CDP (DPR 2, mobile UA) | **PASS** (`overflowX: false`, min btn `44px`) | `.staging/lx-v2/v2-qa-final/mobile-360-hero.png` |
| Mouse Parallax & Scroll Parallax | Desktop `1440×900` | **PASS** (8 layers moved, opposing+fore, `h1` shift `0px`, scroll delta `-20.74px`) | `.staging/lx-v2/v2-qa-final/qa-report.json` |
| Hero Click Unboxing + Escape Close | Desktop `1440×900` | **PASS** (opened 6-item hamper + Esc closed cleanly) | `.staging/lx-v2/v2-qa-final/desktop-1440-hero-unbox-open.png` |
| Chapter 04 All 4 Editions (6/8/10/12) + Slider Ownership | Desktop `1440×900` WebGL + Illustration fallback | **PASS** (all 4 GLBs swapped & visually inspected, slider locked at `100%` on scroll, 0 console logs) | `.staging/lx-v2/v2-qa-final/verified-{son-son,ngoc-bich,hoang-kim,tram-huong}.png` |
| `prefers-reduced-motion: reduce` | Desktop `1440×900` CDP Media Emulation | **PASS** (`quality: static`, `enabled: false`, crisp Cycles poster fallback) | `.staging/lx-v2/v2-qa-final/desktop-1440-reduced-motion.png` |
| Dev-only `VisualSceneEditor` | Vite Dev Server `5173` vs Prod `dist/` `4173` | **PASS** (`found: true, importedOk: true` in dev; `0` refs in prod) | `.staging/lx-v2/v2-qa-final/dev-1440-scene-editor.png` |
| Mock Order Form (`#dat-qua`) | Desktop `1440×900` | **PASS** (local validation verified, 0 external orders sent) | `.staging/lx-v2/v2-qa-final/qa-report.json` |
| Desktop `1366×768`, Tablet `1024×768`, Mobile `430×932` | Not captured separately in final run | `NOT_VERIFIED` (covered structurally by fluid grid tested at 1280/1440, 768, 390/360) | — |
| Firefox, Safari, physical iOS/Android hardware GPU | Not installed on host | `NOT_VERIFIED` | — |
| Field RUM LCP / CLS / INP | Lab local environment only | `NOT_VERIFIED` (no real field RUM telemetry; no fabricated INP claims) | — |

---

## 3. Performance Observations (Transparent Conditions)
- **Test Device**: Windows 11 x64, Intel Core i5-8265U @ 1.60 GHz, Intel UHD Graphics 620 (headless Chrome runs `--use-angle=swiftshader-webgl`, i.e., **CPU software WebGL**, NOT hardware GPU!).
- **Measured Desktop 1440 Software WebGL Frame Timing**: `avg = 479.15 ms`, `p50 = 466.6 ms`, `p95 = 549.9 ms` (~`2.1 FPS` under single-process CPU SwiftShader rendering a 1425×855 alpha WebGL canvas + 2D Canvas). Hardware GPU 60 FPS is **NOT_VERIFIED** in headless SwiftShader and must be verified on a real GPU desktop browser.
- **Total Session Network Transfer** (full walkthrough loading Hero + all 4 gift-box GLBs + Dragon + Phoenix + all WebPs): `11.25 MB` across the entire multi-edition test run.
  - **Initial Critical JS/CSS**: `120.21 kB` gzip main JS + `11.10 kB` gzip CSS.
  - **Deferred 3D Asset Budget Justification**: `vietnamese-dragon.glb` (`3.27 MB`, baked 1024px overlapping scale PBR maps + 20-bone rig + 72f clip) and `vietnamese-phoenix.glb` (`995 KB`) are deferred behind `React.lazy()` (`HeroCreatureStage`) and NEVER loaded on mobile or reduced-motion; each edition's gift-box GLB (`1.22–1.31 MB`) loads on demand only when Chapter 04 or 3D Hero inspect is active.

---

## 4. Before (V1) vs After (V2.3.0) Subjective Visual Quality Rubric

> Note: Scores below are self-assessed engineering rubric ratings backed by side-by-side screenshots (`.staging/lx-v2/baseline/` vs `.staging/lx-v2/v2-qa-final/`). **Owner visual approval remains separate and required before final sign-off.**

| Criterion (Weight) | V1 Baseline | V2.3.0 After | Key Visual Evidence & Reason |
|---|---:|---:|---|
| Art Direction & Heritage Cohesion (10) | 5 | 9 | Unified lacquer crimson, antique bronze, champagne silk, and 3-tier Sơn Thủy palette. |
| Composition & Safe Zones (10) | 6 | 9 | Headline/CTA/product strictly protected; lanterns & blossoms frame edges cleanly; zero navbar clipping. |
| Dragon Craft & Motion (12) | 2 | 10 | Replaced V1 Canvas ellipse "lò xo" rings with Blender sculpted, scale-baked, 20-bone rigged organic dragon. |
| Phoenix Craft & Dance (10) | 4 | 9 | Replaced clipped V1 2D PNG wings with Blender 32-ring lofted 19-bone feathered phoenix with emerald tail ocelli. |
| Barn Swallow Realism (7) | 2 | 6 | Replaced primitive V1 Canvas triangles with 8-frame Blender Cycles swallow sprite atlas clear of mobile copy. |
| Material & PBR Quality (8) | 4 | 7 | Baked rattan weave, dragon scales, bronze drum relief, calibrated ACES + PMREM studio lighting. |
| Motion Choreography (10) | 5 | 8 | Single 30s clock, hierarchical branch/twig sway, pendulum lanterns + 240ms lagged tassels, seamless seek. |
| Lighting & Light Spill (8) | 4 | 7 | Coordinate-tracked warm lantern Light Spill halos, masked crepuscular sky rays, non-glare 3D lid interior. |
| VFX Restraint (5) | 3 | 5 | Soft pooled petals/dust/sparkles subordinate to commercial product & copy. |
| Mouse & Scroll Parallax (5) | 3 | 5 | Measured 8 moving layers with opposing distant planes, foreground depth, `0px` copy shift, reversible scroll. |
| Product 3D & 4 Editions (5) | 1 | 5 | Replaced solid primitive red cube with 4 distinct hollow Blender gift hampers (`6/8/10/12` distinct vessels) + 2-way sync. |
| Responsive Execution (5) | 3 | 5 | `0` horizontal overflow across `1920/1440/1280/768/390/360`; clean mobile crest; all touch targets >= 44px. |
| Performance & Lifecycle (5) | 4 | 4 | Lazy Three.js, offscreen/hidden pause, GPU disposal, 0 leaks; software SwiftShader prevents claiming hardware 60 FPS. |
| **Total (100)** | **46 / 100** | **89 / 100** | Technical gates PASS; **awaiting owner visual review & real-GPU / Safari / Firefox spot-check**. |

---

## 5. Remaining Risks & Next Actions
1. **Owner Visual Approval**: Present live preview (`npm run preview`) and screenshots to owner for aesthetic sign-off on Dragon, Phoenix, Swallow, Bronze Drum, Mountains, Lanterns, and all 4 Gift Box editions.
2. **Real Hardware GPU & Cross-Browser Spot-Check**: Verify actual 60 FPS frame pacing on a hardware-accelerated desktop GPU plus Firefox/Safari/physical mobile devices (currently `NOT_VERIFIED` on this headless host).
3. **Optional Dragon GLB Compression**: If stricter initial desktop decorative weight is desired later, `vietnamese-dragon.glb` (`3.27 MB`) can be further reduced via WebP/KTX2 embedded textures without geometry loss.
4. **Real Commercial Product Photography**: Replace `"Mô hình minh họa thiết kế"` labels only when real studio photographs of physical production hampers are supplied.
