# LX-V2-LANDSCAPE-01 (Stage A · HANDOFF-03 v2.5.6) — Verification Report

- **Date**: 2026-11-28
- **Status**: `LANDSCAPE_01_PASS` (Real Concept 16 Hero redesign, selective 3D perspective hybrid Vietnamese landscape, canonical projected anchors, zero-shift open/close, zero OrderLetterDialog regression)
- **Base Commit**: `a91c20e3445e4ba9130352c4d1a6003883063b67` (following `LETTER-IMPLEMENT-01` at `78c6137` / `547d5d2`)

## 1. Key Deliverables
- **13 Clean Native RGBA Landscape Plates (`asset/seasonal/spring-2027/landscape/`, `414.8 kB` total)**: Derived strictly from canonical `docs/art-references/loc-xuan-v2/production-sources/landscape/01-environment-source.png` (`1672×941`) using connected-component isolation & 3px white-matte fringe decontamination (0% upscaling, transparent bridge arch opening, verified on burgundy/jade/dawn grounds). Exported via `asset/landscapeAssets.ts`.
- **Single-Context 3D Perspective Hybrid Landscape (`src/ui/scene/HeroLandscapePass.ts`, Pass 0 in `HeroCreatureStage.tsx`)**:
  - Real `THREE.PerspectiveCamera(34°)` with damped pointer parallax & deterministic multi-camera debug views (`camera-left`, `camera-center`, `camera-right`, `camera-elevated`, `wireframe`) sharing the **exact single `WebGLRenderer`** (`heroWebglCanvases: 1`, `drawCalls: 16`, `triangles: 5,764`, `geometries: 16`, `textures: 15`) with unlit sRGB Dragon (Pass 1) & Phoenix (Pass 2).
  - Sculpted 3D displaced relief meshes for curved far jade ridges, karst limestone peaks, recessed winding river channel, terraced village slope, arched stone bridge span, multi-depth Đình Làng pavilion, and foreground mossy rock banks (zero untextured plastic blocks).
- **Canonical Shared Scene Anchor System (`animation/environment/HeroSceneAnchors.ts`)**:
  - Reuses `BRONZE_PLINTH_ANCHOR` (zero duplicate constants). Projects real world-space anchors (`sunHorizon`, `groundLaunch`, `pavilionRoof`, `stoneBridge`, `goatGround`, `goatNeckPivot`, `goatEye`, `bronzePlinth`, `giftBox`, `dragonSkyNeutral`, `phoenixSkyNeutral`) + `pavilionRoofWidthPx: 211.7` + cached `protectedRects`.
- **Concept 16 Hero Redesign (`src/ui/scene/HeroScene.tsx`, `InteractiveGiftShowcase.tsx`, `HeroLandscapeStatic.tsx`)**:
  - Real semantic `<h1>Lộc Xuân / Đinh Mùi</h1>` styled in metallic gold calligraphic `LX Hero Brush` (deduplicated local `KolkerBrush-Regular.ttf`; `PlaywriteVN` & `OrderLetterDialog` remain strictly lazy-loaded with `leakedLetterAssets: []`), supporting tagline `Gói trọn trao tay người thương`, Concept 16 two-button primary CTA bar (`Khám Phá Bộ Sưu Tập →` + `Đặt Quà Ngay` + secondary `Quà Doanh Nghiệp`), factual 4-pillar heritage bar, and calibrated Gift Box + Bronze Plinth over the valley.
  - Same-scene static fallback (`HeroLandscapeStatic.tsx`) guarantees non-blank identical Concept 16 scenery on `static`, `reduced-motion`, mobile portrait, and WebGL failure.

## 2. Verification Results (`qa-landscape.json`)
- **Build & Unit Suites**: `tsc --noEmit` PASS, `vite build` PASS (`0` asset warnings), `DRAGON_MESH_RIG_UNIT_PASS`, `PHOENIX_MESH_RIG_UNIT_PASS`, `ORDER_SERVICE_REAL_UNIT_PASS`.
- **Chrome CDP Real-App Audit**:
  - `consoleErrors: 0`, `pageExceptions: 0`, `failedRequests: 0`, `leakedLetterAssets: []`, `obsoleteGlbs: []`.
  - `landscapeMode: "webgl-3d"`, `dragonMode: "webgl-mesh"`, `phoenixMode: "webgl-mesh"`, `heroWebglCanvases: 1`, `brushLoaded: true`.
  - **True 3D Perspective Camera Truck (`camera-left` vs `camera-right`)**: `sunHorizonFarDx: 94.9px` < `pavilionRoofMidDx: 188.2px` < `stoneBridgeMidDx: 193.2px` < `groundLaunchNearDx: 236.0px` < `goatGroundNearDx: 236.2px` (`provesTrueNearGreaterThanFar: true`).
  - **Open/Close Gift Box Layout Stability (`<= 2 CSS px` gate)**: `h1DeltaPx: 0`, `ctaDeltaPx: 0`, `pedestalDeltaPx: 0`, `heroHeightDeltaPx: 0` (`trayVisible: true`).
  - **OrderLetterDialog Regression**: Primary `Đặt Quà Ngay` (`open: true`, `scrollY: 0`, `orderType: "personal"`, `focusRestored: true`), `Quà Doanh Nghiệp` (`open: true`, `scrollY: 0`, `orderType: "corporate"`, `qty: 20`), `#dat-qua` legacy form count = `0`.
  - **Viewports**: `1920×1080`, `1440×900`, `1280×720`, `390×844`, `430×932` all `overflowX: false`; static fallback confirmed (`staticLayerVisible: true`, `landscapeMode: "static-fallback"`).

## 3. Evidence Artifacts
- [01-concept16-vs-real-desktop-1440-1280.webp](01-concept16-vs-real-desktop-1440-1280.webp) (`518,702 B`, SHA-256 `9b30a3a870571785094283f61cd15ceb1a176fc734fb8adaca365f9b73437187`)
- [02-3d-perspective-cameras-wireframe-anchors.webp](02-3d-perspective-cameras-wireframe-anchors.webp) (`423,982 B`, SHA-256 `e9219584a4ba0f992ea61c21cdeadfce085c21dc1da25fc80d9089d4eb521418`)
- [03-static-fallback-and-mobile-390.webp](03-static-fallback-and-mobile-390.webp) (`263,874 B`, SHA-256 `b9bdeba3b8af8c48df42017925466955fbc8a9d90fb287e0b6651d75fe2ba879`)
- [qa-landscape.json](qa-landscape.json) (`25,498 B`, SHA-256 `38581d2f1db8198553e97a866b844bc9dacbf8cd72a11df7b74582c039ed4301`)

## 4. Source Limitations
- Landscape plates are native crops from the `1672×941` RGB lookdev sheet (`01-environment-source.png`), not standalone `>= 2K` PBR texture atlases; water shader motion, volumetric atmosphere mist, left-facing goat rig, and one-shot entrance choreography follow in Stages B–E.
