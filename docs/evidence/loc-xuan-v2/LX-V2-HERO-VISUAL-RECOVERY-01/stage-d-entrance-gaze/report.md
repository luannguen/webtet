# LX-V2-HERO-VISUAL-RECOVERY-01 — Stage D Report (`ENTRANCE-02` + `GAZE-02`)

- **ID / Prompt Version**: `LX-V2-HERO-VISUAL-RECOVERY-01` Stage D / `2.6.3`
- **Status**: `STAGE_D_TECH_PASS` *(Natural fresh-load entrance playback on clean production build verified without scripted `seek`; Goat gaze & `0.000px` hoof lock verified; explicit user replay button & `>30s` non-repeat verified — proceeding to Stage E `VISUAL-DEMO-QA-01`)*
- **Base SHA**: `f99b2017bae1447ffb8958ac5599d060a50cd1d1` (Stage C)
- **Tools Actually Used**: TypeScript `tsc`, Vite `6.4.6`, Node `24.11.0`, Chrome Headless CDP (`Page.startScreencast` real-time compositor capture on clean prod `dist/`), Python `Pillow`. Zero new rAF loops, zero production debug seek, zero `HANDOFF-07` work.

---

## 1. Root Cause Found & Fixed (Cold Fresh-Load Entrance Skip)

- **Measured Root Cause**: On a first-ever cold desktop browser visit (empty GPU shader cache), compiling the 7 WebGL shaders + decoding landscape/creature textures took up to `~6.72s` wall time. The previous `LATE_READY_CUTOFF_SEC = 2.4` in `animation/engine/EntranceChoreography.ts` prematurely tripped `skipReason: "late-readiness-cutoff"` (`playCount: 0`) before textures were ready. Additionally, `HeroScene.tsx` rendered static sky-zenith Dragon/Phoenix posters during WebGL warmup, causing a brief sky flash before live ground/roof launch.
- **Fixes Applied**:
  1. Raised `LATE_READY_CUTOFF_SEC` to `12.0s` (with `waitVisibleSec` stepped by `min(0.25, activeStepSec)`) so even a cold empty-cache desktop visit genuinely plays the visible `0–8s` entrance, while genuinely broken/stalled loads still safely settle to `AMBIENT`.
  2. Gated desktop static Dragon/Phoenix posters in `HeroScene.tsx` to `isCreatureStaticFallback || isWebglFailed` (while keeping `HeroLandscapeStatic` & grounded Goat visible for immediate FCP and zero blank fallback on WebGL failure / reduced motion / static).
  3. Added explicit user-triggered `requestReplay()` on `EntranceChoreographyController` wired to a subtle `"Xem lại màn Long Phụng"` button in the subordinate lower-left Hero bar (hidden in `static` / `reduced-motion`; preserves strict automatic non-repeat across `30s` timeline wraps).

---

## 2. Calibrated Paths, Scale Growth & Goat Gaze (`ENTRANCE-02` + `GAZE-02`)

- **Dragon (`groundLaunch → Concept 16 sky slot`)**:
  - Launches visibly small (`scale = 0.18`, matching `0.14–0.22` target) in the grounded lower-left riverbank/cloud corridor (`stage normX ∈ [0.27..0.37], normY ∈ [0.77..0.87]`, clear of H1, CTAs, and 4-pillar bar).
  - Climbs along a smooth curved cubic Bézier path with head-leading pitch, living spine wave (`warpAmplitudeMultiplier`), and strictly monotonic scale growth `0.18 → 1.00`, settling seamlessly into ambient `DRAGON-03` at `8.0s` (`blendWeight = 0`).
- **Phoenix (`pavilionRoof → Concept 16 upper-right sky slot`)**:
  - Updated initial scale multiplier from `0.68` (`clamp 0.28..0.38`) to `0.88` (`clamp 0.34..0.48`), yielding initial visible wingspan **`~0.832×` projected Đình Làng pavilion roof width** (`211.7 px` at `1440×900`, `254 px` at `1920×1080`) in a calm near-roof hovering/gathered pose (no false claim of perched talon anatomy).
  - Lifts off vigorously at `t = 1.85–2.2s` (`flapFreq 1.62×`, `flapAmp 1.22×`), growing monotonically `0.437 → 1.00` into Concept 16's upper-right sky slot and blending into ambient `PHOENIX-02` at `8.0s`.
- **Left-Facing Đinh Mùi Goat (`GAZE-02`)**:
  - Tracks live Dragon head (`0.55..2.25s`) → ascending Phoenix torso (`2.25..4.8s`) → sky Reunion (`4.8..6.8s`) → calm upward settle (`6.8..8.0s`), with all 4 hooves strictly locked (`maxHoofDriftPx = 0.000 px`).

---

## 3. Verification & Measured Evidence

### 3.1 Clean Production Fresh-Load Screencast (`1440×810`, ZERO `seek`, ZERO QA globals)
- `qaGlobalsClean`: **`true`** (`__LX_HERO_DEBUG__`, `__LX_ENGINE__`, `__LX_UNBOX_DEBUG__` all strictly absent)
- Natural state progression recorded live via `Page.startScreencast` (`70` frames starting before `Page.navigate`): `PRE_LOAD → LOADING → WAIT_READY → INTRO (introStartWallSec: 6.72s) → AMBIENT`
- `introSeen`: **`true`**, `ambientAfterIntroSeen`: **`true`**, `consoleErrors`: `[]`, `pageErrors`: `[]`
- **Explicit Replay Button** (`[data-hero-replay-entrance="true"]`): clicking after `AMBIENT` cleanly returns to `{ state: "INTRO", plays: 1 }`
- **Immediate CTA Usability During Live INTRO**: clicking `"Đặt Quà Ngay"` mid-flight (`stateBefore: "INTRO"`) immediately opened `OrderLetterDialog` (`dialogOpened: true`, `"Thư gửi Lộc Xuân"`)
- **Reduced Motion Safety**: `prefers-reduced-motion: reduce` settles directly to `{ state: "AMBIENT", plays: 0, hasReplayBtn: false, dragonMode: "static-poster", phoenixMode: "static-poster" }`

### 3.2 Telemetry & Automated Tests
- `npx tsc --noEmit`, clean production `npm run build`, `ENTRANCE_CHOREOGRAPHY_UNIT_PASS` (`dragonScaleRange: [0.18, 1]`, `phoenixScaleRange: [0.437, 1]`, `phoenixRoofWingspanRatio: 0.832`, `explicitReplayVerified: true`), `RENDER_BUDGET_UNIT_PASS` (`slow2fpsSettleFrames: 4`): **ALL PASS**
- Natural fresh-load telemetry (`qa-stage-d.json`):
  - `1440×810`: `introSeen: true`, `finalState: { state: "AMBIENT", introActiveSec: 8, playCount: 1, skipReason: null }`, `maxHoofDriftPx: 0`, `gazeModesSeen: ["neutral", "dragon", "phoenix", "reunion"]`, `headPitchRangeDeg: [-6, 21.98]`
  - `1920×1080`: `introSeen: true`, `finalState: { state: "AMBIENT", introActiveSec: 8, playCount: 1, skipReason: null }`
  - `>30s` Timeline Wrap Non-Repeat: `t = 29.8s` (`state: "AMBIENT", playCount: 1`) → `t = 30.6s` (`state: "AMBIENT", playCount: 1`) — zero automatic restart!

---

## 4. Visual Evidence Artifacts

1. [`sheet-stage-d-entrance-keyframes-and-gaze.webp`](sheet-stage-d-entrance-keyframes-and-gaze.webp) (`413.6 KB`): 8 real natural fresh-load keyframes extracted directly from the clean production screencast (`intro+0.24s / 0.56s / 1.48s / 1.94s / 3.20s / 4.57s / 6.49s / 8.52s AMBIENT`, zero `seek`).
2. [`clip-stage-d-natural-fresh-load-0-10s.gif`](clip-stage-d-natural-fresh-load-0-10s.gif): Real-time natural fresh-load animated clip starting before page load with real timestamps & state badges.
3. [`qa-stage-d.json`](qa-stage-d.json): Full clean-production screencast trace & telemetry records.
