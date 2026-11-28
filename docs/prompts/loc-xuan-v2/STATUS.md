# LX-V2 — Execution state / active artwork & motion 2.5.0

Read the latest active section below; prior technical states are historical, not current visual approval.

Prompt pack 2.3.0 executed locally end-to-end (`LX-V2-PRE` -> `LX-V2-08`, including P0 `LX-V2-06A`) on Blender `5.3.0` (`CYCLES` CPU + OpenImageDenoise), Three.js `0.172.0`, Vite `6.4.6`, and Chrome Headless CDP. Base git commit: `c30da9c9cd44d0230205bb0721dd74f69a858fb7` (local `D asset/raw.zip` preserved untouched). Package version preserved at `3.0.0`. Zero paid services, external AI APIs, cloud rendering, or MCP invoked. **Owner visual approval and production deploy remain separate and explicitly NOT DONE.**

| ID | State | Evidence | Dependency |
|---|---|---|---|
| LX-V2-PRE | PASS | docs/evidence/loc-xuan-v2/LX-V2-PRE/report.md | — |
| LX-V2-00 | PASS | docs/evidence/loc-xuan-v2/LX-V2-00/report.md | PRE web-ready |
| LX-V2-01 | PASS | docs/evidence/loc-xuan-v2/LX-V2-01/report.md | 00 |
| LX-V2-02 | PASS | docs/evidence/loc-xuan-v2/LX-V2-02/report.md | 01 |
| LX-V2-03 | PASS | docs/evidence/loc-xuan-v2/LX-V2-03/report.md | 02 |
| LX-V2-04 | PASS | docs/evidence/loc-xuan-v2/LX-V2-04/report.md | 01, 03 for integrated creature FX |
| LX-V2-05 | PASS | docs/evidence/loc-xuan-v2/LX-V2-05/report.md | 01, 03 for creature scroll choreography |
| LX-V2-06A | PASS | docs/evidence/loc-xuan-v2/LX-V2-06A/report.md | 00,01; product asset route |
| LX-V2-06 | PASS | docs/evidence/loc-xuan-v2/LX-V2-06/report.md | 00,01; 06A for full PASS |
| LX-V2-07 | PASS | docs/evidence/loc-xuan-v2/LX-V2-07/report.md | 03–06 |
| LX-V2-08 | PASS (TECH) / AWAITING_OWNER_VISUAL_APPROVAL | docs/evidence/loc-xuan-v2/LX-V2-08/report.md | 00–07 incl. 06A |

Next: Owner aesthetic visual review on live `npm run preview`, optional real-GPU / Firefox / Safari / physical mobile spot-check, and explicit instruction before any git commit/push or production deploy.

## Checkpoint report template
- ID / prompt version:
- Status:
- Base SHA / resulting SHA:
- Skills read & applied (path/source):
- Tools actually available/used:
- Files / assets / license:
- Commands, exit codes, conditions:
- Visual evidence (path/hash):
- Performance evidence:
- Acceptance criteria pass/fail/not verified:
- Blockers / risk:
- Next ID:

## History
- 2026-11-28: Pack 2.0.0 authored; implementation pending.
- 2026-11-28: 2.1.0 after CESP review; preflight required, app unchanged, 00–08 still PENDING.
- 2026-11-28: 2.2.0 local-first and no extra paid services; owner deferred repeat MIT skill audit; preflight not yet run, no app changes.
- 2026-11-28: 2.3.0 adds LX-V2-06A product 3D redesign, P0. Prior 00–08 statuses retained. Product screenshot reviewed in conversation; not uploaded to Git. Source inspection only, no model/render/browser execution by prompt author.
- 2026-11-28: Executed full `RUN LX-V2-ALL VERSION 2.3.0` from `c30da9c9cd44d0230205bb0721dd74f69a858fb7` using local Blender `5.3.0` (`CYCLES` CPU + OIDN), Three.js, Vite, and Chrome CDP. Completed `LX-V2-PRE`, `00`, `01`, `02`, `06A`, `03`, `04`, `05`, `06`, `07`, and `08` (technical gates PASS, `0` console/page/network errors, `0` dev leakage in `dist/`, 10 dead V1 assets + 2 obsolete V1 creature components removed). Hardware GPU FPS, Firefox/Safari, and real-product photography remain explicitly marked `NOT_VERIFIED` / `illustrative-design-render`; owner visual approval and deploy remain separate.


## Historical visual recovery / 2.4.0 (superseded)
Owner feedback: visual result rejected ("vẫn còn xấu quá"). Prior engineering evidence is retained, not erased; prior self-score 89/100 does not establish acceptance. Current release visual status: **OWNER_VISUAL_REJECTED / NOT RELEASE APPROVED**. Reopen visual portions of 01/02/03/04/05/06A/06/08 as affected, reuse technical evidence only where inputs unchanged. Current repository baseline 1668daeb9d94c6c006359b71057af5d9edddd7b5; prior local report said not pushed, but this implementation commit is now present on main. No implication of production deploy.
| Recovery checkpoint | State | Evidence |
|---|---|---|
| LX-V2-VISUAL-01 | PENDING | owner screenshots reviewed; not stored in Git |
| LX-V2-VISUAL-02 | PENDING | requires explicitly approved 01 concept |
| LX-V2-VISUAL-03 | PENDING | requires 02 approved assets |
| LX-V2-VISUAL-04 | PENDING | requires 03, owner final approval separate |

Next active command: RUN LX-V2-VISUAL-01 VERSION 2.4.0. See VISUAL-RECOVERY.md. Do not restart previous ALL. 

## Historical — Reference-driven visual recovery / 2.4.1 (paused)
Art library present at ca957c4ce92fc28dd3f2f9ce895cf136bf05276d, 13 WebP + README + manifest. File identity verified against local originals by Git blob SHA-1; local SHA-256 values match manifest. Boards/crops are AI-generated concepts, not production layers, texture maps, turnarounds, or verified product/historical photos. Author reviewed all 13 visually. No new app build/render or deployment by prompt author. Owner visual rejection of 2.3.0 remains in effect. No owner approval yet for a static implementation using references.
| ID | State | Evidence / gate |
|---|---|---|
| LX-V2-VISUAL-01 | PENDING (references available) | ART-REFERENCE-CONTRACT.md, produce named static preview |
| LX-V2-VISUAL-02 | PENDING | explicit approval of 01; production asset proof |
| LX-V2-VISUAL-03 | PENDING | approved 02 assets; integrated motion |
| LX-V2-VISUAL-04 | PENDING | 03, regression, final owner review |

Next: RUN LX-V2-VISUAL-01 VERSION 2.4.1. Preserve local deletion of asset/raw.zip, do not commit it as part of visual work. No repeat CESP/tooling or MIT audit. Keep technical implementation and evidence except impacted visual portions. Do not restart ALL.


## Historical — Single-asset dragon pilot / 2.4.2 (rejected)
Owner requests one prompt for dragon only, commit and push result for review before other assets. Visual rejection of V2.3.0 still applies; 2.4.1 full-scene recovery is PAUSED. No app build or new dragon created by prompt author. Baseline prompt commit e02fea001632a9f8579ee41006fcd364e0e5328e, library ca957c4ce92fc28dd3f2f9ce895cf136bf05276d. 
| ID | State | Evidence / gate |
|---|---|---|
| LX-V2-DRAGON-01 | PENDING | DRAGON-01.md; pushed review branch, actual render evidence and candidate required for review |
| LX-V2-VISUAL-01..04 | PAUSED | owner has not requested broader execution |

Next only: RUN LX-V2-DRAGON-01 VERSION 2.4.2. Work on review/lx-v2-dragon-01; update STATUS on that branch and publish evidence there. Main prompt registry remains PENDING until review branch evidence is reconciled by an explicitly authorized later change. Final state AWAITING_OWNER_REVIEW or PARTIAL/FAIL/BLOCKED with actual evidence. No auto approval, merge or deployment. Preserve unrelated local deletion asset/raw.zip. 

## Historical — DRAGON-02 / 2.4.3
Review branch `review/lx-v2-dragon-01` at `ba0bbcabcb81a4db8afd59e7136fc168b365e11a` verified and preserved untouched (rejected by owner). Executed `RUN LX-V2-DRAGON-02 VERSION 2.4.3` on isolated review branch `review/lx-v2-dragon-02` (from `291e9bce6ddb4cceddfc8cc9d823727ded0be01a`) using Artwork-first / Hybrid 2.5D pipeline: independent native `image-generator` artwork (`1376x768`, `$0` external spend, zero upscaling) -> local VFX chroma-blue alpha matting (`source/matte_dragon_vfx.py`, `1298x656` subject RGBA bounds, enclosed mouth/antler/thigh pockets cleared & 200%-verified) -> official `tools/prepare_dragon_art.py` (`exit 0`, lossless `1388x746` master + hero/mobile/alpha-review/manifest). Production code/assets, `main`, `review/lx-v2-dragon-01`, and local `D asset/raw.zip` remain untouched.
| Checkpoint | State |
|---|---|
| LX-V2-DRAGON-01 | OWNER_VISUAL_REJECTED; technical proof retained on `review/lx-v2-dragon-01` |
| LX-V2-DRAGON-02 | AWAITING_OWNER_REVIEW; evidence at `docs/evidence/loc-xuan-v2/LX-V2-DRAGON-02/report.md` |
| All other objects and full visual recovery | PAUSED |
Next: Owner & reviewer visual inspection of `review/lx-v2-dragon-02` (`docs/evidence/loc-xuan-v2/LX-V2-DRAGON-02/`). No auto-approval, no merge to `main`, no deployment, no next object until explicit owner instruction.

## DRAGON-02 — live visual trial (owner authorized)
Review commit 12ee3d0d00c277bb8b44ba680de4f31887409c63 retained. Reviewer inspected static Hero comparison and selected independent artwork for browser trial. Owner explicitly requested merge and deploy for review, not final artistic approval. Integration changes only: desktop/mobile alpha WebP from prepared output, existing parallax wrapper, old dragon GLB no longer loaded by HeroCreatureStage, phoenix unchanged. This is a still artwork with existing parallax, no rig or organic flight. Other assets unchanged. Actual build/deployment/browser evidence must be recorded separately; no claims of motion completion. Next recommended isolated step after live visual review: phoenix artwork pilot or dragon deformation proof, no procedural creature rebuild.

## ACTIVE — 2.5.0
Verified Vercel production READY for f505e411a2a30e637db6719c1ddae144124118cf, deployment dpl_7FuoUtyGT5dYydLpfNKDqq2xQTzB, project webtet, domain webtet-khaki.vercel.app. Owner reports live site runs well and requests continue artwork-first with animation/VFX; this accepts the current direction for further work, not final scene-wide aesthetic approval. No hardware FPS/browser regression independently measured by prompt author. Current dragon artwork is still + existing parallax, not organic motion. Old GLB remains in repo for rollback/other uses, not loaded by Hero stage. Existing static config sets dragon.enabled=false; current Hero visibility handler may hide dragon on effects-off/static, needs targeted verification/fix in DRAGON-03. No new application code in this prompt commit.
| Task | Status |
|---|---|
| DRAGON-01 | rejected, historical |
| DRAGON-02 | LIVE_VISUAL_BASELINE; owner reports runs well |
| DRAGON-03 | READY_FOR_EXECUTION; motion reference kernel + approximate rig seed provided, not runtime tested |
| PHOENIX-01 | PROMPT_READY; execute separately after review or explicit command |
| remaining tasks | PLANNED; ASSET-FX-ROADMAP.md |
Next: RUN LX-V2-DRAGON-03 VERSION 2.5.0. Review branch review/lx-v2-dragon-03. No automatic merge/deploy by Antigravity. ChatGPT reviews evidence and decides integration/release. Preserve dirty local workspace. No full roadmap restart.


## Extension 2.5.1 — owner concept approval / new tasks
Owner approves cinematic Hero concept generated in chat (2026-11-28), requests goat for Đinh Mùi 2027, smoother unboxing and handwritten order with animated pen following typing. Approval is for concept direction, not production rendering or technical tests. DRAGON-03 reportedly running on owner's machine; no execution status inferred from local activity. Keep existing next task unchanged. New concept image supplied separately; not in this commit. Current main before extension 03bf85ec6bb9e75ed1d6a508ffc1aaa49c4e6755. Source review: useOrderFlow.startOrderFor calls scrollIntoView('#dat-qua'); ClosingOrderSection holds current form; orderService validates and saves confirmation to localStorage, not a verified backend order submission. GiftUnboxingStateMachine currently jumps openProgress 0->.65->1 with timers, closes immediately to 0; default art view crossfades full closed/open images. These are candidate causes of coarse opening, to verify and fix in UNBOX-01.
| Task | State |
|---|---|
| DRAGON-03 / 2.5.0 | Existing task unchanged; owner reports running, review pending |
| PHOENIX-01 / 2.5.0 | PROMPT_READY, unchanged |
| LANDSCAPE-01 / 2.5.1 | PROMPT_READY, awaiting invocation |
| ZODIAC-01 / 2.5.1 | PROMPT_READY, awaiting invocation |
| UNBOX-01 / 2.5.1 | PROMPT_READY, awaiting invocation |
| LETTER-01 / 2.5.1 | PROMPT_READY, awaiting invocation |
No production code, image upload, build or deploy by author in this extension. Do not restart DRAGON-03 or reset its evidence.

## LETTER-01 typography preparation
Added two exact upstream OFL fonts and scoped lazy-load CSS in asset/fonts/letter/, plus design guidance. Title brush baseline Kolker Brush; handwritten input Playwrite Việt Nam. No production import, runtime changes, font render test or deploy by author. LETTER-01 remains PROMPT_READY; DRAGON-03 unchanged. 

## 2.5.2 preparation (owner concept files local)
Owner reports both concept images downloaded into original web tet/docs/art-references/loc-xuan-v2/. Remote listing at cc57b39a confirms only original 13 images and README/manifest; exact local filenames/content/hash not verified by author. CONCEPT-SYNC-01 PROMPT_READY; must execute on next handoff after DRAGON-03 result, then review merge. New scoped prompts in NEXT-CHECKPOINTS-252.md PROMPT_READY subject to dependency review. No change to DRAGON-03 current command or execution evidence, no new runtime code, build or deployment. See NEXT-HANDOFF-252.md. 

## DRAGON-03 release candidate — 2026-11-28
Review commit 06a6e064a8da633a0efc0a727c722118b110e1ec verified; evidence at [report](../../evidence/loc-xuan-v2/LX-V2-DRAGON-03/report.md). ChatGPT inspected actual deformation, desktop and mobile screenshots and integration diff. Artwork preserved; real internal warp and static fallback demonstrated by review evidence. Antigravity reports unit/typecheck/build/browser QA pass. Vercel review deployment dpl_FmMuXQBh8xNc8LJ2dQXY6QpJGxJG READY. Accepted for live owner trial, not final whole-scene aesthetic acceptance. Merge preserves all newer main prompt/font files and appends this status rather than replacing with older branch status. Desktop median 16.8ms/p95 33.5ms/mean 22.76ms; mobile emulation median 16.7ms/p95 50.1ms/mean 26.07ms, as reported, not independently benchmarked. Physical mobile, Safari/Firefox, independent whisker movement remain unverified/not implemented. Phoenix clipping, old landscape and unboxing layout remain separate scope. Mobile Canvas2D per-triangle cost and avoidable image preload need later profiling. Production deployment verification pending at commit creation. Next exact task: RUN LX-V2-CONCEPT-SYNC-01 VERSION 2.5.2; docs-only, then PHOENIX-01 after review. Do not restart dragon or ALL. Preserve original local concept files and unrelated deletion.

## ACTIVE 2.5.3 — owner workflow and cinematic entrance extension
DRAGON-03 production deployment dpl_5WKXWPwJsrxa7H9GyvtYoqr4shjY READY at previous verified release c9e9d15; user requests future Antigravity tasks commit and push directly to main, no per-checkpoint human review. See DIRECT-MAIN-253.md (takes precedence over historical review gates). User requests dragon from lower-left ground to sky with increasing size, phoenix from pavilion roof with wingbeats and growth, goat gaze follows both. ENTRANCE-01 PROMPT_READY, depends on PHOENIX-01/02, LANDSCAPE-01, ZODIAC-01. New concept image generated in chat, not yet tracked/verified on main. Current main inspected at c9e9d15a9e6b7d0c21b8c60cb55a57171c7f9e99; concept sync remote result not yet present. No new runtime changes or tests/deploy in this prompt update; prior working baseline retained. Existing tasks continue; do not restart DRAGON-03.

## Latest owner concept replacement
`Lộc Xuân Đinh Mùi 2027.png` is the owner-reported local replacement for the old no-goat Hero concept. Next Antigravity handoff must include mandatory sync to main as 16-zodiac-hero-concept.png under the latest instruction in [CONCEPT-SYNC-01.md](CONCEPT-SYNC-01.md). Use 16 as primary Hero reference; 14 is historical only and not required if absent; 15 letter remains independent. Local bytes not yet verified or committed by prompt author. No runtime change.

## Next handoff — CONCEPT-SYNC result received
Verified review commit cd79620054bd8d8b059d2b8f3acf078feb07e6d8 and four docs-only changes on GitHub. Main at c9ccf6fb236bfdfbc9930d640e24267cf20b4ecc does not yet include these images. Antigravity reports MANIFEST_ALL_15_VERIFIED_OK; new local goat PNG 16 not verified yet. HANDOFF-01 READY: reconcile review changes into main, import required 16, then PHOENIX-01/02 sequentially after safe gates. No source change, image sync or deployment performed by prompt author in this update.

## HANDOFF-01 Stage A — Concept Sync (14 historical, 15 letter, 16 active primary Hero) · 2026-11-28
Reconciled verified `cd79620054bd8d8b059d2b8f3acf078feb07e6d8` (`14-cinematic-landscape-concept.webp`, `15-handwritten-order-concept.png`) and imported owner's mandatory replacement `Lộc Xuân Đinh Mùi 2027.png` byte-for-byte as `docs/art-references/loc-xuan-v2/16-zodiac-hero-concept.png` (`1672x941`, PNG RGB, `2,976,601` bytes, SHA-256 `4cb911e96c3f3a60488563bd2b9ccce6734a7769a00fff079c9074eff84f83be`). All 16 manifest records decoded and SHA-256 verified (`MANIFEST_ALL_16_VERIFIED_OK`). `16` is now the primary Hero reference; `14` is retained as historical/superseded; `15` remains independent order-letter concept; `01–13` and local originals preserved untouched. Published directly to `main` under `DIRECT-MAIN-253.md`. Next active stage in sequence: `HANDOFF-01` Stage B (`PHOENIX-01` v2.5.0).

## ACTIVE 2.5.4 — source gate
Read [ART-SOURCE-GATE-254.md](ART-SOURCE-GATE-254.md) first. Owner requires ChatGPT/owner supplied standalone art, not Antigravity inventing new principal visuals. HANDOFF-01 stage A is already published at f9b00124f61b6933fbeece4db32ba6a4bc306f0d. B/PHOENIX-01 waits for actual independent source; C depends on B. Preserve any local work, do not automatically revert published results. Existing DRAGON-03 remains. Direct-main technical publication unchanged. No new artwork created by this documentation update.

## ACTIVE 2.5.5 — supplied source intake and resume
Owner reports extracting PNG Artwork Source Pack 2.5.4 into a nested original workspace directory. Execute [HANDOFF-02.md](HANDOFF-02.md) first; normalize/verify 19 source files, commit source library directly to main, resume Phoenix from supplied sources, then independent Swallow/Bronze tasks. Previous PHOENIX-01 local ac7be924 preserved; technical reuse only, no old generated art publish. Native crop visual trial exception is scoped to actual quality gate, not waiver of master provenance or alpha. Missing/unsuitable art remains blocked; independent authorized tasks may continue. Concept 16 and ENTRANCE-01 remain canonical. Direct-main unchanged. No runtime change by prompt author. Local extraction not independently verified yet.

## HANDOFF-02 Stage A — SOURCE-INTAKE-01 (19 Supplied PNG Sources) · 2026-11-28
Normalized and verified all 19 PNG source files plus `manifest.json` and `README.md` (`21` files total, zero nested wrappers/extras) from owner's extracted `Loc_Xuan_Artwork_Source_254` pack into canonical `docs/art-references/loc-xuan-v2/production-sources/`. Exact byte size, PNG decode, dimensions, color mode, and SHA-256 verified for all 19 source records and all 16 existing concept records (`VERIFIED_19_SOURCES_OK | VERIFIED_16_CONCEPTS_OK`). Preserved original extracted files and local `D asset/raw.zip` untouched; zero runtime imports of source sheets. Evidence at `docs/evidence/loc-xuan-v2/LX-V2-SOURCE-INTAKE-01/report.md`. Published directly to `main` (`a98f50581625dfec9eab6e334968ddeac2b04591`) under `DIRECT-MAIN-253.md` & `ART-SOURCE-GATE-254.md`.

## HANDOFF-02 Stage B — PHOENIX-01 (Supplied Source Integration, Old Hero GLB Removed) · 2026-11-28
Extracted genuine halo-free alpha from supplied ChatGPT native crop `production-sources/phoenix/03-downstroke-crop.png` (`862x473`, zero upscaling, `200%` audited on burgundy/neutral/ivory, ivory-gold & jade-eye preserved). Integrated `phoenix-artwork-v255-hero.webp` (`887x498`, `123,494 B`, `2.16x` native DPR at desktop `410px` CSS) and `phoenix-artwork-v255-mobile.webp` (`640x359`, `80,636 B`) into `asset/assetRegistry.ts`, `src/ui/scene/HeroScene.tsx`, and `src/ui/scene/HeroCreatureStage.tsx`; removed obsolete `vietnamese-phoenix.glb` loading from default Hero while keeping `DRAGON-03` GPU mesh intact. Fresh `typecheck`, `build`, and Chrome CDP QA passed (`0` console/page/network errors, `0` phoenix/dragon GLB requests, zero cross-breakpoint image preload, `0` clipping/overlap across `1440/1280/1024/reduced-motion/390`). Evidence at `docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-01/report.md`. Published directly to `main` (`3f8ca919ee2a392a62b9cac44976e654178da950`) under `DIRECT-MAIN-253.md`.

## HANDOFF-02 Stage C — PHOENIX-02 (Articulated 2.5D Wing/Tail Rig on Shared WebGL + Mobile Canvas) · 2026-11-28
Calibrated `38x22` (`515` verts, `888` tris, 28-pass graph-Laplacian smoothed) articulated 3-joint wing & tail rig (`PhoenixMeshRig.ts`, `phoenixRigData.ts`) on supplied `phoenix-artwork-v255-hero.webp`. Integrated `PhoenixWebGLOverlay.ts` as Pass 2 inside the single existing Hero `WebGLRenderer` (`creatureWebglCanvases = 1`, zero extra WebGL context) and `PhoenixMobileCanvas.tsx` on mobile, with reusable `PhoenixEntranceOverride` interface prepared for future `ENTRANCE-01`. Verified unit tests (`PHOENIX_MESH_RIG_UNIT_PASS`: `maxSeamErrPx = 0`, `farWingSwingPx = 138.16px`, `nearWingSwingPx = 78.71px`, `tailSwingPx = 19.21px`, `minAreaRatio = 0.5867`, `maxHeadStretchPct = 0.000077%`; `DRAGON_MESH_RIG_UNIT_PASS` non-regression), `typecheck`, `build`, and Chrome hardware GPU QA (Intel UHD 620: desktop `p50 = 16.8ms / avg 45.0 FPS`; mobile emulation `p50 = 16.7ms / avg 38.0 FPS`, `0` console/page/network errors, `0` creature GLBs, root-compensated wing diff `RMSE = 50.1`). Evidence + 24-frame GIF at `docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-02/report.md`. Published directly to `main` (`c366e01dcda395c897e6b0b61cef67745a755dcd`) under `DIRECT-MAIN-253.md`.

## HANDOFF-02 Stage D — SWALLOW-01 (Supplied Realistic Barn Swallows & Distinct Lạc Birds) · 2026-11-28
Extracted genuine white-belly-preserving alpha from supplied `production-sources/swallow/02..05-*.png` and registered all poses on identical eye/torso scale into `swallow-atlas-v255.webp` (`1280x640`, `4x2` of `320x320` cells with 6-frame smooth flap + soar glide + banking turn). Upgraded `SwallowFlock.ts` (3D depth strata, altitude/scale breathing, burst-and-glide rhythm, safe-zone protection) and `BirdsAndPetalsLayer.tsx` while keeping antique-bronze Đông Sơn Lạc birds visually separate in the distant sky. Verified `typecheck`, `build`, and Chrome CDP QA (`0` errors, `0` creature GLBs). Evidence + animated GIFs at `docs/evidence/loc-xuan-v2/LX-V2-SWALLOW-01/report.md`. Published directly to `main` (`db1938c2ed85f6a3c20128c4d343de111923c432`) under `DIRECT-MAIN-253.md`.

## HANDOFF-02 Stage E — BRONZE-01 (3D Đông Sơn Plinth GLB + Stationary Hero Pedestal & LANDSCAPE-01 Anchor) · 2026-11-28
Replaced upright disc behind Gift Box with grounded low antique Đông Sơn-inspired bronze drum gift pedestal matching Concept `16-zodiac-hero-concept.png`. Produced both (1) watertight Blender 5.3 real 3D GLB `asset/models/dong-son-bronze-plinth.glb` (`5,744` verts, `11,472` tris, `0` non-manifold, `0` degenerate, `groundZ = 0.0`, genuine mathematical procedural vector engraving height maps, zero baked-RGB-to-normal) and (2) genuine-alpha Hero pedestal `asset/seasonal/spring-2027/bronze-drum/drum-plinth-v255.webp` (`593x475`, zero upscaling, derived from supplied `bronze-drum/03-drum-three-quarter-crop.png`). Anchored pedestal directly under Gift Box inside `InteractiveGiftShowcase.tsx` (`0px` drift when opening box, `controlsGapY = 22px`, `0` CTA/controls overlap, `0` whole-plinth rotation, subtle alpha-masked metallic sweep) and exported `BRONZE_PLINTH_ANCHOR` for `LANDSCAPE-01`. Verified `DRAGON_MESH_RIG_UNIT_PASS`, `PHOENIX_MESH_RIG_UNIT_PASS`, `typecheck`, `build`, and Chrome CDP QA (`0` errors, `0` obsolete GLBs, integrated Hero `p50 = 16.7ms / p95 = 16.8ms / avg 60.0 FPS`). Evidence at `docs/evidence/loc-xuan-v2/LX-V2-BRONZE-01/report.md`. Published directly to `main` under `DIRECT-MAIN-253.md`.

### HANDOFF-02 Readiness Audit for Next Bounded Sequence (NOT EXECUTED IN 2.5.5)
- `LANDSCAPE-01` (`landscape/01-environment-source.png`, `1672x941` RGB): Lookdev sheet ready for Hybrid 3D (real 3D near/mid terrain, river, bridge, pavilion + far depth layers); must NOT flatten as a single screenshot; must expose true lower-left ground anchor, pavilion roof anchor, and seat `BRONZE_PLINTH_ANCHOR`.
- `ZODIAC-01` (`goat/01-gaze-pose-source.png`, `2172x724` RGB): Contains baked RGB checkerboard (NOT real alpha) and 3 distinct body viewpoints; requires clean alpha extraction on ONE fixed grounded standing base (fixed hooves) + isolated head/neck/ear pivot (no whole-body crossfade) and exposed goat eye/neck gaze anchor.
- `ATMOSPHERE-01` (`atmosphere/01-cloud-and-mist-source.png`, `1672x941` RGB): Contains baked RGB checkerboard (NOT real alpha); cannot be used as transparent asset without clean de-checkerboard alpha extraction or clean alpha master.
- `ENTRANCE-01`: Prerequisites prepared in code (`PhoenixEntranceOverride` in `PHOENIX-02`, `BRONZE_PLINTH_ANCHOR` in `BRONZE-01`, existing `DRAGON-03` organic rig); remains gated until `LANDSCAPE-01` (lower-left ground + pavilion roof anchors) and `ZODIAC-01` (fixed-hoof goat + gaze rig) are completed. Later `WATER`, `WIND`, `LIGHTING`, `VFX`, `PARALLAX`, `CINEMATIC`, `UNBOX-01`, `LETTER-01` remain queued and unstarted.

## ACTIVE 2.5.6 — HANDOFF-03
HANDOFF-02 complete on verified main a9114b570b51c1ea7a700cc942cc04652dbf1d3a, source 19 images canonical, concept 16 active, dragon/phoenix/swallow/plinth retained. Agent reports tests passed and production bundle updated; author inspected stage C/E screenshots, not independently benchmarked. Next command RUN LX-V2-HANDOFF-03 VERSION 2.5.6 ([HANDOFF-03.md](HANDOFF-03.md)): LANDSCAPE-01 -> WATER-01 -> ATMOSPHERE-01 -> ZODIAC-01 -> ENTRANCE-01 subject to actual source/dependency gates. Correct old burgundy-heavy scenery and oversized product/plinth proportions, preserve stable layout when opening, real hybrid depth and canonical projected anchors. Goat/cloud source checkerboard is baked RGB; no fake alpha or whole-body gaze. Full coordinated entrance only after actual ground/roof and gaze ready; safe partial accurately labelled. Direct-main publication after each passing stage, no repeated source intake or prior tasks. No runtime or deploy by prompt author in this update.

## Supplement-256 source intake (latest)
Read [ART-SUPPLEMENT-256.md](ART-SUPPLEMENT-256.md). Optional supplied ZIP Loc_Xuan_Artwork_Supplement_256.zip must be checked locally and imported with hash manifest if present. Goat/cloud/mist RGBA native candidate crops may address checkerboard issue subject to actual size/alpha QA; not verified standalone masters. Phoenix high-resolution master/underside remains missing: retain current accepted phoenix and tested flap range. Do not block independent landscape/water work. HANDOFF-03 remains 2.5.6. No source files/runtime/deploy changed by prompt author, no claim owner has extracted supplement yet.

## Mandatory mascot orientation correction — concept 16 (owner clarification)
Owner explicitly confirms that the goat on the lower-right riverbank must face SCREEN LEFT, toward the gift and dragon, exactly as in 16-zodiac-hero-concept.png. The supplement standing candidate faces screen right; this is a source orientation mismatch, not a new artistic direction. During docs-only intake preserve original source bytes and hashes; do not modify or replace the source PNG or rerun concept sync. During ZODIAC-01 prepare a horizontally mirrored derivative of the selected full-body candidate if visually suitable, including alpha, then verify the horn/fur/ornament appearance, asymmetry and sunrise key/rim lighting (mirroring changes the apparent light direction; correct only where needed with local masks/material treatment, not a second arbitrary flip). Record derivation and actual output hash, native dimensions and facing=screen-left. Calibrate eye/head/neck/ear pivots, mesh weights, hoof/contact shadow and gaze limits on the FINAL left-facing derivative; if reusing normalized source points transform x to 1-x (pixel indices W-1-x) and verify actual positions/winding and sign conventions. Do not mirror the whole stage or apply another CSS flip after rig calibration. Head references facing right are reference-only; mirror consistently if used for comparison, never assume registered frames. In ENTRANCE-01 the goat looks left/up toward the dragon initially, then raises/turns its head naturally toward the projected phoenix in the upper sky; clamp to anatomical range and keep body orientation left, all hooves fixed. Use actual projected target, not a forced full-body turn. Desktop/mobile/static/reduced motion must retain left-facing base; compare against actual concept 16, and prove no double flip, no wrong-way gaze, correct lighting, clean alpha and stable hooves. If mirroring is not visually acceptable because of baked lighting or asymmetric details, report need for a clean left-facing standalone source; do not publish right-facing substitute. No new runtime work in this documentation amendment. Existing HANDOFF-03 version remains 2.5.6.

## LX-V2-ART-SUPPLEMENT-256 Source Intake (10 Supplied RGBA PNGs Verified & Alpha-Audited) · 2026-11-28
- **Status**: `PASS` (Docs/Sources Only — zero runtime code/asset changes; `HANDOFF-03` NOT executed in this turn).
- **Normalized canonical intake**: `docs/art-references/loc-xuan-v2/production-sources/supplement-256/` (`10` PNG RGBA + `manifest.json` + `README.md` = `12` files, zero wrappers/ZIP/extras). Verified 100% PNG decode, dimensions, `RGBA` mode, `alpha_min`/`alpha_max`, byte size, and SHA-256 across all `10` supplement files, all `19` prior production sources, and all `16` concept files (`VERIFIED_10_SUPPLEMENT_OK | VERIFIED_19_PRIOR_OK | VERIFIED_16_CONCEPTS_OK`). Preserved user's original extracted files and `D asset/raw.zip` untouched; preserved original right-facing source bytes/hashes per `14538c8` orientation rule.
- **4-Ground & 200% Alpha Audit** ([LX-V2-ART-SUPPLEMENT-256/report.md](../../evidence/loc-xuan-v2/LX-V2-ART-SUPPLEMENT-256/report.md)):
  - `goat/01-standing-alpha-candidate.png` (`441x470`, `a=0..255`, `edgeTouch=0`, `4.19%` low-alpha `1..15` rim): genuine clean alpha (no checkerboard), viable native-scale source candidate for secondary goat in `ZODIAC-01` (not high-res standalone master; faces screen right in original source — must create horizontally mirrored `facing=screen-left` derivative & audit sunrise key/rim light + calibrate rig on final left-facing derivative in `ZODIAC-01` per `14538c8`).
  - `goat/02..04-head-*.png` (`171–181px` wide, `edgeTouch.B=50..74`): unregistered rigging/gaze visual references only (mirror consistently for comparison if needed, never assume registered frames).
  - `atmosphere/01-cloud-large` (`389x164`, `edgeTouch.T=19`), `02-cloud-wide` (`344x127`, `edgeTouch.T=6`), `03-mist-low` (`413x118`, `edgeTouch=0`): genuine RGBA small/medium ornamental candidates (not full-valley fog); `04-mist-drift` (`434x90`) confirmed hard left crop seam (`edgeTouch.L=23` at `x=0`, requires left fade-mask or rejection).
  - `phoenix/01-wing-layer-reference.png` (`394x226`, `35.31%` low-alpha residue, `edgeTouch.R=82`): wing structure reference only — NOT a `>=1200px` master or compatible underwing texture. Deployed Phoenix (`c366e01d`) retained 100% unchanged.
  - `reference-sheet.png` (`1774x887`, labeled provenance sheet only, `46.08%` low-alpha haze): never runtime.
- **Next authorized command (not yet invoked)**: `RUN LX-V2-HANDOFF-03 VERSION 2.5.6`.

## Letter art source preparation (2.5.7, docs-only)
Owner requested prepare paper/envelope/pen/wax seal/decor before landscape execution. [LETTER-SOURCE-01.md](LETTER-SOURCE-01.md) defines optional independent source-only intake of Loc_Xuan_Letter_Artwork_Source_257.zip into production-sources/letter-257/. It contains 15 source assets (11 PNG, 4 SVG) with manifest/README; not yet on main or verified extracted. Actual font binaries already in asset/fonts/letter; do not duplicate. Candidate pen nib anchor and envelope layers are described, not runtime tested. Concept 15 still canonical. LETTER-01 remains future task; HANDOFF-03 2.5.6 unchanged. Do not integrate letter assets in landscape checkpoint. No runtime changes by author.

## Actual letter UI execution (2.5.7)
Owner distinguishes supplied stationery assets from replacing the old form. New [LETTER-IMPLEMENT-01.md](LETTER-IMPLEMENT-01.md) is separately invokable: RUN LX-V2-LETTER-IMPLEMENT-01 VERSION 2.5.7. Requires verified letter-257 sources; intake first if missing, reuse if complete. Implements real letter dialog from every order CTA, removes old editable form, caret-following pen, envelope/seal animation and truthful local-demo confirmation. Current useOrderFlow still scrolls #dat-qua; orderService currently reports success even if storage write fails and persists only a summary; fix within scoped letter runtime. Direct-main policy, no manual review. This is a documentation change only; no new artwork, application code, runtime testing or deployment by author. HANDOFF-03 remains independent, unchanged.

## Letter UI design source supplement 2.5.8
Owner requests actual UI art source in addition to stationery pack letter-257. ChatGPT supplies Loc_Xuan_Letter_UI_Art_Source_258.zip separately; canonical path docs/art-references/loc-xuan-v2/production-sources/letter-ui-258/. This has 10 manifest records plus manifest.json (11 files): alpha title “Thư gửi Lộc Xuân” 554x146 native derivative from exact concept15 (SHA-256 3f11aa9757823dfd355b575bd5c15036de76b1e2f2fd0a822cfda2ac14dbfb81), two editable SVG ornaments, concept-only product thumbnail, HTML/CSS/JS design prototype, layout.json, static composed desktop preview, README. No fonts duplicated; prototype uses system fallback. Import as source-only with exact hashes, validate relative letter-257 dependencies, preserve existing sources and commit scoped docs/assets main. User must extract both packs, do not assume local availability. For actual LETTER-IMPLEMENT-01 use UI layout and title alpha candidate with semantic heading, local real fonts, catalog product image rather than concept thumbnail, native semantic form and current service. Prototype is not a production order service; no storage/network, no production import, hardcoded catalog snapshot illustration only. JS syntax checked; browser file and localhost navigation blocked by environment policy, so actual browser/caret/IME/mobile/animation unverified. Static preview is not screenshot. Antigravity must execute real browser QA and correct prototype ideas as needed, not copy demo wholesale. Use art/01-title-calligraphy.png only if visually clean at actual size with accessible text/fallback. Existing 2.5.7 implementation command remains valid; intake both sources first if available, no need repeat verified intake. No runtime change/deploy in this author commit.

## Latest owner instruction — combined letter source intake only (2.5.8)
Owner reports both 257 and 258 ZIPs extracted into original project, no execution of letter prompts or HANDOFF-03 yet. Next command RUN LX-V2-LETTER-INTAKE-01 VERSION 2.5.8 ([LETTER-INTAKE-01.md](LETTER-INTAKE-01.md)). Import both canonical source folders, verify integrity/visual quality and isolated prototype, commit/push main, then STOP for ChatGPT verification. No runtime implementation, no HANDOFF-03, no automatic next stage. Actual extracted bytes not verified by author. Prompt-only update.

## LX-V2-LETTER-INTAKE-01 — Combined Letter Source Intake & Prototype QA (2.5.8) · 2026-11-28
- **Status**: `SOURCE_INTAKE_PASS` (Docs, Source Intake & Isolated Prototype QA ONLY — **NOT** `LETTER-IMPLEMENT-01` / `LETTER-01` runtime completion; `0` changes to `src/`, `animation/`, `asset/`, or build/package configs; `HANDOFF-03` NOT executed).
- **Canonical source folders committed byte-for-byte unchanged**:
  - `docs/art-references/loc-xuan-v2/production-sources/letter-257/` (`15` source assets: `11` PNG + `4` SVG, plus `manifest.json` & `README.md` = `17` files; 100% SHA-256/dimensions/alpha/XML verified).
  - `docs/art-references/loc-xuan-v2/production-sources/letter-ui-258/` (`10` manifest records incl. `README.md`, plus `manifest.json` = `11` files; 100% SHA-256/JSON/SVG/`node --check` verified; `20/20` sibling & font relative paths resolved).
- **Prior library & local font integrity**: `16` concepts, `19` sources, `10` supplement-256 PNGs, deployed Dragon/Phoenix/Swallow/Bronze Plinth assets, and all `6` files in `asset/fonts/letter/` (`KolkerBrush-Regular.ttf`, `PlaywriteVN-Variable.ttf`, both SIL OFL 1.1 notices, `letter-fonts.css`, `README.md`) verified 100% untouched (`0` duplicated font binaries).
- **Key audit & Chrome CDP prototype findings** ([LX-V2-LETTER-INTAKE-01/report.md](../../evidence/loc-xuan-v2/LX-V2-LETTER-INTAKE-01/report.md)):
  - **Alpha & 200%/400% visual QA**: `01-fountain-pen-nib.png` (`553×93`) clean across 4 grounds; solid nib tip measured at `(10..13, 75..76)` vs manifest candidate `(8, 78)` (`alpha=2`). `01-title-calligraphy.png` (`554×146`, Concept 15 provenance) verified exact spelling `"Thư gửi Lộc Xuân"` & sharp accents on ivory paper (low contrast on dark red). `02-paper-fiber-tile.png` seamless at edges (`MAE=0.0`) with subtle mirror-symmetry center axis. `decor/01..03` clean on ivory with light-edge halo on dark backgrounds. `envelope/01-open-reference.png` has stray tassel speck & `L=27px` crop touch (reference only).
  - **6 SVGs**: all valid XML, zero unsafe/external refs, envelope layers (`03/04/05`) align in shared `800px` viewBox with flap hinge `y=9` — note shared `<defs>` IDs (`#red`, `#gold`, `#motif`) must be namespaced if ever inlined into DOM.
  - **Isolated Chrome CDP prototype QA** (`0` console/page/network errors, `localStorage.length === 0`, synthetic data only): Desktop `1440×900` (`1.65:1` ratio), Mobile `390×844` (stacked 1-col, `0px` overflow, `16px` inputs), Reduced Motion (`pen: none`, `flap: none`), simulated Vietnamese typing & 3-line caret tracking (`+220.6px` X, `+71.4px` Y across 3 lines, Backspace step-back, `15`-frame animated GIF), synthetic `CompositionEvent` hide/show. Prototype defects logged for `LETTER-IMPLEMENT-01`: Georgia fallback breaks `"Hồng"` into `"Hồ ng"`, sealed state overlays goat SVG onto baked `"Lộc"` tassel with no continuous fold animation, flap lacks CSS `perspective`, switching away from Sơn Son hides `.product` leaving blank gap, uses `<h1>` instead of `<h2>`.
- **Gate**: **STOPPED for ChatGPT verification** per `LETTER-INTAKE-01.md`; awaiting next explicit instruction (`LETTER-IMPLEMENT-01` or `HANDOFF-03`).

## Next authorized implementation after intake verification
Remote ed8a4833 verified, 17+11 files and docs-only changed paths, screenshots and QA JSON inspected. SOURCE_INTAKE_PASS accepted. Actual letter runtime still absent; prioritize LETTER-IMPLEMENT-01 2.5.7 with mandatory 2.5.8 post-intake gate appended to its contract. Functional order flow, honest demo persistence and accessibility before motion; address title/font, all catalog images, calibrated pen, explicit newline test (prototype newline injection did not insert characters), perspective flap and single seal. No repeat intake. HANDOFF-03 stays pending. This update is prompt-only; no app test/deploy or new artwork by author.

## LX-V2-LETTER-IMPLEMENT-01 — Interactive Handwritten Order Letter Implementation (2.5.7 + 2.5.8 Addendum) · 2026-11-28
- **Status**: `LETTER_IMPLEMENT_PASS` (Real production app implemented, verified via unit suites & Chrome CDP against `dist/`, pushed directly to `origin/main` per `DIRECT-MAIN-253.md`; `HANDOFF-03` remains pending separate invocation).
- **Functional & Persistence Upgrades**:
  - Replaced legacy editable form inside `#dat-qua` (`ClosingOrderSection.tsx`: `0` forms, `0` inputs) with a single lazy-loaded native `<dialog>` (`OrderLetterDialog.tsx`) wired to canonical `useOrderFlow` / `orderService` / `catalogData` across all order CTAs (Navbar desktop/mobile, Hero corporate & opened-box personal, Collection Gallery, Chapter 04 Unboxing, Chapter 07 Closing) with `scrollYDelta: 0` and focus restoration on close.
  - Added authoritative `computeOrderPricing` & `maskPhoneForDisplay` in `orderService.ts`, corrupt JSON recovery, synchronous double-click write protection, explicit `STORAGE_ERROR` failure without false sealing on `QuotaExceededError`/dropped writes, summary-only local persistence (no unrequested PII), and truthful local-demo copy (`"Đã lưu tóm tắt trên thiết bị, chưa gửi đến Lộc Xuân"`).
- **Visual Fidelity, Typography & Lazy Loading**:
  - Derived `12` runtime assets (`104.27 kB` total) into `asset/seasonal/spring-2027/letter/` from immutable canonical `letter-257/` and `letter-ui-258/` sources (0% upscaling, namespaced SVG `<defs>` IDs). Strictly lazy-loaded (`0` letter JS/CSS/font/image requests in Hero before dialog open).
  - Semantic `<h2>Thư gửi Lộc Xuân</h2>` + `title-calligraphy.webp` (`554×146`) + `LX Letter Brush` fallback; local `PlaywriteVN-Variable.ttf` (`LX Letter Hand`) on `customerName` & `giftMessage` only; `Noto Serif Display` & `Be Vietnam Pro` elsewhere (`editionTitleHasGeorgia: false`); real catalog images loaded for all `4` editions (`son-son`, `ngoc-bich`, `hoang-kim`, `tram-huong`).
- **Motion, Caret Pen & Real-App Verification** ([LX-V2-LETTER-01/report.md](../../evidence/loc-xuan-v2/LX-V2-LETTER-01/report.md)):
  - Calibrated fountain pen nib `(11.5, 75.8)` of `553×93` with coalesced single-shot rAF mirror achieved `maxNibErrorPx: 0.01` CSS px across `9` caret checks including real `Enter` newlines (`2..4`), Home/End/Backspace, textarea scroll (`scrollTop: 76`), NFD preservation, and synthetic `CompositionEvent`.
  - Real 3-layer SVG envelope (`envelope-back`, `envelope-front-pocket`, `envelope-flap` with CSS `perspective` & `y=9` hinge `3%`) executes continuous fold → insert into crimson pocket → close flap → single Đinh Mùi goat wax seal (`singleGoatSealCount: 1`, `closedReferenceRasterCount: 0`) → receipt; static accessible state on `prefers-reduced-motion` / effects-off; `0px` overflow & `>=16px` inputs on `390×844` / `430×932`.
  - Unit & build checks all PASS (`tsc --noEmit`, `vite build`, `ORDER_SERVICE_REAL_UNIT_PASS`, `DRAGON_MESH_RIG_UNIT_PASS`, `PHOENIX_MESH_RIG_UNIT_PASS`); Hero non-regression confirmed (`dragonMode: "webgl-mesh"`, `phoenixMode: "webgl-mesh"`, `obsoleteCreatureGlbs: []`).
  - Honest `NOT_VERIFIED` scope: physical OS Unikey/Telex IME, Firefox/Safari/iOS WebKit, physical mobile keyboard `visualViewport`.
- **Next authorized command (not yet invoked)**: `RUN LX-V2-HANDOFF-03 VERSION 2.5.6`.

## Next execution — Hero and landscape priority after letter
ChatGPT verified main 547d5d211d43f522ee47f2a59c2e3b2f320bc04c, runtime/evidence commit scope and actual desktop/mobile evidence, inspected service/hook and Hero/App. Accept LETTER_IMPLEMENT_PASS for demo scope; reported tests and live bundle not independently rerun. No real backend/payment, physical IME and Safari/Firefox/mobile keyboard remain unverified. Next RUN LX-V2-HANDOFF-03 VERSION 2.5.6 with mandatory post-letter addendum: redesign actual Hero against concept16 (gold calligraphic title and scenic composition), LANDSCAPE/WATER/ATMOSPHERE/ZODIAC/ENTRANCE, preserve newly implemented order dialog and all CTA routes. Source intake complete, no duplicate downloads or work. This commit only updates docs, no runtime or manual deploy.

## LX-V2-HANDOFF-03 Stage A — LANDSCAPE-01 (v2.5.6 Active Post-Letter Handoff) · 2026-11-28
- **Status**: `LANDSCAPE_01_PASS` (Committed & pushed directly to `origin/main`; proceeding to Stage B `WATER-01`).
- **Delivered**:
  - `13` clean native RGBA plates (`414.8 kB` total) in `asset/seasonal/spring-2027/landscape/` derived from `01-environment-source.png` (connected-component isolation, transparent stone bridge arch, fringe decontamination).
  - Selective 3D perspective `HeroLandscapePass` (Pass 0 inside the single shared `WebGLRenderer` of `HeroCreatureStage.tsx`: `1` WebGL context, `16` draw calls, `5,764` triangles) + canonical `HeroSceneAnchors.ts` (`sunHorizon`, `groundLaunch`, `pavilionRoof` width `211.7px`, `stoneBridge`, `goatGround`/`goatNeckPivot`/`goatEye`, `bronzePlinth`/`giftBox` reusing `BRONZE_PLINTH_ANCHOR`).
  - Full Concept 16 Hero redesign (`HeroScene.tsx`, `HeroLandscapeStatic.tsx`): real semantic `<h1>Lộc Xuân / Đinh Mùi</h1>` in deduplicated gold calligraphic `LX Hero Brush` (`KolkerBrush-Regular.ttf`, `brushLoaded: true`, `leakedLetterAssets: []`), Concept 16 CTA bar (`Đặt Quà Ngay` + `Quà Doanh Nghiệp` both verified opening `OrderLetterDialog` at `scrollY: 0` with focus restoration), `0.0 px` open/close shift (`h1DeltaPx: 0`, `ctaDeltaPx: 0`, `pedestalDeltaPx: 0`), genuine 3D truck parallax (`near 236.2px > mid 188.2px > far 94.9px`), and same-scene static/mobile fallback ([LX-V2-LANDSCAPE-01/report.md](../../evidence/loc-xuan-v2/LX-V2-LANDSCAPE-01/report.md)).

## LX-V2-HANDOFF-03 Stage B — WATER-01 (v2.5.6) · 2026-11-28
- **Status**: `WATER_01_PASS` (Committed & pushed directly to `origin/main`; proceeding to Stage C `ATMOSPHERE-01`).
- **Delivered**: Custom GLSL dawn river water shader (`src/ui/scene/shaders/riverWaterShader.ts`) upgraded in-place on Stage A's 3D recessed winding river mesh inside `HeroLandscapePass.ts` (`1` WebGL context, `16` draw calls, `5,764` triangles, `0` errors). Features bounded shoreline mask strictly beneath the transparent stone bridge arch and riverbanks, upstream-to-downstream UV flow with dual-octave quality-tiered capillary ripples, elongated sunrise specular reflection, subtle pavilion/boat lantern reflections, and static fallback on reduced motion ([LX-V2-WATER-01/report.md](../../evidence/loc-xuan-v2/LX-V2-WATER-01/report.md)). No artificial waterfall added (consistent with Concept 16).

## LX-V2-HANDOFF-03 Stage C — ATMOSPHERE-01 (v2.5.6) · 2026-11-28
- **Status**: `ATMOSPHERE_01_PASS` (Committed & pushed directly to `origin/main`; proceeding to Stage D `ZODIAC-01`).
- **Delivered**: Derived `4` clean RGBA atmosphere plates (`54.8 kB` total) in `asset/seasonal/spring-2027/atmosphere/` from `supplement-256/atmosphere/01..04` with edge fade masks (`leftEdgeMaxAlpha: 0`, `topEdgeMaxAlpha: 0` — eliminating `04-mist-drift`'s `x=0` crop seam). Added wide-valley GLSL depth fog & restrained dawn sun shafts (`src/ui/scene/shaders/valleyAtmosphereShader.ts`), slow `18–36s` drifting valley mist & golden-rimmed auspicious clouds replacing old cushion clouds around the Bronze Drum Plinth (`1` WebGL context, `22` draw calls, `5,776` triangles, `0` errors, static fallback verified; [LX-V2-ATMOSPHERE-01/report.md](../../evidence/loc-xuan-v2/LX-V2-ATMOSPHERE-01/report.md)).

## LX-V2-HANDOFF-03 Stage D — ZODIAC-01 (v2.5.6) · 2026-11-28
- **Status**: `ZODIAC_01_PASS` (Committed & pushed directly to `origin/main` at `8920d59050066ec9fcbbe5ca4962c79a5104486e`; proceeding to Stage E `ENTRANCE-01`).
- **Delivered**: Derived canonical left-facing Đinh Mùi 2027 mascot `asset/seasonal/spring-2027/zodiac/goat-dinh-mui-left.webp` (`441×470`, `80.38 kB`, `facing=screen-left`, mirrored once at asset prep with `0` CSS flips, visually clean across burgundy/jade/cream grounds). Built zero-allocation 2.5D triangulated rig (`GoatMeshData.ts` + `GoatMeshRig.ts`: `410` verts, `692` tris, `GOAT_MESH_RIG_UNIT_PASS` with exact `0.000px` hoof displacement, `0.000069%` head/horn stretch, `-32.97px` upward snout lift at `+18°`, damped upward sky-gaze `[-6°, +22°]`, delayed ear flick, gentle `5.0s` breathing & calm blink). Integrated as Pass 3 (`GoatWebGLOverlay.ts`) inside the single shared WebGLRenderer (`1` WebGL context, `24` draw calls, `6,470` triangles, grounded contact shadow on lower-right mossy rock plinth), plus same-source static & mobile `390×844` fallbacks verified via Chrome CDP (`0` errors; [LX-V2-ZODIAC-01/report.md](../../evidence/loc-xuan-v2/LX-V2-ZODIAC-01/report.md)).

## LX-V2-HANDOFF-03 Stage E — ENTRANCE-01 & Final Handoff Completion (v2.5.6) · 2026-11-28
- **Status**: `ENTRANCE_01_PASS` / **`HANDOFF_03_COMPLETE`** (Stages A–E all verified & pushed directly to `origin/main`; **STOPPED cleanly — `HANDOFF-04` NOT executed**).
- **Delivered**:
  - One-shot `0–8.0s` Long Phụng Nghênh Xuân choreography (`animation/engine/EntranceChoreography.ts`) on the single `SeasonalExperienceEngine` rAF loop (`WAIT_READY -> INTRO -> AMBIENT` with session-level settle latch so re-enabling effects or crossing the `30s` loop wrap NEVER replays intro: `after30sWrap = { state: "AMBIENT", playCount: 1 }`).
  - Dragon emerges cleanly from lower-left mossy rock & auspicious cloud corridor (`groundLaunch`, scale `0.24 -> 1.00`), Phoenix launches off the projected Đình Làng pavilion roof (`pavilionRoofWidthPx = 211.7 px`, scale `0.351 -> 1.00`, elevated takeoff wingbeat cadence), and the left-facing Đinh Mùi Goat tracks live Dragon → Phoenix → Reunion with `0.000 px` hoof displacement.
  - All `5` unit suites (`ENTRANCE`, `GOAT`, `DRAGON`, `PHOENIX`, `ORDER_SERVICE`) + `tsc --noEmit` + `vite build` + Chrome CDP final regression PASS (`0` console/page/network errors, `1` WebGL context, `24` draw calls, `6,470` triangles, `leakedLetterAssets: []`, `obsoleteCreatureGlbs: []`, `0.0 px` Hero gift open/close shift, `OrderLetterDialog` 4/4 CTA routes & storage error & truthful demo receipt verified, `1920/1440/1280/390/430` `overflowX: false`, `prefers-reduced-motion` verified; SwiftShader 20.5s steady-state `p50 = 533ms` / `p95 = 599.7ms` explicitly distinguished from unverified hardware GPU; [LX-V2-ENTRANCE-01/report.md](../../evidence/loc-xuan-v2/LX-V2-ENTRANCE-01/report.md)).
- **Next**: Stop for owner visual review and explicit next instruction. Do NOT execute `HANDOFF-04` automatically.

## ACTIVE 2.5.9 — HANDOFF-04
HANDOFF-03 complete at verified main 9c58951c06a2888699b6f3b985f7d625a701a290; author inspected concept-vs-app, entrance and goat screenshots, reports and scene source. Accept technical baseline, not final visual quality. Software SwiftShader ~2fps in reported 20s test; hardware unknown. Next RUN LX-V2-HANDOFF-04 VERSION 2.5.9 ([HANDOFF-04.md](HANDOFF-04.md)): render budget and debug gating first, concept16 composition/lighting, wind/blossom/lantern, VFX, parallax/cinematic, regression. Preserve letter and all current art/rig/entrance; mobile desktop-style entrance not delivered and not required for low tier. No repeat prior tasks or extra artwork assumed, no automatic next batch. Direct-main safe commits. Prompt-only update, no runtime changes or manual deploy.
