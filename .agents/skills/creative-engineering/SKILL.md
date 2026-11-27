---
name: creative-engineering
description: >-
  Coordinate specialized creative design, 3D asset production, Blender, Three.js,
  GSAP, VFX, shader, lighting, parallax, cinematic animation, interactive product
  experiences, visual QA, and web performance workflows using progressive disclosure.
  Use as the entry router for complex creative web engineering tasks.
---

# Creative Engineering Skill Pack (CESP) Orchestrator

This orchestrator coordinates the installed Creative Engineering Skill Pack in `.agents/skills/` without loading unrelated skills into context. Follow **progressive disclosure**: read only the specific upstream skill(s) and reference files needed for the current subtask.

## Conflict Resolution & Authority Order

When multiple installed skills touch the same topic, apply this strict authority order:

1. **GSAP API & Timelines**: Official `gsap-*` skills (`greensock/gsap-skills`) override community recipes; use MengTo scroll/cinematic recipes for creative choreography only.
2. **Three.js Core API**: Official Three.js documentation & installed `package.json` version (`three` v0.172+) override community snippets; `threejs-*` skills provide architecture rules.
3. **Blender 5.2+ Production**: `blender-core` + specialized `blender-*` skills govern `bpy` 5.x scripts; verify Blender availability before promising CLI/MCP execution.
4. **Visual & UI Craft**: Global `impeccable` + workspace `frontend-design` + `build-awwwards-quality-sites` guide art direction; project rules (`DESIGN.md`, `PRODUCT.md`, `AI-CODING-RULES.md`) always take precedence.
5. **Post-processing & Asset Compression**: Use `threejs-postprocessing` for vanilla Three.js, `add-postprocessing` for R3F, and `optimize-3d-assets` (`gltf-transform` / Draco / KTX2) for web delivery.

## 8-Step Execution Protocol

1. **Classify the creative domain** using [references/routing-matrix.md](./references/routing-matrix.md).
2. **Select 1 to 3 focused skills** (never bulk-load dozens of skills into context).
3. **Read only the required `SKILL.md` and linked reference files** for those skills.
4. **Verify execution tooling readiness** before promising execution (e.g., check if Blender >= 5.2, Playwright, or `gsap` is installed in the current environment; report `BLOCKED` honestly if missing).
5. **Audit asset quality before animation** (never animate broken geometry, unseparated layers, or primitive placeholders masquerading as organic creatures).
6. **Execute cleanly within project architecture** (respect 3-layer boundaries, `prefers-reduced-motion`, single rAF scheduling, and resource disposal).
7. **Pass relevant Visual Quality Gates** defined in [references/visual-quality-gates.md](./references/visual-quality-gates.md) with real visual evidence (multi-frame screenshots or motion captures, not code-compiles-only checks).
8. **Report unverified items transparently** (mark untested browsers, missing tools, or unmeasured lab metrics as `NOT VERIFIED` or `BLOCKED`).

## Quick Domain Routing Summary

| Request Signal | Primary Skill(s) to Load | Supplementary Skill(s) |
|---|---|---|
| Art direction, visual hierarchy, luxury UI | `frontend-design`, `build-awwwards-quality-sites` | `design-first-ui-prompting`, `canvas-design` |
| Organic creatures (Dragon, Phoenix) in 3D | `blender-core`, `blender-sculpting`, `blender-retopology-uv` | `blender-hair-grooming`, `3d-high-poly-models` |
| Scales, feathers, lacquer, bamboo, silk PBR | `blender-pbr-materials`, `3d-metal-material`, `3d-cloth-material` | `3d-paper-material`, `3d-wood-material`, `3d-high-resolution-textures`, `threejs-materials` |
| Rigging & skeletal setup | `blender-character-rigging`, `build-rigged-game-assets` | `blender-asset-qa` |
| Dragon flight, Phoenix wing & tail dance | `blender-animation`, `threejs-animation`, `gsap-timeline` | `animation-systems`, `gsap-plugins` |
| Procedural bird / swallow flocks | `animate-procedural-birds` | `threejs-particles`, `gsap-utils` |
| Secondary sway (blossoms, silk, tassels) | `3d-falling-leaves`, `falling-leaves`, `gsap-core` | `animation-systems` |
| Lanterns & cinematic warm lighting | `threejs-lighting`, `relight-painted-surfaces`, `blender-lighting-lookdev` | `blender-time-of-day`, `beam-glow-states` |
| Atmospheric sky rays, mist & shaders | `threejs-shaders`, `3d-sky-rays`, `atmosphere-background` | `threejs-webgpu`, `threejs-weather` |
| Sparkles, trails, petals & particle VFX | `threejs-particles`, `build-interactive-particle-trail`, `ambient-section-particles` | `add-shader-cursor-trail`, `pointer-trail-emitter`, `algorithmic-art` |
| Interactive hover / 3D gift unboxing | `threejs-product-viewer`, `3d-orbit-inspect-demo`, `reveal-hover-effect` | `threejs-interaction`, `painted-product-showcase`, `webgl-3d-object` |
| Scroll storytelling & ScrollTrigger | `gsap-scrolltrigger`, `gsap-react`, `cinematic-scroll-storytelling` | `scroll-progress-timeline`, `scroll-scrubbed-visual-sequence`, `build-threejs-scroll-worlds` |
| Multilayer mouse & scroll parallax | `add-mouse-driven-orbit`, `cinematic-gsap-lenis-motion-system` | `control-camera-lenses`, `scroll-world-storytelling` |
| Cinematic bloom & post-processing | `threejs-postprocessing`, `add-postprocessing` | `3d-retina-resolution` |
| GPU / FPS lag, memory leaks, heavy GLB | `threejs-performance`, `gsap-performance`, `optimize-3d-assets` | `optimize-web-animations`, `threejs-debugging`, `blender-game-optimization` |
| Browser visual QA & score-to-target | `webapp-testing`, `workflow-score-to-target`, `workflow-progress-screenshots` | `threejs-testing`, `threejs-accessibility` |

For detailed trigger rules, fallback paths when Blender is unavailable, and multi-skill handoffs, read [references/routing-matrix.md](./references/routing-matrix.md).
For mandatory acceptance checks across all 12 stages, read [references/visual-quality-gates.md](./references/visual-quality-gates.md).
