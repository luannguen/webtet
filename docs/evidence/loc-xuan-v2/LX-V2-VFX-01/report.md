# LX-V2-VFX-01 — Verification Report (HANDOFF-04 Stage D)

- **Status**: `VFX_01_PASS`
- **Worktree / Branch**: `handoff-04-259` (direct-main push after Stage C `04c027dad00b1b6449f19752c8b58c1397f8a285`)

## 1. Restrained Long Phụng Nghênh Xuân VFX Implemented (0 Extra Timeline / 0 Extra rAF / 0 Bloom Pipeline)

1. **Shared Live Entrance & VFX Bridge (`HeroCreatureStage.tsx`, `HeroScene.tsx`, `BirdsAndPetalsLayer.tsx`, `HeroLandscapePass.ts`)**:
   - Reused the exact existing `EntranceChoreographyController` state (`EntranceSnapshot`) and single `SeasonalExperienceEngine` rAF loop via zero-allocation ref callback `onEntranceFrame` (zero second timeline, zero extra rAF, zero React state per frame).
2. **One-Shot `0..8s` Entrance FX (Strictly `state === 'INTRO'`, NEVER Replays on `30s` Loop Wrap)**:
   - **Dragon Ground Emergence (`0.15..2.80s`)**: Localized soft golden mist & `12/7/4` (`high/balanced/low`) seeded rising dust motes around `anchors.points.groundLaunch`, plus subtle cloud-parting displacement (`<= 0.92` world unit smooth `sin(u * PI)` envelope) on the foreground launch cloud in `HeroLandscapePass.ts` — cleanly clear of left H1/CTA, Gift Box, and Goat.
   - **Phoenix Rooftop Takeoff (`1.90..3.85s`)**: Localized warm wing-gust puff & `10/6/3` (`high/balanced/low`) seeded amber-crimson feather sparks above `anchors.points.pavilionRoof` synchronized with Phoenix takeoff wingbeats (respecting Phoenix's safe rig bounds, no synthetic perched pose claim).
3. **Ambient `30s` Bounded FX (Separate Seamless Reversible Envelope)**:
   - Restrained golden sheen sweeps on Dragon scales (`DragonWebGLOverlay`) & Phoenix feathers (`PhoenixWebGLOverlay`), localized Reunion sky convergence arc (`reunionArcRef`), alpha-masked Bronze Drum metallic relief sweep (`BronzeDrumArtifact.tsx`), and sparse sparkles (`BirdsAndPetalsLayer.tsx`) whose periods (`7.5s, 10.0s, 15.0s`) divide `30.0s` evenly and step on `timeline.cycleTime` (`0..30s`) so `29.9s -> 30.0s` has zero seam jump.
   - Quality-tier budgeting drops sparkles on `low` and disables all transient VFX on `static`, `prefers-reduced-motion`, or `layers.vfx === false` while keeping 100% of artwork intact.

## 2. Measured Verification Results (`qa-stage-d-summary.json`)

| Check | Result | Measured Details |
|---|---|---|
| TypeScript & QA Build | **PASS** | `tsc --noEmit` + `vite build` (`0` errors) |
| Chrome CDP Lifecycle QA (`qa_stage_d_cdp.mjs`) | **PASS** | `VFX_01_CDP_PASS` (`0` console/runtime errors, `27` WebGL draws unchanged — `+0` WebGL draw calls!) |
| One-Shot Dragon Emergence (`t=0.8s`) | **PASS** | `state = "INTRO"`, `dragonEmergenceVfxWeight = 0.697`, `phoenixTakeoffVfxWeight = 0` |
| One-Shot Phoenix Takeoff (`t=2.6s`) | **PASS** | `state = "INTRO"`, `phoenixTakeoffVfxWeight = 0.903`, `dragonEmergenceVfxWeight = 0.235` |
| Zero Replay Across `30s` Loop Wrap (`29.9s -> 30.0s -> 31.0s`) | **PASS** | `state = "AMBIENT"`, `playCount = 1`, `dragonEmergenceVfxWeight = 0`, `phoenixTakeoffVfxWeight = 0` |
| Ambient Seam Continuity (`29.9s` vs `30.0s`) | **PASS** | Pixel diff `RMSE = 3.83 / 255` (zero pop or lighting burst) |
| VFX Layer OFF (`t=20.0s`) | **PASS** | Transient VFX hidden cleanly; Dragon, Phoenix, Goat, Landscape & Gift Box retained 100% |

## 3. Evidence Artifacts

- `docs/evidence/loc-xuan-v2/LX-V2-VFX-01/sheet-vfx-01-lifecycle.png` — 6-panel visual contact sheet (`Intro 0.8s`, `Intro 2.6s`, `Ambient 20.0s Reunion`, `Pre-Wrap 29.9s`, `Post-Wrap 30.0s`, `VFX OFF 20.0s`)
- `docs/evidence/loc-xuan-v2/LX-V2-VFX-01/qa-stage-d-summary.json` — Raw telemetry across `0.8 / 2.6 / 8.0 / 15.0 / 20.0 / 29.9 / 30.0 / 31.0s`
