# CESP Skill Inventory (Installed & Audited)

- **Total Discovered Upstream `SKILL.md`**: 310 across 7 repositories
- **Installed Upstream Skills**: 99
- **Internal Orchestrator Skill**: 1 (`creative-engineering`)
- **Total Skills in `.agents/skills/`**: 100
- **Validation Issues**: 0 | **Symlinks**: 0

## 1. Installed Skills (`.agents/skills/`)

| Skill Name | Category | Source Repo | Commit | License | Dependencies | Risk | Readiness / Status | Verification |
|---|---|---|---|---|---|---|---|---|
| `add-postprocessing` | `postprocessing` | `3d-web-pack` | `cabd2213da` | MIT | @react-three/postprocessing | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `optimize-3d-assets` | `asset-optimization` | `3d-web-pack` | `cabd2213da` | MIT | @gltf-transform/cli | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `3d-cloth-material` | `pbr-materials` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `3d-falling-leaves` | `particles-vfx` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `3d-high-poly-models` | `3d-modeling` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `3d-high-resolution-textures` | `pbr-materials` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `3d-metal-material` | `pbr-materials` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `3d-orbit-inspect-demo` | `product-interaction` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `3d-paper-material` | `pbr-materials` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `3d-retina-resolution` | `performance` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `3d-sky-rays` | `atmospheric-vfx` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `3d-wood-material` | `pbr-materials` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `add-mouse-driven-orbit` | `parallax-camera` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `SMOKE_TESTED` |
| `add-shader-cursor-trail` | `lighting-shader` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `ambient-section-particles` | `particles-vfx` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `animate-procedural-birds` | `creature-animation` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `animation-on-scroll` | `scroll-storytelling` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `animation-systems` | `cinematic-motion` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `atmosphere-background` | `atmospheric-vfx` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `beam-glow-states` | `lighting-shader` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `build-awwwards-quality-sites` | `art-direction` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `build-interactive-particle-trail` | `particles-vfx` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `build-rigged-game-assets` | `rigging-assets` | `MengTo-Skills` | `3a8517e09e` | MIT | three, blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `build-threejs-scroll-worlds` | `threejs-worlds` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `cinematic-gsap-lenis-motion-system` | `cinematic-motion` | `MengTo-Skills` | `3a8517e09e` | MIT | gsap, lenis | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `cinematic-scroll-storytelling` | `scroll-storytelling` | `MengTo-Skills` | `3a8517e09e` | MIT | gsap | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `control-camera-lenses` | `camera-choreography` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `design-first-ui-prompting` | `art-direction` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `falling-leaves` | `particles-vfx` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `gsap-scrolltrigger-storytelling` | `scroll-storytelling` | `MengTo-Skills` | `3a8517e09e` | MIT | gsap | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `masked-reveal` | `cinematic-motion` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `optimize-web-animations` | `performance` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `painted-product-showcase` | `product-interaction` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `pointer-trail-emitter` | `particles-vfx` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `relight-painted-surfaces` | `lighting-shader` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `SMOKE_TESTED` |
| `reveal-hover-effect` | `product-interaction` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `scroll-progress-timeline` | `scroll-storytelling` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `scroll-scrubbed-visual-sequence` | `scroll-storytelling` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `scroll-scrubbed-word-reveal` | `scroll-storytelling` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `scroll-world-storytelling` | `scroll-storytelling` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `staggered-word-reveal` | `cinematic-motion` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-landscape` | `threejs-worlds` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-weather` | `atmospheric-vfx` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `webgl-3d-object` | `product-interaction` | `MengTo-Skills` | `3a8517e09e` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `workflow-progress-screenshots` | `visual-qa` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `workflow-score-to-target` | `visual-qa` | `MengTo-Skills` | `3a8517e09e` | MIT | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `algorithmic-art` | `generative-art` | `anthropics-skills` | `e4bb5d960d` | Apache-2.0 | p5.js | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `canvas-design` | `art-direction` | `anthropics-skills` | `e4bb5d960d` | Apache-2.0 | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `frontend-design` | `art-direction` | `anthropics-skills` | `e4bb5d960d` | Apache-2.0 | None | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `webapp-testing` | `visual-qa` | `anthropics-skills` | `e4bb5d960d` | Apache-2.0 | playwright | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `blender-animation` | `creature-animation` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-asset-qa` | `visual-qa` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-character-rigging` | `rigging` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-core` | `blender-core` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-environment-kits` | `environment-3d` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-export-pipelines` | `asset-pipeline` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-game-optimization` | `asset-optimization` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-geometry-nodes` | `procedural-3d` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-hair-grooming` | `organic-modeling` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-lighting-lookdev` | `lighting-shader` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-pbr-materials` | `pbr-materials` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-pipeline-automation` | `asset-pipeline` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-rendering` | `cinematic-rendering` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-retopology-uv` | `organic-modeling` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-scene-setup` | `blender-modeling` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-sculpting` | `organic-modeling` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-texture-baking` | `pbr-materials` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-texturing` | `pbr-materials` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-time-of-day` | `lighting-shader` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-weather-fx` | `atmospheric-vfx` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `blender-workflow-recipes` | `asset-pipeline` | `blender-skills` | `15cebb2dc9` | MIT | blender>=5.2 | LOW | Antigravity OK (Blender 5.2+ needed to exec) | `INSTALLED_EXECUTION_BLOCKED_NO_BLENDER` |
| `gsap-core` | `motion-gsap` | `gsap-skills` | `aed9cfd327` | MIT | gsap | LOW | Antigravity Ready | `SMOKE_TESTED` |
| `gsap-frameworks` | `motion-gsap` | `gsap-skills` | `aed9cfd327` | MIT | gsap | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `gsap-performance` | `motion-gsap` | `gsap-skills` | `aed9cfd327` | MIT | gsap | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `gsap-plugins` | `motion-gsap` | `gsap-skills` | `aed9cfd327` | MIT | gsap | LOW | Antigravity Ready | `SMOKE_TESTED` |
| `gsap-react` | `motion-gsap` | `gsap-skills` | `aed9cfd327` | MIT | gsap, @gsap/react | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `gsap-scrolltrigger` | `motion-gsap` | `gsap-skills` | `aed9cfd327` | MIT | gsap | LOW | Antigravity Ready | `SMOKE_TESTED` |
| `gsap-timeline` | `motion-gsap` | `gsap-skills` | `aed9cfd327` | MIT | gsap | LOW | Antigravity Ready | `SMOKE_TESTED` |
| `gsap-utils` | `motion-gsap` | `gsap-skills` | `aed9cfd327` | MIT | gsap | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `creative-engineering` | `orchestrator` | `internal` | `workspace-` | Project-Internal | None | LOW | Antigravity Ready | `SMOKE_TESTED` |
| `threejs-accessibility` | `accessibility` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-animation` | `creature-animation` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-assets` | `asset-pipeline` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-debugging` | `visual-qa` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-deployment` | `asset-pipeline` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-geometry` | `threejs-core` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-html` | `threejs-core` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-interaction` | `product-interaction` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-lighting` | `lighting-shader` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `SMOKE_TESTED` |
| `threejs-materials` | `pbr-materials` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-particles` | `particles-vfx` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `SMOKE_TESTED` |
| `threejs-performance` | `performance` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-postprocessing` | `postprocessing` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-product-viewer` | `product-interaction` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-r3f` | `threejs-core` | `threejs-skills` | `84f9bcb4be` | MIT | three, @react-three/fiber | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-scene` | `threejs-core` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-shaders` | `lighting-shader` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-testing` | `visual-qa` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-web` | `threejs-core` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |
| `threejs-webgpu` | `lighting-shader` | `threejs-skills` | `84f9bcb4be` | MIT | three | LOW | Antigravity Ready | `INSTALLED_VALIDATED_STATIC` |

## 2. Excluded, Duplicate, Incompatible & Rejected Upstream Skills Summary

| Source Repo | Total Discovered | Installed | Excluded / Rejected / Duplicate | Key Decisions |
|---|---:|---:|---:|---|
| `MengTo/Skills` | 226 | 44 | 182 | Excluded `gsap` & `threejs` (DUPLICATE of official/dedicated packs) + 180 unrelated SaaS/video/voice/X-writing/ARPG skills |
| `greensock/gsap-skills` | 8 | 8 | 0 | All 8 official GSAP skills APPROVED |
| `EL4CTEO/blender-skills` | 28 | 21 | 7 | 21 core/production skills installed (runtime BLOCKED until Blender >= 5.2); 7 non-priority skills excluded (`addon-development`, `clothing`, `facial-shapekeys`, `hardsurface-modeling`, `simulation`, `stylized-npr`, `video-editing`) |
| `cesartevisual/threejs-skills` | 24 | 20 | 4 | 20 priority web/graphics skills installed; 4 excluded (`audio`, `physics`, `spatial-data`, `xr`) |
| `anthropics/skills` | 20 | 4 | 16 | Installed `frontend-design`, `canvas-design`, `algorithmic-art`, `webapp-testing` (Apache-2.0); Excluded `skill-creator` (DUPLICATE of global `write-a-skill` & Claude CLI scripts), REJECTED `claude-api`, excluded 14 office/admin skills |
| `skinnye/3d-web-pack` | 4 skills + 6 agents | 2 | 2 skills + 6 agents | Installed `optimize-3d-assets` & `add-postprocessing`; Excluded `scroll-3d-scene` (DUPLICATE); REJECTED `scaffold-3d-site` per policy; 6 Claude agents excluded as DUPLICATE/Claude-specific |
| `ahujasid/mcp-for-blender` | 0 (MCP Server + Addon) | 0 | N/A | AUDIT ONLY (`REVIEW REQUIRED`): not registered, safe mode + telemetry opt-out required in CESP-02 |
