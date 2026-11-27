# CESP Deduplication & Routing Specification

## 1. Authority & Deduplication Rules

To prevent contradictory instructions across 100 installed skills and global skills (`~/.gemini/config/skills/`):

| Domain | Primary Authority | Supplementary Skills | Deduplicated / Excluded |
|---|---|---|---|
| **GSAP Core, Timelines & ScrollTrigger** | Official `gsap-*` (`greensock/gsap-skills`) | `cinematic-gsap-lenis-motion-system`, `cinematic-scroll-storytelling`, `gsap-scrolltrigger-storytelling` | Excluded `MengTo/Skills` generic `gsap`, excluded `3d-web-pack` `scroll-3d-scene` |
| **Three.js Core API & Architecture** | Official Three.js docs + `threejs-*` (`cesartevisual/threejs-skills`) | MengTo specialized 3D material/VFX skills (`3d-metal-material`, `3d-sky-rays`, etc.) | Excluded `MengTo/Skills` generic `threejs`, excluded 6 Claude agents in `3d-web-pack` |
| **Post-Processing** | `threejs-postprocessing` (vanilla Three.js) | `add-postprocessing` (R3F `@react-three/postprocessing` stack) | Non-overlapping targets |
| **3D Asset Compression** | `optimize-3d-assets` (`gltf-transform` / Draco / KTX2) | `threejs-assets`, `blender-export-pipelines`, `blender-game-optimization` | Non-overlapping stages |
| **Blender Production** | `blender-core` + 20 `blender-*` specialists (`EL4CTEO/blender-skills`) | `build-rigged-game-assets` (web export contract) | 7 non-priority Blender skills excluded |
| **Visual Design & Art Direction** | Global `impeccable` + workspace `frontend-design` | `build-awwwards-quality-sites`, `design-first-ui-prompting`, `canvas-design` | Zero name collision with global skills |
| **Skill Authoring** | Existing global `write-a-skill` & plugin `workflow-skill-creator` | None needed | Excluded `anthropics/skills` `skill-creator` (duplicate + Claude CLI scripts) |
| **App Scaffolding** | Existing project architecture (`Lộc Xuân 2027`) | None | Rejected `3d-web-pack` `scaffold-3d-site` |

## 2. Progressive Disclosure Strategy
- Antigravity indexes only YAML `name` and `description` frontmatter on startup.
- `.agents/skills/creative-engineering/SKILL.md` acts as the lightweight top-level router.
- At execution time, the agent loads **only 1 to 3 matching specialist skills** plus only the linked reference files required for the active stage — never dumping all 100 skills into context.

## 3. Domain-to-Skill Routing Matrix
See canonical router reference at `.agents/skills/creative-engineering/references/routing-matrix.md`.
