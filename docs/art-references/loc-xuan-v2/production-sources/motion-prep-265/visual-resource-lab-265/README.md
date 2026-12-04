# Visual resource lab — ART-14 candidate / PRODUCTION HOLD

Run from repository root: `npm ci`, then `npm run dev`. Open `/docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/index.html` in the local Vite server.

This lab is strictly preparation & visual verification (`docs/` only) — it does **not** alter production runtime (`src/`, `animation/`, `asset/`), does **not** add a second production clock, and does **not** trigger deployment or HANDOFF-07.

## Historical PREP-265 capabilities (not verification of ART-09–14 changes)
- Reuses `HeroLandscapePass`, `HeroSceneAnchors`, `TimelineController`, `river-occlusion-reference.mjs`, `phoenix-ankle-clearance.glb` (34 tracks, `Phoenix_Takeoff_Full_Candidate`), 3 named PBR plumage material sets, Dragon 22-node calibrated rig (`dragonRigData.ts`) with secondary motion on mane/limbs/whiskers, and 32-frame layered swallow atlas (`swallow-layered-cycle-32.webp`).
- Supports `1.0×`, `0.5×`, and `0.25×` playback speeds, `0–12s` timeline with quick-jump buttons (`0`, `0.65`, `1.45`, `1.5`, `2`, `4.5`, `8`, `10.5s`) verifying continuous C1 intro-to-ambient handoff for Dragon, Phoenix, and Swallows.
- Provides 4 close-up inspection views (`side`, `underside`, `rear`, `talons`) plus dedicated roof & rear-claw (`Toe4.L`/`Toe4.R`) zoom inside the live 3D Đình Làng scene (baseline camera offset bug fixed).
- Projects the actual 3D river surface (`worldAtUV`/`shorelineMask`) through the live camera (cached per viewport/camera preset for 60 fps) to exclude ornamental foreground clouds from the river across all 4 camera presets (`center`, `left`, `right`, `elevated`), with optional QA mask debug overlay and A/B comparison between `PREP-265 Master`, `Painterly 264 (Ref)`, and `Cloud OFF`.
- Preserves reduced motion, mobile budget (`36` draw calls, `60.0 fps`), and WebGL context-loss fallback with `0` console/page/network errors.

## Evidence & Honest Gate
See `docs/evidence/loc-xuan-v2/LX-V2-PREP-265-VERIFY/report.md` (screenshots, close-ups, 4 cameras, mobile, sub-labs, and real `1.0×` / `0.25×` WebM motion videos) for the exact per-resource **PASS / HOLD** matrix and remaining P0 art/geometry blockers before production runtime integration.

## ART-14 candidate
Open `?scene=cinematic266&quality=auto&t=0` after the lab path. The current candidate includes ART-09E through ART-13 and remains unverified on WebGL. See `../art14-handoff-266/README.md`. The earlier browser evidence is historical only; do not reuse its FPS or PASS status for the current candidate.
