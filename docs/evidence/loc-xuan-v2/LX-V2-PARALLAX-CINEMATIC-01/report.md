# LX-V2-PARALLAX-01 + CINEMATIC-01 — Verification Report (HANDOFF-04 Stage E)

- **Status**: `PARALLAX_CINEMATIC_01_PASS`
- **Worktree / Branch**: `handoff-04-259` (direct-main push after Stage D `97d6b3525c2bb267e9c4d13c881314e1d6089de8`)

## 1. Coordinated Single-Owner Parallax & Native Reversible Scroll Implemented

1. **Physically Coherent Single-Owner Parallax (`ParallaxController.ts`, `HeroSceneAnchors.ts`, `HeroLandscapePass.ts`, `HeroCreatureStage.tsx`, `HeroScene.tsx`)**:
   - Unified the sign convention between the 3D `PerspectiveCamera` (`HeroLandscapePass`) and foreground DOM depth groups (`ParallaxController`): moving the pointer RIGHT (`+X`) trucks the camera gently RIGHT (`+0.58`), shifting mid/near planes coherently LEFT (`pavilionRoof`, `giftBox+bronzePlinth`, `goatGround`, `lanterns`, `foregroundClouds`, `foregroundBlossoms`) while distant horizon (`sunHorizon`) subtly counters (`+1.8px`).
   - Bounded pointer offsets strictly to contract tiers (`far +2..3px`, `mid -5..-8px`, `near -15..-22px`), applied strictly differential cloud offsets inside `giftWrapRef` (eliminating double-transform between Gift Box, Bronze Drum, and clouds), kept commercial H1/CTA locked at `0.00px`, and added `document mouseleave` + `window blur` listeners so pointer displacement always damps smoothly back to neutral.
   - Included `camPos.z` in `HeroCreatureStage` anchor cache signature so projected `pavilionRoof` and `goatGround` hooves stay strictly locked (`0.00px` drift) across BOTH pointer motion and scroll dolly.
2. **Reversible Native Scroll Narrative (`HeroSceneAnchors.ts`, `HeroLandscapePass.ts`, `ScrollController.ts`, `ScrollUnboxingSection.tsx`)**:
   - Added gentle reversible camera glide (`pos.y +0.52`, `pos.z -1.10`, `target.y -0.28`) on native Hero scroll exit without hijacking `wheel`/`touchmove` or trapping scroll; Chapter 04 Unboxing advances smoothly with scroll (`0% -> 62% -> 100%`) and reverses cleanly (`100% -> 0%`), while manual slider / `"Mở hộp ngay lập tức"` locks ownership and is never overwritten by subsequent scroll.
   - Reduced motion (`prefers-reduced-motion: reduce`) immediately renders resting final art at `0px` parallax with direct section navigation. Mobile (`390×844`) retains lightweight native portrait scroll with `0px` horizontal overflow (explicitly not claiming desktop takeoff on mobile).

## 2. Measured Chrome CDP Verification Results (`qa-stage-e-summary.json`)

| Check | Result | Measured Details |
|---|---|---|
| TypeScript & QA Build | **PASS** | `tsc --noEmit` + `vite build` (`0` errors) |
| Real Natural Playback (`> 30s` Wall Clock, No `seek`) | **PASS** | Ran `30.0s` continuous live samples (`14` captures), safely settled to `AMBIENT` (never 80s drag on SwiftShader), `naturalNoReplay: true` |
| Pointer Center + 4 Corners Sign & Monotonic Depth (`balanced`) | **PASS** | Bottom-right (`+X`): `sunHorizon +1.8px`, `pavilionRoof -4.1px`, `giftBox -5.30px`, `goatGround -7.2px`, `lanternL -9.93px`, `blossomTL -14.57px` (`signCoherent: true`, `monotonicDepth: true`) |
| Grounded Goat Hoof & H1 Stability | **PASS** | `hoofSlipMaxPx = 0.00px` across all 4 corners + center + return; `h1Left = 142.5px` (`0.00px` shift) |
| Damped Return to Neutral | **PASS** | After `mouseleave`: `blossomTL -14.57 -> +0.84px`, `lanternL -9.93 -> +0.58px`, `gift -5.30 -> +0.31px` (`dampedReturned: true`) |
| Native Reversible Scroll & Manual Unboxing Lock | **PASS** | `0 -> 750 -> 2100 -> 3200 (62%) -> 4600 (100%) -> 2100 (0%) -> 0`; manual lock stayed `100% -> 100%` across `+320px` scroll |
| Reduced Motion & Mobile `390×844` | **PASS** | Reduced motion `0px` parallax across all layers; Mobile `scrollDownReached: true`, `returnedToTop: true`, `overflowX: 0` |
| Console / Runtime Errors | **PASS** | `0` errors |

## 3. Evidence Artifacts

- `docs/evidence/loc-xuan-v2/LX-V2-PARALLAX-CINEMATIC-01/sheet-parallax-cinematic.png` — 4-panel visual proof (`Pointer Top-Left`, `Pointer Center`, `Pointer Bottom-Right`, `Scroll Returned + Reduced Motion`)
- `docs/evidence/loc-xuan-v2/LX-V2-PARALLAX-CINEMATIC-01/qa-stage-e-summary.json` — Raw corner, damped-return, 30s natural playback, scroll-narrative, and mobile metrics
