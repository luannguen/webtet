# LX-V2 — Execution state / active dragon pilot 2.4.2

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


## ACTIVE — Single-asset dragon pilot / 2.4.2
Owner requests one prompt for dragon only, commit and push result for review before other assets. Visual rejection of V2.3.0 still applies; 2.4.1 full-scene recovery is PAUSED. Executed `RUN LX-V2-DRAGON-01 VERSION 2.4.2` on isolated review branch `review/lx-v2-dragon-01` from base `b2d32ecc625009f0a4a79e90bcfd375106d8df8c` (art library `ca957c4ce92fc28dd3f2f9ce895cf136bf05276d`). Produced sculpted 3D Vietnamese dragon candidate (Blender 5.3.0 CLI, Voxel Remesh + 3D shingled keratin scales + tapered ivory belly scutes + groomed silk-wave mane, `Metallic = 0.0`), GLB round-trip verified (`125,430` tris, `3.55 MB`, `9/9` meshes with `COLOR_0`), full transparent render (`1600×1000`), and all 6 mandatory review sheets (`4.51 MB` total review bundle). Production runtime/assets and `main` untouched.
| ID | State | Evidence / gate |
|---|---|---|
| LX-V2-DRAGON-01 | AWAITING_OWNER_REVIEW | docs/evidence/loc-xuan-v2/LX-V2-DRAGON-01/report.md · manifest.json · 01..06 WebPs + candidate/ |
| LX-V2-VISUAL-01..04 | PAUSED | owner has not requested broader execution |

Next only: Joint visual review by owner and ChatGPT on branch `review/lx-v2-dragon-01`. Static appearance only (rigging, flight clip, and production integration intentionally held pending explicit owner approval). No auto-approval, no merge to `main`, no deployment. Preserve unrelated local deletion `asset/raw.zip` in primary workspace. 
