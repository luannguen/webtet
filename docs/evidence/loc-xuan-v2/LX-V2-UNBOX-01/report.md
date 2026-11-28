# LX-V2-UNBOX-01 — Continuous Reversible Cinematic Unboxing Report (v2.6.0)

- **Status**: **`UNBOX_01_PASS`** (`UNBOX_01_UNIT_PASS` + `UNBOX_01_CDP_PASS`, `0` console/page/runtime errors)
- **Visual & Animated Evidence**:
  - [sheet-unbox-continuous-sequence.webp](./sheet-unbox-continuous-sequence.webp) (`236 KB`) — Hero Continuous `0% / 25% / 50% / 75% / 100%` + Reverse `50%` + Matched On-Demand Live 3D GLB (`0%` & `100%`)
  - [sheet-unbox-viewports-and-ch4.webp](./sheet-unbox-viewports-and-ch4.webp) (`160 KB`) — Opened Hero across `1920/1440/1280/1024` + Mobile `390/430` + Chapter 04 Live 3D `Ngọc Bích (8)` & `Trầm Hương (12)`
  - [unboxing-hero-open-close.gif](./unboxing-hero-open-close.gif) — Real-app 18-frame continuous reversible Hero opening & closing animation
  - [qa-stage-c-unbox.json](./qa-stage-c-unbox.json)

---

## 1. Architecture Delivered (Single Engine, Zero Separate rAF, Zero Preload Leak)

1. **Continuous Reversible State Machine (`animation/product/GiftUnboxingStateMachine.ts`)**:
   - Replaced hard discontinuous jumps (`0 → 0.65 → 1`, `1 → 0`) with cubic ease-in-out continuous reversible progress `0.0..1.0` (`1.35s` open / `0.95s` close), stepped exclusively inside **`seasonalEngine.subscribeFrame(...)`** (ZERO extra `requestAnimationFrame` loop!).
   - Separated semantic state subscriptions (`Closed | HoverArmed | Opening | Opened | Closing`) from high-frequency visual progress subscriptions (`subscribeVisualProgress`) — ZERO 60fps React re-renders!
   - Exported `evaluateUnboxingChoreography(p)` synchronizing:
     - `claspRelease` (`0.00..0.18`, `BrassClaspLatch` unlatching `0 → -42°`),
     - `lidOpenNorm` (`0.10..0.90`, `BoxLidHinge` opening `0 → -96°`),
     - `seamWarmGlow` (`0.14..0.78`),
     - `cameraElevate` (`0.08..0.94`, box base anchored at `Y=0`),
     - `trayHighlight` (`0.45..1.00`), and `stripFrameFloat` (`0..11`).
2. **Interaction Ownership & Modal Precedence Fixes**:
   - **Hover-open click locks open**: Clicking the box while hover-opening/hover-open locks `isLockedOpen = true` instead of unexpectedly closing; leaving pointer while locked keeps the box open. Clicking again when already locked closes smoothly & sets `suppressHoverUntilLeave = true` until pointer leaves.
   - **Capture-phase Escape precedence (`useUnboxingExperience.ts` + `OrderLetterDialog.tsx`)**: Pressing `Escape` while `OrderLetterDialog` (`<dialog open>`) is open closes ONLY the dialog while preserving the opened Gift Box (`firstEscapeClosesOnlyDialog: true`); a second `Escape` closes the Gift Box cleanly.
   - **Reduced Motion / Static Mode**: Snaps cleanly and stably between `0` and `1` with zero forced animation.
3. **Same-Model Continuous Strip + Single Active On-Demand 3D Viewer**:
   - `ContinuousUnboxStripView.tsx`: Displays matched `studio-closed-{id}.webp` at `0%`, lazily loads `unbox-strip-{id}.webp` (`182–222 KB`, 12 frames) strictly on hover/click/scroll approach, cross-interpolates smoothly across frames `0..11` without extra `<canvas>` or WebGL context, and displays full-res `opened-{id}.webp` at `100%`.
   - `GiftBox3DCanvas.tsx`: Removed independent `requestAnimationFrame` loop, removed initial double GLB load bug, removed competing double exponential damping on `openProgress`, wired `BrassClaspLatch`, `BoxLidHinge`, damped pendulum `JadeConicalCharm`, `getQualityRenderScale`, stale-load GPU disposal, and `webglcontextlost` recovery.
   - `productViewerCoordinator.ts` + `ScrollUnboxingSection.tsx`: Enforces at most `1` active product WebGL canvas across Hero and Chapter 04; Chapter 04 is strictly gated behind `IntersectionObserver` (`rootMargin: '220px'`) eliminating the Stage A initial offscreen GLB/WebGL leak (`initialGlbCount: 0`, `initialProductWebGL: 0`).
4. **Non-Obscuring Hero Inspection Drawer (`InteractiveGiftShowcase.tsx`)**:
   - Repositioned compact specialty inspection drawer strictly **beside** the opened gift box on desktop (`0.0%` coverage across `1920×1080`, `1440×900`, `1280×800`, `1024×768`; `0.00px` H1/CTA/base shift; `0px` horizontal overflow on desktop & mobile `390×844` / `430×932`).

---

## 2. Verification Summary
- **Unit Suites**: `8/8` PASS (`DRAGON`, `PHOENIX`, `GOAT`, `ENTRANCE`, `ORDER_SERVICE`, `RENDER_BUDGET`, `WIND_FIELD`, **`UNBOX_01_UNIT_PASS`**).
- **Chrome CDP (`qa-stage-c-unbox.json`)**: `UNBOX_01_CDP_PASS` (`initialGlbCount: 0`, `initialStripCount: 0`, `initialProductWebGL: 0`, `hoverClickLocksOpen: true`, `firstEscapeClosesOnlyDialog: true`, `h1DeltaY: 0`, `ctaDeltaY: 0`, `trayCoversStagePct: 0%` at all viewports, `hero3dReady: true`, `afterProductContextLoss.stripFallbackVisible: true`, Chapter 04 manual `78%` lock preserved across scroll + `OrderLetterDialog`, exact `6/8/10/12` items across all 4 editions, `0` errors).
