# CESP Routing Matrix & Handoff Playbooks

Use this matrix to pick the exact minimal set of skills for any creative engineering request. Load only the skills required for the active stage.

## 1. Domain Routing Table

| # | User Intent / Vietnamese Signal | Primary Skills | Supplementary Skills | Required Runtime Tooling |
|---|---|---|---|---|
| 1 | Thiết kế giao diện, bố cục, art direction | `frontend-design`, `build-awwwards-quality-sites` | `design-first-ui-prompting`, `canvas-design` | Browser QA |
| 2 | Tạo rồng, phượng, sinh vật 3D chân thực | `blender-core`, `blender-sculpting`, `blender-retopology-uv` | `blender-hair-grooming`, `3d-high-poly-models` | Blender >= 5.2 (CLI/MCP) |
| 3 | Vảy rồng, lông phượng, sơn mài, mây tre, giấy dó, vàng đồng | `blender-pbr-materials`, `blender-texturing`, `threejs-materials` | `3d-metal-material`, `3d-cloth-material`, `3d-paper-material`, `3d-wood-material`, `3d-high-resolution-textures`, `blender-texture-baking` | Blender >= 5.2 or Three.js |
| 4 | Hệ xương, skinning, rig sinh vật | `blender-character-rigging`, `build-rigged-game-assets` | `blender-asset-qa` | Blender >= 5.2 |
| 5 | Rồng bay uốn lượn, Phượng hoàng vỗ cánh & múa | `blender-animation`, `threejs-animation`, `gsap-timeline` | `gsap-plugins`, `animation-systems` | Three.js / GSAP / Blender |
| 6 | Chim én, chim Lạc bay lượn tự nhiên | `animate-procedural-birds` | `threejs-particles`, `gsap-utils` | Three.js / Canvas 2D |
| 7 | Cành hoa đào/mai đung đưa, cánh hoa rơi | `3d-falling-leaves`, `falling-leaves`, `gsap-core` | `animation-systems`, `gsap-performance` | CSS / Canvas / Three.js |
| 8 | Đèn lồng tỏa sáng, ánh sáng điện ảnh | `threejs-lighting`, `relight-painted-surfaces`, `blender-lighting-lookdev` | `blender-time-of-day`, `beam-glow-states` | Three.js / Blender |
| 9 | Ánh sáng nền, shader, tia nắng, mây khí quyển | `threejs-shaders`, `3d-sky-rays`, `atmosphere-background` | `threejs-webgpu`, `threejs-weather`, `blender-weather-fx` | Three.js / GLSL |
| 10 | Hạt vàng lấp lánh, vệt sáng con trỏ, VFX | `threejs-particles`, `build-interactive-particle-trail`, `ambient-section-particles` | `add-shader-cursor-trail`, `pointer-trail-emitter`, `algorithmic-art` | Canvas 2D / Three.js |
| 11 | Hover mở hộp quà, xoay ngắm sản phẩm 3D | `threejs-product-viewer`, `3d-orbit-inspect-demo`, `reveal-hover-effect` | `threejs-interaction`, `painted-product-showcase`, `webgl-3d-object` | Three.js + DOM |
| 12 | Scroll storytelling, ScrollTrigger, scrub | `gsap-scrolltrigger`, `gsap-react`, `cinematic-scroll-storytelling` | `gsap-scrolltrigger-storytelling`, `scroll-progress-timeline`, `scroll-scrubbed-visual-sequence`, `scroll-scrubbed-word-reveal`, `masked-reveal`, `staggered-word-reveal`, `animation-on-scroll` | GSAP + React |
| 13 | Parallax nhiều lớp & camera choreography | `add-mouse-driven-orbit`, `cinematic-gsap-lenis-motion-system`, `control-camera-lenses` | `build-threejs-scroll-worlds`, `scroll-world-storytelling`, `threejs-landscape` | Three.js / GSAP / CSS |
| 14 | Bloom, tone mapping, post-processing | `threejs-postprocessing`, `add-postprocessing` | `3d-retina-resolution` | Three.js / R3F |
| 15 | Tối ưu GPU, FPS, nén GLB/KTX2/Draco, chống giật lag | `threejs-performance`, `gsap-performance`, `optimize-3d-assets`, `optimize-web-animations` | `threejs-debugging`, `blender-game-optimization`, `blender-export-pipelines` | DevTools / gltf-transform |
| 16 | Kiểm thử giao diện, visual QA, accessibility | `webapp-testing`, `workflow-score-to-target`, `workflow-progress-screenshots` | `threejs-testing`, `threejs-accessibility`, `threejs-deployment` | Browser / Playwright |

## 2. Tooling Fallback Rules

- **If Blender >= 5.2 is NOT installed**:
  - Blender skills remain valid for architecture planning, Python `bpy` script authoring, and pipeline review, but **live mesh sculpting, Cycles/EEVEE rendering, and headless `.blend` baking are `BLOCKED`**.
  - Inform the user immediately and offer either: (a) wait for Blender 5.2+ installation in CESP-02, or (b) proceed with web-native Three.js/Canvas/SVG/transparent WebP techniques without claiming sculpted 3D realism.
- **If GSAP is NOT yet installed in `package.json`**:
  - Use `gsap-*` skills to design exact compliant timelines, MotionPath/ScrollTrigger specs, and React `useGSAP` / `gsap.matchMedia()` blueprints, and request approval before adding `gsap` to production dependencies.
