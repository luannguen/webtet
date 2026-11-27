# LX-V2-03 — Creature Runtime Motion & WebGL Choreography (v2.3.0)

- **ID / prompt version**: `LX-V2-03` / `2.3.0`
- **Status**: `PASS` (technical + multi-timestamp browser verification passed; owner aesthetic review tracked separately)
- **Base SHA**: `c30da9c9cd44d0230205bb0721dd74f69a858fb7`
- **Skills read & applied**:
  - `.agents/skills/threejs-animation/SKILL.md`
  - `.agents/skills/threejs-lighting/SKILL.md`
  - `.agents/skills/add-mouse-driven-orbit/SKILL.md`
- **Code & Architecture Changes**:
  - Created `src/ui/scene/HeroCreatureStage.tsx` (lazy-loaded via `React.lazy()` in `HeroScene.tsx` so FCP paints immediately with Cycles posters without waiting for `three.js`).
  - Deleted obsolete V1 `src/ui/scene/VietnameseDragonLayer.tsx` (Canvas ellipse/slinky dragon) and `src/ui/scene/PhoenixDanceLayer.tsx` (clipped 2D PNG wings).
  - Upgraded `src/ui/scene/BirdsAndPetalsLayer.tsx` to render the Blender 8-frame `swallow-atlas.webp` sprite sheet on smooth flight arcs with explicit mobile/desktop commercial copy safe-zone guard.
  - Single shared WebGL context for both `vietnamese-dragon.glb` (`Dragon_SerpentineFlight`) and `vietnamese-phoenix.glb` (`Phoenix_FeatherDance`), driven strictly by the unified `seasonalEngine.subscribeFrame` clock (zero extra `requestAnimationFrame` loops), with `IntersectionObserver` offscreen pause, DPR cap `<= 1.5`, PMREM `RoomEnvironment` (`sigmaRadians = 0.04`, zero console warnings), and Cycles poster fallback on `static` / `prefers-reduced-motion` / WebGL error.
- **Verification & Visual Evidence**:
  - Multi-timestamp deterministic seek verified via `window.__LX_ENGINE__.seek(t)` at `0s, 3s, 8s, 13s, 17s, 22s, 25s, 29.9s` (`desktop-1440-hero-t0s.png`, `t8s`, `t17s`, `t22s`, `t29_9s` in `.staging/lx-v2/v2-qa-final/`).
  - Confirmed zero clipping under top navbar (`headerBottom = 72px`, `h1Top = 156px`), zero overlap of left commercial headline/CTA safe zone, cloud occlusion behind dragon coil, seamless 30s loop wrap, and clean Cycles poster fallback under `prefers-reduced-motion: reduce` (`desktop-1440-reduced-motion.png`).
- **Next ID**: `LX-V2-04`
