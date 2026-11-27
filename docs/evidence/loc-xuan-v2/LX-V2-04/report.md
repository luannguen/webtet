# LX-V2-04 — Environment Motion, Hierarchical Blossoms, Articulated Lanterns & Light Spill, VFX (v2.3.0)

- **ID / prompt version**: `LX-V2-04` / `2.3.0`
- **Status**: `PASS` (technical + visual verification passed; owner aesthetic review tracked separately)
- **Base SHA**: `c30da9c9cd44d0230205bb0721dd74f69a858fb7`
- **Skills read & applied**:
  - `.agents/skills/ambient-section-particles/SKILL.md`
  - `.agents/skills/3d-sky-rays/SKILL.md`
  - `.agents/skills/atmosphere-background/SKILL.md`
- **Code & Asset Changes**:
  - Upgraded `animation/environment/BotanicalAndLanternMotion.ts` with shared spring wind gust field, hierarchical main-branch / phase-lagged twig / phase-lagged flower-cluster sway, pendulum lantern swing, 240ms phase-lagged silk tassel swing, warm breathing glow, and crepuscular sky-ray tilt.
  - Created `src/ui/scene/SwayingBlossomBranch.tsx` (strictly separates outer parallax transform from inner main-branch, clipped lagged twig, and lagged blossom cluster rotations).
  - Created `src/ui/scene/PalaceLanternRig.tsx` using tightly cropped Blender Cycles `palace-lantern-body.webp` (`244×444`) and `palace-lantern-tassel.webp` (`51×176`) attached cleanly at the top tassel knot (`transformOrigin: 50% 0%`), circular non-clipping warm aura (`220×220px`), and coordinate-tracked background **Light Spill** halos (`leftSpillRef`, `rightSpillRef`) casting warm candle glow directly onto crimson lacquer & blossoms as lanterns swing.
  - Replaced V1 flat SVG drum in `src/ui/scene/BronzeDrumArtifact.tsx` with sculpted Blender layered plates (`drum-core`, `drum-lac-ring`, `drum-outer-ring`) + counter-clockwise outer ring rotation + metallic glint sweep.
  - Replaced V1 SVG landscape in `src/ui/scene/HeroScene.tsx` with 3 separated sculpted Sơn Thủy mountain & glowing Đình Làng layers, full-bleed radially masked crepuscular sky rays (zero rectangular edge seam across mobile/tablet/desktop), sculpted volumetric auspicious clouds, and restrained pooled petals, dust motes, and subtle golden sparkles (`BirdsAndPetalsLayer.tsx`).
- **Verification & Visual Evidence**:
  - Verified in `.staging/lx-v2/v2-qa-final/desktop-1440-hero-live.png`, `desktop-1920-hero.png`, `tablet-768-hero.png`, `mobile-390-hero.png`: zero tassel disconnect, zero sky-ray seam, warm crimson-gold lantern light spill on background, sculpted bronze drum relief & 3-tier mountain depth.
- **Next ID**: `LX-V2-05`
