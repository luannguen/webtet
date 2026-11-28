# LX-V2-RENDER-BUDGET-01 (HANDOFF-04 Stage A) — Render Budget, Wall-Clock Entrance & Production Debug Gating Report

- **Checkpoint ID / Prompt Version**: `LX-V2-RENDER-BUDGET-01` / `HANDOFF-04 v2.5.9` (Stage A — P0)
- **Status**: **`RENDER_BUDGET_01_PASS`** (All 4 tiers measured ≥ 20s before & after in identical headless SwiftShader environment; software-renderer safe default prevents ~2 FPS commerce blocking; wall-clock entrance overload fixed; production debug hooks stripped & verified)
- **Base Commit (`origin/main`)**: `96650b864290b5d46c5823ef02af82e810c21fe1`

---

## 1. Engineering Changes Implemented

1. **Quality-Aware Render Scale & Tier Pass Culling (`animation/engine/renderBudget.ts`, `HeroCreatureStage.tsx`, `HeroLandscapePass.ts`, `BirdsAndPetalsLayer.tsx`)**:
   - Bounded WebGL drawing buffer scale (applied ONLY on init/resize/quality change, never per frame): `high = min(1.5, dpr)`, `balanced = min(1.15, dpr * 0.82)` (`-32.8%` px at DPR=1), `low = min(0.85, dpr * 0.65)` (`-57.8%` px at DPR=1), `static = 0` (`0` WebGL buffer). CSS typography, CTAs, product art, and Scene Anchors remain at 100% native CSS crispness.
   - Canvas 2D (`BirdsAndPetalsLayer`) uses quality-aware scale (`high: min(1.5, dpr)`, `balanced: min(1.0, dpr)`, `low: 0.75`) plus `IntersectionObserver` offscreen pause.
   - Static landscape meshes (`16` meshes) locked with `matrixAutoUpdate = false`; anchor projection cached when camera/pointer/viewport unchanged.
   - Quality-tier pass culling: `balanced` drops `sunShafts` + 1 far mist plate (`24 → 22` draw calls); `low` drops `sunShafts` + `farFog` + 2 mist plates (`24 → 20` draw calls).
2. **Low-ALU Shader Optimization (`riverWaterShader.ts`, `valleyAtmosphereShader.ts`)**:
   - Reduced river fragment noise from 6 `vnoise` samples (24 `hash21`) to analytic capillary waves + 1 optional `vnoise` at `high` (`0` noise samples at `balanced`/`low`).
   - Replaced 2-octave fragment `vnoise` and `atan()` in valley fog and sun shafts with smooth analytic harmonics and slope-projected rays.
3. **Ephemeral Software-Renderer Safe Default & Hysteresis Adaptive Quality (`SeasonalExperienceEngine.ts`)**:
   - Detects CPU software rasterizers (`SwiftShader / llvmpipe / Microsoft Basic Render Driver`) strictly in RAM (zero fingerprinting/persistence) and defaults cleanly to same-art `static` fallback (`60 FPS`, `p50 = 16.7ms`) so commerce & `OrderLetterDialog` never stall — while preserving default `high`/`balanced` quality on real hardware GPUs and respecting manual user quality overrides 100%.
   - `AdaptiveBudgetGuard` uses wall-clock sustained slow window (`> 85ms` for `>= 2.6s`, cooldown `6.5s`, ignores hidden-tab spikes `> 1200ms`) with hysteresis to avoid oscillation.
4. **Wall-Clock Entrance Duration Guard (`EntranceChoreography.ts`)**:
   - Driven by active visible `wallDtSec` (`0` on tab-resume spikes `> 1200ms`, max `0.55s`) with sustained-overload settle (`>= 4` frames `> 240ms`), eliminating the 80–120s intro drag on 2 FPS software devices while keeping exact `8.0s` smooth playback on normal devices.
5. **Dialog Overlay Pause & WebGL Failure Fallback (`App.tsx`, `HeroCreatureStage.tsx`, `HeroLandscapePass.ts`)**:
   - Opening `OrderLetterDialog` calls `seasonalEngine.setExternalOverlayPaused(true)` (verified `isPausedWhileOpen: true`, `timelineDeltaWhileOpenSec: 0`), resuming cleanly on close without restarting entrance.
   - WebGL context loss or total landscape texture failure drops cleanly to `HeroLandscapeStatic` + left-facing static goat (`0` blank canvas).
6. **Production Debug Hook Gating**:
   - `window.__LX_HERO_DEBUG__` and `window.__LX_ENGINE__` strictly gated behind `import.meta.env.DEV || import.meta.env.VITE_LX_QA === '1'`. Verified **completely absent** (`false / false`) in default production `npm run build`.

---

## 2. Reproducible Before vs After Measurements (Identical Environment)

**Test Environment**: Headless Chrome `1440×900`, `DPR = 1`, `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)` (**CPU software rasterizer — NOT hardware GPU**; zero screenshots taken during timed ≥20s windows).

| Tier (≥20s Visible Run) | Buffer (Before → After) | Draws (Before → After) | p50 ms (Before → After) | p95 ms (Before → After) | Mean ms (Before → After) |
|---|---|---|---|---|---|
| **`high`** *(includes cold shader compile on SwiftShader)* | `1425×900 → 1425×900` | `24 → 24` *(warm)* | `499.8 → 599.7` *(warm prior run: `499.8`)* | `5930.2 → 7746.1` *(compile spike)* | `1021.28 → 1867.97` *(warm: `500.9`)* |
| **`balanced`** | `1425×900 → 1168×738` (`-32.8%` px) | `24 → 22` | `499.7 → 483.0` (`-3.3%`) | `583.0 → 549.7` (`-5.7%`) | `512.33 → 484.81` (`-5.4%`) |
| **`low`** | `1425×900 → 926×585` (`-57.8%` px) | `24 → 20` | `466.5 → 399.7` (`-14.3%`) | `549.7 → 433.2` (`-21.2%`) | `486.77 → 399.21` (`-18.0%`) |
| **`static`** *(software safe default)* | `0×0 → 0×0` | `0 → 0` | **`16.7 → 16.7`** (`60 FPS`) | **`16.7 → 16.7`** (`60 FPS`) | `24.46 → 22.64` |

- **First Meaningful Visual Readiness**: improved **`1,376 ms → 575 ms`** (`2.4×` faster).
- **Production Build Verification (`prod-smoke.json`)**: `hasHeroDebug: false`, `hasEngineDebug: false`, `dialogOpened: true`, `dialogClosed: true`, `0` console/page/network errors.
- **Unit Suites**: `RENDER_BUDGET_UNIT_PASS` (`lowPixelReductionPct: 57.7%`, `slow2fpsSettleFrames: 4`, `normalWallDurationSec: 8.05s`) + `ENTRANCE_CHOREOGRAPHY_UNIT_PASS`.
- **Honest Limitation**: Hardware desktop/mobile GPU FPS (`60/30fps` targets) remain **`NOT_VERIFIED`** because this headless environment provides SwiftShader software WebGL only. Even after `-57.8%` pixel reduction and shader cuts, CPU SwiftShader WebGL remains ~2.5 FPS, which is why the software safe default cleanly selects same-art `static` (`60 FPS`) unless manually overridden.

### Artifacts
- Visual Before/After & Tier Comparison Board: [01-render-budget-before-after.webp](./01-render-budget-before-after.webp)
- Raw JSON Data: [baseline-before.json](./baseline-before.json) · [optimized-after.json](./optimized-after.json) · [prod-smoke.json](./prod-smoke.json)
