# LX-V2-PRE — Preflight & Missing Tooling Probes Report (v2.3.0)

- **ID / prompt version**: `LX-V2-PRE` / `2.3.0`
- **Status**: `PASS`
- **Base SHA / HEAD SHA**: `c30da9c9cd44d0230205bb0721dd74f69a858fb7` (synced via `--ff-only`, local deletion `D asset/raw.zip` preserved untouched)
- **Skills read & applied**:
  - `.agents/skills/creative-engineering/SKILL.md` (orchestrator routing & progressive disclosure)
  - `.agents/skills/blender-core/SKILL.md` (Blender 5.3 API rules, Data API, node lookup by type, Cycles/EEVEE enums)
  - Auto-recognition: **CONFIRMED** (CESP 100 skills inherited from `e723377` without reinstalling or re-auditing MIT notices).
- **Tools verified**:
  - Node.js `v24.11.0`, npm `11.6.1`, Python `3.14.0`, Three.js `0.172.0`
  - Blender `5.3.0` (build hash `02f0899d78e3`, `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`) — inherited PATH/CLI/embedded `bpy`/background PASS (`LX_BLENDER_READY 5.3.0`); MCP kept OFF per policy.
  - Host GPU/CPU: `Intel(R) UHD Graphics 620` (1 GB VRAM, Driver `26.20.100.7926`) + `Intel Core i5-8265U CPU @ 1.60GHz`.
- **Missing tooling probes executed (staging `.staging/lx-v2-probe/`)**:
  1. **GPU compatibility**: `CYCLES` GPU backends (`CUDA`, `OPTIX`, `HIP`, `ONEAPI`) report CPU-only (`i5-8265U`); available engines: `BLENDER_EEVEE`, `CYCLES`, `BLENDER_WORKBENCH`.
  2. **Local rendering (320×240 transparent PNG)**:
     - `CYCLES` (CPU, 16 samples + OpenImageDenoise): **PASS** (`1.642s`, `56,147 bytes`, `.staging/lx-v2-probe/out/probe_cycles_cpu.png`).
     - `BLENDER_EEVEE` (Intel UHD 620 OpenGL): **PASS** (`41.849s`, `54,596 bytes`, `.staging/lx-v2-probe/out/probe_eevee.png`).
     - **Decision**: Use `CYCLES` CPU + OpenImageDenoise as canonical local renderer & preview engine (25× faster than EEVEE on UHD 620, superior PBR/glass/AO lighting).
  3. **Texture baking (Cycles CPU, 256×256, 8 samples)**:
     - `DIFFUSE` (COLOR, sRGB): **PASS** (`0.494s`, `82,617 bytes`, std `0.1679`).
     - `NORMAL` (Non-Color, procedural bump): **PASS** (`0.516s`, `151,392 bytes`, std `0.2418`).
     - `AO` (Non-Color): **PASS** (`0.559s`, `37,515 bytes`, std `0.1464`).
  4. **GLB export/import round-trip**:
     - Export GLB: **PASS** (`5.141s`, `46,696 bytes`).
     - Clean-scene GLB import: **PASS** (`0.401s`, 1 mesh, 1152 verts, 576 polys, 1 UV layer, 1 material, 1 embedded image).
- **App scripts verified**:
  - `npm run typecheck` -> exit `0`
  - `npm run build` -> exit `0` (`4.96s`, 125 modules, `dist/assets/index-*.js` 370.78 kB / 116.87 kB gz, `three-*.js` 518.55 kB / 130.14 kB gz).
- **Paid services / external APIs**: None invoked ($0).
- **Confirmed Asset Route**: Local Blender 5.3.0 CLI + embedded `bpy` (modeling, UV, Cycles CPU baking, rigging, keyframe animation, studio Cycles preview renders, GLB export) + existing Three.js r172 + `SeasonalExperienceEngine` + Canvas/CSS.
- **Next ID**: `LX-V2-00`
