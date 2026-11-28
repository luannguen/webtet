# Lộc Xuân — LX-V2 / 2.5.0 ACTIVE — Artwork & Motion

> ACTIVE OWNER POLICY 2.5.3: read [DIRECT-MAIN-253.md](DIRECT-MAIN-253.md) first. Its direct-main release rules override all earlier review-branch / approval / stop-before-integration rules in this file. Existing artistic, scope and technical quality requirements remain.


**Chỉ thực thi mục ACTIVE 2.5.0 bên dưới.** Các mục 2.3.0 bên dưới là lịch sử và đặc tả kỹ thuật kế thừa, KHÔNG phải lệnh chạy hiện tại.

## Historical 2.3.0 baseline (không chạy lại)

Ngày ban hành: 2026-11-28. Trạng thái tài liệu: READY FOR PREFLIGHT; trạng thái nâng cấp ứng dụng: NOT STARTED. Đọc PRECHECK.md trước.
LX-V2 là phiên bản nâng cấp mỹ thuật, không phải package version. Baseline Git ad27ec336814a7b181e61c79ac6624c3c2accb9f khai báo package 3.0.0; không tự hạ hoặc tăng version package.

Bản 2.2.0 được lưu tại commit dcdcabffd4bf78a93e744628259ac6416367b269.

## Lệnh điều phối
Đây là lệnh bằng ngôn ngữ tự nhiên gửi vào Agent chat của Antigravity, KHÔNG phải lệnh terminal, slash command native hoặc script CLI.
- RUN LX-V2-PRE VERSION 2.3.0: xác minh CESP theo registry hiện có, tooling, asset route (không audit lại MIT skill); chỉ preflight, không sửa app.
- RUN LX-V2-00 VERSION 2.3.0: audit và lập baseline sau preflight.
- RUN LX-V2-01 VERSION 2.3.0: art direction, composition, asset gate.
- RUN LX-V2-02 VERSION 2.3.0: production creature assets.
- RUN LX-V2-03 VERSION 2.3.0: creature animation.
- RUN LX-V2-04 VERSION 2.3.0: môi trường, ánh sáng, VFX.
- RUN LX-V2-05 VERSION 2.3.0: parallax, scroll và camera.
- RUN LX-V2-06A VERSION 2.3.0: P0 dựng lại hộp quà và đặc sản 3D, theo từng edition, kiểm tra prototype.
- RUN LX-V2-06 VERSION 2.3.0: tích hợp asset 06A, unboxing và tương tác thương mại.
- RUN LX-V2-07 VERSION 2.3.0: scene editor dev và tối ưu.
- RUN LX-V2-08 VERSION 2.3.0: QA, consolidation, release candidate.
- RUN LX-V2-NEXT VERSION 2.3.0: checkpoint đủ điều kiện tiếp theo.
- RUN LX-V2-ALL VERSION 2.3.0: tất cả checkpoint theo dependency; không bỏ gate; dừng khi hết khả năng thực thi hoặc cần phê duyệt; ghi trạng thái chính xác.
- STATUS LX-V2 VERSION 2.3.0: chỉ đọc và báo cáo trạng thái, không sửa ứng dụng.

## Cách làm
1. Mở workspace webtet hiện có, kiểm tra git status và origin. Không ghi đè local changes. Nếu workspace sạch và đang ở main theo dõi origin/main: git fetch origin rồi git pull --ff-only origin main. Nếu đang ở branch riêng hoặc có thay đổi, đọc các tài liệu từ commit prompt bằng git show <SHA>:<path>, không reset/rebase/checkout cưỡng bức.
2. Đọc README này, COST-AND-TOOLING.md, PRECHECK.md, MASTER.md, STATUS.md và file chuyên môn tương ứng trong bảng dưới. Đọc DESIGN.md, PRODUCT.md, rule hiện có và các skill liên quan. Dùng skill đã cài, không tự cài lại hàng loạt.
3. Thực hiện checkpoint, không chỉ trả lời roadmap. Ghi evidence, trạng thái, blocker và checkpoint tiếp theo vào STATUS.md. Giữ tài liệu phiên bản này bất biến ngoài STATUS.md; thay đổi yêu cầu phải có version mới và changelog.
4. Chỉ commit các thay đổi thuộc checkpoint đã kiểm tra; không commit secrets, vendor repos, raw cache hoặc tài sản chưa rõ quyền. Không push/deploy production hoặc mua asset khi chưa được yêu cầu. Nếu được yêu cầu push, dùng branch phù hợp và không force-push.
5. Đọc lại STATUS.md khi mở session mới, xác minh Git diff và evidence thay vì tin trạng thái cũ một cách máy móc.

| Mã | File thực thi | Dependency |
|---|---|---|
| LX-V2-PRE | PRECHECK.md | none |
| LX-V2-00 | MASTER.md §00 | PRE (web-ready subset) |
| LX-V2-01 | ASSETS.md §01 | 00 |
| LX-V2-02 | ASSETS.md §02 | 01 |
| LX-V2-03 | MOTION.md §03 | 02 |
| LX-V2-04 | MOTION.md §04 | 01; các liên kết creature chờ 03 |
| LX-V2-05 | MOTION.md §05 | 01; choreography hoàn thiện sau 03 |
| LX-V2-06A | PRODUCT-3D.md | 00, 01; local Blender or quality-proven asset route |
| LX-V2-06 | INTERACTION.md §06 + PRODUCT-3D.md | 00, 01; 06A for full PASS |
| LX-V2-07 | INTERACTION.md §07 | 03,04,05,06 |
| LX-V2-08 | QA.md §08 + PRODUCT-3D.md | 00–07 incl. 06A |

PRE, 00–08 và 06A là các checkpoint của một codebase, không phải nhiều bản ứng dụng. Khi asset bị BLOCKED có thể làm 04/05/06 độc lập, không đánh dấu toàn bộ 04/05/06 PASS nếu phần phụ thuộc còn thiếu.

## Lệnh terminal đã xác định từ package.json baseline
```sh
git status --short
git remote -v
git log -1 --oneline
npm ci
npm run typecheck
npm run build
npm run dev
# terminal khác, sau build:
npm run preview
```
Dev: http://127.0.0.1:5173 ; preview: http://127.0.0.1:4173. Kiểm tra lại scripts và lockfile ở HEAD trước khi chạy. npm ci chỉ khi cần cài dependency lockfile đã audit; không chạy script không rõ nguồn. Hiện chưa có npm test/lint trong baseline, không giả báo pass. generate:models và generate:materials hiện có nhưng KHÔNG chạy mù vì có thể ghi đè asset; audit trước, staging riêng, kiểm tra diff. Không có lệnh CLI Antigravity giả định.

## Changelog
- 2.3.0 (2026-11-28): add mandatory product modeling checkpoint LX-V2-06A, PRODUCT-3D.md; replace low-detail gift box and interior vessels across Hero, Chapter 04 and collection; edition-specific contents, visual/runtime gates. Retains local-first budget and no repeat MIT skill audit.
- 2.2.0 (2026-11-28): local-first / no additional paid services; giữ Blender GPL miễn phí, CLI offline, không MCP/paid API; bỏ audit lại MIT skill đã cài theo quyết định owner; giữ quyền sử dụng asset mới; giảm context, render preview theo batch, retry có giới hạn. Đọc COST-AND-TOOLING.md.
- 2.1.0 (2026-11-28): CESP review, PRE, tooling và prototype gate. Bản này còn tại commit 6dfeb4cfac2ce058449802e54d49f469f81d9581.
- 2.0.0: hợp nhất yêu cầu mỹ thuật, sinh vật, ánh sáng, VFX, parallax, unboxing, scroll, QA và checkpoint từ các prompt trước; thích ứng kiến trúc repo thực tế. Thay thế prompt chat cũ cho phạm vi nâng cấp này.

## Bắt đầu được khuyến nghị (Antigravity đã cài CESP)
Mở lại workspace / tạo cuộc hội thoại mới để refresh skill discovery. Nếu thiếu auto recognition, đọc trực tiếp orchestrator và references, báo MANUAL_READ, không claim RECOGNIZED. Dùng RUN LX-V2-PRE VERSION 2.3.0 trước RUN LX-V2-ALL. ALL/NEXT chạy PRE nếu chưa có evidence hiện hành. PRE có thể hoàn tất review nhưng báo capability creature BLOCKED; không chặn web-only tasks vì Blender thiếu. Dùng RUN LX-V2-02 VERSION 2.3.0 sau khi Blender/asset route đủ điều kiện. Không coi PRE pass là visual pass.

## Chính sách thực thi tiết kiệm chi phí (owner decision 2.3.0)
Blender là phần mềm miễn phí, chạy local, không dùng AI token cho bản thân modeling/render/export. Agent Antigravity vẫn dùng quota khi đọc/viết code, gọi tool và đánh giá ảnh; không hứa 0 token cho cả workflow. Chi phí phát sinh dịch vụ/asset/AI overage mặc định 0, không tự bật credit trả phí. Không audit lại MIT của 99 upstream skills đã cài; không cài lại, không quét lại 310 skill, không biến notice remediation thành gate. Giữ provenance asset mới. Chỉ đọc 1–3 skill mỗi subtask. Dùng Blender 5.2 LTS CLI (owner cài trước hoặc cho phép cài riêng), Three.js/Canvas/CSS/engine sẵn có. Đọc COST-AND-TOOLING.md để biết lệnh và giới hạn. RUN LX-V2-ALL tiếp tục phần độc lập nếu thiếu Blender.

## Bổ sung P0 — Product 3D (2.3.0)
Đọc PRODUCT-3D.md bắt buộc cho 06A, 06 và 08. Đây là thay đổi chất lượng asset, không chỉ animation: model hộp mở ở Chương 04 (#ben-trong-hop) đang là primitive, sáu khối/hũ đơn giản; thay model và nội thất, đồng bộ Hero và toàn bộ phiên bản. RUN ALL/NEXT phải xét 06A sau 00/01 (có thể song song creature 02/03); 06A BLOCKED không được coi 06/08 hoàn thành. Không lặp PRE hoặc checkpoint đã pass nếu inputs unchanged; thêm delta check về product asset. Không dùng ảnh chung cho mọi edition nếu không đúng nội dung.


## Visual recovery 2.4.0 — SUPERSEDED by 2.4.1
V2.3.0 engineering implementation is retained at 1668daeb9d94c6c006359b71057af5d9edddd7b5. Owner rejected the visual result after viewing two screenshots. Do not run LX-V2-ALL 2.3.0 again. Prior visual remediation contract: [VISUAL-RECOVERY.md](VISUAL-RECOVERY.md) (2.4.0). Existing 2.3.0 documents remain the baseline for functionality and scope; this addendum overrides conflicting asset-production/rendering/visual acceptance instructions. 
- RUN LX-V2-VISUAL-01 VERSION 2.4.0 — static art direction and reference proof only; stop for owner review.
- RUN LX-V2-VISUAL-02 VERSION 2.4.0 — production asset realization only after explicit approval of a named 01 concept.
- RUN LX-V2-VISUAL-03 VERSION 2.4.0 — motion/compositing, interaction and focused regression after approved asset proof.
- RUN LX-V2-VISUAL-04 VERSION 2.4.0 — visual acceptance, performance & consolidation after 03.
- STATUS LX-V2-VISUAL VERSION 2.4.0 — read status, no changes.
Do not use ALL to bypass review. No repeated CESP/MIT/preflight audit; retain zero additional paid services. This is the same application/codebase, not a new version of the app.

## Historical 2.4.1 — Reference-driven visual recovery (paused by owner)
2026-11-28. Art library is now in Git at ca957c4ce92fc28dd3f2f9ce895cf136bf05276d (art commit 404f602, merged). All 13 WebP Git blob IDs match the author's local reference originals, whose SHA-256 values match manifest.json. Do not re-download or recreate the board library.
**Prior contract:** VISUAL-RECOVERY.md (2.4.1) + ART-REFERENCE-CONTRACT.md (2.4.1). Read STATUS.md for state. Artwork: ../../art-references/loc-xuan-v2/ (manifest, README, 01–13). Older 2.3.0 files remain constraints on functionality, not instructions to restart.
- RUN LX-V2-VISUAL-01 VERSION 2.4.1 — inspect image references visually, produce one coherent static reference-driven prototype, stop for owner review.
- RUN LX-V2-VISUAL-02 VERSION 2.4.1 — production layers/model/texture after owner approves named prototype.
- RUN LX-V2-VISUAL-03 VERSION 2.4.1 — actual animation, VFX, parallax, interaction and layout regression.
- RUN LX-V2-VISUAL-04 VERSION 2.4.1 — final QA, owner approval separate.
- STATUS LX-V2-VISUAL VERSION 2.4.1 — read-only.
Do not run ALL or old version. Do not interpret adding artwork to Git as aesthetic approval of implemented UI. Preserve local D asset/raw.zip (reported by owner) and all other unrelated changes; no reset, no stage -A, no auto-deploy. Use git fetch origin and safe fast-forward only when appropriate; otherwise read pinned docs without discarding local work. No repeat MIT audit, no reinstall, no paid services. No production source changes in 01. 


## Historical 2.4.2 — Single-asset dragon pilot (rejected)
Owner decision 2026-11-28: do not redesign all assets in a single prompt. Start with dragon only, commit reviewable result to Git, owner and reviewer inspect before next task. This overrides the broader 2.4.1 scope; no full hero redesign, no phoenix, bird, drum, landscape, flower, lantern, product or FX changes.
- **RUN LX-V2-DRAGON-01 VERSION 2.4.2** — [DRAGON-01.md](DRAGON-01.md), create actual dragon asset candidate and visual proof, commit and push to review branch, STOP.
- **STATUS LX-V2-DRAGON VERSION 2.4.2** — read-only report.
No DRAGON-02 or other asset is authorized by this command. No ALL/NEXT autopilot. Prior visual recovery checkpoints remain paused, not passed. Reference library at docs/art-references/loc-xuan-v2/. The active prompt is DRAGON-01.md alone, with relevant dragon reference traits and cost constraints inherited from 2.4.1. Use review branch review/lx-v2-dragon-01 (or a clearly reported non-conflicting review branch), never merge/deploy automatically. Evidence must be committed/pushed, not only stored in ignored staging. Preserve local D asset/raw.zip and unrelated changes. Do not stage all. 

## Historical 2.4.3 — Artwork-first dragon recovery (integrated)
DRAGON-01 candidate ba0bbcabcb81a4db8afd59e7136fc168b365e11a is visually rejected by owner. Preserve its review branch; do not rerun build_dragon_v24.py or build_dragon.py. No production changes. Active command: **RUN LX-V2-DRAGON-02 VERSION 2.4.3** (only [DRAGON-02.md](DRAGON-02.md)). This task uses independent, high-quality dragon artwork as source, not another procedural animal mesh. The included [prepare_dragon_art.py](tools/prepare_dragon_art.py) prepares a genuine alpha image and review sheet; it cannot create artwork. If source missing, return BLOCKED_ARTWORK and exact source-generation prompt; no further Blender attempts. Commit/push review outputs on review/lx-v2-dragon-02, stop before integration/animation. No ALL/NEXT; no other object, extra paid service, reinstall, MIT audit, merge/deploy. Preserve unrelated local changes including raw.zip deletion.

## ACTIVE 2.5.0 — Incremental artwork + motion
Owner confirms DRAGON-02 deployed and working, delegates technical/art decisions to ChatGPT. Existing production commit f505e411a2a30e637db6719c1ddae144124118cf is the live baseline. Do not rerun older ALL/NEXT or redo dragon art. Canonical execution: [WORKFLOW-250.md](WORKFLOW-250.md), [DRAGON-03.md](DRAGON-03.md), [PHOENIX-01.md](PHOENIX-01.md), [ASSET-FX-ROADMAP.md](ASSET-FX-ROADMAP.md). Earlier docs are historical/functional constraints, not executable tasks unless referenced by active contract.
- RUN LX-V2-DRAGON-03 VERSION 2.5.0 — ONLY dragon movement/targeted fallback fix; current next task.
- RUN LX-V2-PHOENIX-01 VERSION 2.5.0 — ONLY phoenix art candidate; issued after dragon review or explicitly instructed as independent task.
- STATUS LX-V2 VERSION 2.5.0 — read-only.
No all-at-once execution. Each task on isolated review branch, commit and push evidence and code scoped to task, stop. ChatGPT reviews then integrates/merges/deploys approved candidates as delegated; Antigravity does not merge main or deploy directly. No self-approval. User can inspect live after each accepted change. No new paid services, no reinstall, no MIT re-audit. Preserve unrelated local work and raw.zip deletion. Future IDs in roadmap are planned, not yet released executable prompts.


## 2.5.1 — Approved cinematic landscape and interactive commerce extension
Owner approved new Hero concept in chat 2026-11-28: sunrise over Vietnamese river valley, layered detailed mountains, village and warm-lit pavilion/bridge, blossoms and lanterns, gift on bronze pedestal; requests Đinh Mùi 2027 goat mascot, sophisticated unboxing and handwritten letter order experience. This extension does NOT replace or interrupt the currently running DRAGON-03 VERSION 2.5.0 or change PHOENIX-01 VERSION 2.5.0. Keep per-task review branches and existing approved art. No ALL.
- [CINEMATIC-CONCEPT-251.md](CINEMATIC-CONCEPT-251.md): approved concept description and global art constraints; source image supplied separately by owner if needed.
- RUN LX-V2-LANDSCAPE-01 VERSION 2.5.1 — [LANDSCAPE-01.md](LANDSCAPE-01.md), hybrid real 3D environment proof.
- RUN LX-V2-ZODIAC-01 VERSION 2.5.1 — [ZODIAC-01.md](ZODIAC-01.md), goat artwork and placement.
- RUN LX-V2-UNBOX-01 VERSION 2.5.1 — [UNBOX-01.md](UNBOX-01.md), cinematic continuous opening, preserve real 3D interaction.
- RUN LX-V2-LETTER-01 VERSION 2.5.1 — [LETTER-01.md](LETTER-01.md), functional handwritten order dialog instead of scrolling to form.
These are ready scoped prompts, NOT authorization to launch all simultaneously. ChatGPT reviews ongoing DRAGON-03 and selects next command. Each uses WORKFLOW-250.md for scoped review, cost, Git and QA. No merge/deploy by Antigravity. Existing 2.5.0 task version remains pinned. New concept image not included in this docs-only commit; use owner-supplied WebP and existing 08-landscape.webp, never flatten the UI screenshot into production.

## 2.5.2 — Concept intake and prepared follow-on tasks
Owner placed the two newly generated landscape/letter concepts in local docs/art-references/loc-xuan-v2/. They are not yet tracked remotely at cc57b39a. Next handoff must include RUN LX-V2-CONCEPT-SYNC-01 VERSION 2.5.2 ([CONCEPT-SYNC-01.md](CONCEPT-SYNC-01.md)), independent docs-only commit/push. See [NEXT-HANDOFF-252.md](NEXT-HANDOFF-252.md). [CONCEPT-VISUAL-252.md](CONCEPT-VISUAL-252.md) binds new visual refs to existing landscape and commerce prompts. [NEXT-CHECKPOINTS-252.md](NEXT-CHECKPOINTS-252.md) contains individually executable future task contracts, not ALL. Current DRAGON-03 2.5.0 untouched; prior existing commands retain versions. Wait for current result before new execution. No source changes or deploy by prompt author.

## ACTIVE 2.5.3 — Direct main + Long Phụng Nghênh Xuân
Owner no longer requires per-checkpoint review or ChatGPT merge. Antigravity completes safe verified scoped work and pushes main itself under DIRECT-MAIN-253.md. New [ENTRANCE-01.md](ENTRANCE-01.md) coordinates ground-to-sky dragon, roof-to-sky flapping phoenix, goat gaze, after creature/landscape/goat dependencies. Existing task versions unchanged; no restart DRAGON-03. CONCEPT-SYNC-01 in progress per prior handoff; publish its scoped result to main directly. Next PHOENIX-01 -> PHOENIX-02 -> SWALLOW/BRONZE -> LANDSCAPE -> ZODIAC -> ENTRANCE-01; later environment/commerce as planned. Only execute explicitly requested scope/sequence. New mascot concept is optional 16-zodiac-hero-concept if locally available; not yet committed by author.

## Latest owner concept replacement
`Lộc Xuân Đinh Mùi 2027.png` is the owner-reported local replacement for the old no-goat Hero concept. Next Antigravity handoff must include mandatory sync to main as 16-zodiac-hero-concept.png under the latest instruction in [CONCEPT-SYNC-01.md](CONCEPT-SYNC-01.md). Use 16 as primary Hero reference; 14 is historical only and not required if absent; 15 letter remains independent. Local bytes not yet verified or committed by prompt author. No runtime change.

## Next executable command
RUN LX-V2-HANDOFF-01 VERSION 2.5.3 — [HANDOFF-01.md](HANDOFF-01.md), scoped sequence concept reconciliation/mandatory 16, phoenix art, phoenix motion; direct main after each verified stage. No ALL.

## ACTIVE 2.5.4 — source gate
Read [ART-SOURCE-GATE-254.md](ART-SOURCE-GATE-254.md) first. Owner requires ChatGPT/owner supplied standalone art, not Antigravity inventing new principal visuals. HANDOFF-01 stage A is already published at f9b00124f61b6933fbeece4db32ba6a4bc306f0d. B/PHOENIX-01 waits for actual independent source; C depends on B. Preserve any local work, do not automatically revert published results. Existing DRAGON-03 remains. Direct-main technical publication unchanged. No new artwork created by this documentation update.

## ACTIVE 2.5.5 — supplied source intake and resume
Owner reports extracting PNG Artwork Source Pack 2.5.4 into a nested original workspace directory. Execute [HANDOFF-02.md](HANDOFF-02.md) first; normalize/verify 19 source files, commit source library directly to main, resume Phoenix from supplied sources, then independent Swallow/Bronze tasks. Previous PHOENIX-01 local ac7be924 preserved; technical reuse only, no old generated art publish. Native crop visual trial exception is scoped to actual quality gate, not waiver of master provenance or alpha. Missing/unsuitable art remains blocked; independent authorized tasks may continue. Concept 16 and ENTRANCE-01 remain canonical. Direct-main unchanged. No runtime change by prompt author. Local extraction not independently verified yet.

## ACTIVE 2.5.6 — HANDOFF-03
HANDOFF-02 complete on verified main a9114b570b51c1ea7a700cc942cc04652dbf1d3a, source 19 images canonical, concept 16 active, dragon/phoenix/swallow/plinth retained. Agent reports tests passed and production bundle updated; author inspected stage C/E screenshots, not independently benchmarked. Next command RUN LX-V2-HANDOFF-03 VERSION 2.5.6 ([HANDOFF-03.md](HANDOFF-03.md)): LANDSCAPE-01 -> WATER-01 -> ATMOSPHERE-01 -> ZODIAC-01 -> ENTRANCE-01 subject to actual source/dependency gates. Correct old burgundy-heavy scenery and oversized product/plinth proportions, preserve stable layout when opening, real hybrid depth and canonical projected anchors. Goat/cloud source checkerboard is baked RGB; no fake alpha or whole-body gaze. Full coordinated entrance only after actual ground/roof and gaze ready; safe partial accurately labelled. Direct-main publication after each passing stage, no repeated source intake or prior tasks. No runtime or deploy by prompt author in this update.

## Letter art source preparation (2.5.7, docs-only)
Owner requested prepare paper/envelope/pen/wax seal/decor before landscape execution. [LETTER-SOURCE-01.md](LETTER-SOURCE-01.md) defines optional independent source-only intake of Loc_Xuan_Letter_Artwork_Source_257.zip into production-sources/letter-257/. It contains 15 source assets (11 PNG, 4 SVG) with manifest/README; not yet on main or verified extracted. Actual font binaries already in asset/fonts/letter; do not duplicate. Candidate pen nib anchor and envelope layers are described, not runtime tested. Concept 15 still canonical. LETTER-01 remains future task; HANDOFF-03 2.5.6 unchanged. Do not integrate letter assets in landscape checkpoint. No runtime changes by author.

## Actual letter UI execution (2.5.7)
Owner distinguishes supplied stationery assets from replacing the old form. New [LETTER-IMPLEMENT-01.md](LETTER-IMPLEMENT-01.md) is separately invokable: RUN LX-V2-LETTER-IMPLEMENT-01 VERSION 2.5.7. Requires verified letter-257 sources; intake first if missing, reuse if complete. Implements real letter dialog from every order CTA, removes old editable form, caret-following pen, envelope/seal animation and truthful local-demo confirmation. Current useOrderFlow still scrolls #dat-qua; orderService currently reports success even if storage write fails and persists only a summary; fix within scoped letter runtime. Direct-main policy, no manual review. This is a documentation change only; no new artwork, application code, runtime testing or deployment by author. HANDOFF-03 remains independent, unchanged.

## ACTIVE 2.5.9 — HANDOFF-04
HANDOFF-03 complete at verified main 9c58951c06a2888699b6f3b985f7d625a701a290; author inspected concept-vs-app, entrance and goat screenshots, reports and scene source. Accept technical baseline, not final visual quality. Software SwiftShader ~2fps in reported 20s test; hardware unknown. Next RUN LX-V2-HANDOFF-04 VERSION 2.5.9 ([HANDOFF-04.md](HANDOFF-04.md)): render budget and debug gating first, concept16 composition/lighting, wind/blossom/lantern, VFX, parallax/cinematic, regression. Preserve letter and all current art/rig/entrance; mobile desktop-style entrance not delivered and not required for low tier. No repeat prior tasks or extra artwork assumed, no automatic next batch. Direct-main safe commits. Prompt-only update, no runtime changes or manual deploy.

## ACTIVE 2.6.0 — HANDOFF-05
HANDOFF-04 complete at dff30be83c581541c6155ba793e5f4e2e39db871; production alias verified READY on same SHA, author checked raw performance/prod JSON and existing product source/code. Lighting ON/OFF and high screenshots identical Git blob; retest evidence before product work, not claim lighting defect until verified. Full scene comparison PNGs not accessible through connector; visual acceptance remains open. Next RUN LX-V2-HANDOFF-05 VERSION 2.6.0 ([HANDOFF-05.md](HANDOFF-05.md)): audit and scoped lighting QA, one Sơn Son pilot using existing four GLBs/art and catalog, then premium variants and continuous reversible real unboxing, regression. Current closed/open images differ in viewpoint/design, state jumps .65/1/0; replace discontinuity only with credible matched asset pipeline. No new principal art generation; report missing standalone sources if necessary, independent engineering can continue. Keep scene and letter, direct-main safe stages. No author runtime edits or new art/deployment in this prompt commit. Hardware FPS still unverified. Stop after HANDOFF-05.

## ACTIVE 2.6.1 — HANDOFF-06
Verified main 65eeff8be5cb07b591d232322d22c71a868989e8, Vercel READY same SHA, inspected actual lighting/product/unbox/prod boards and raw QA and strip source. HANDOFF-05 technical baseline accepted; lighting evidence corrected. Next RUN LX-V2-HANDOFF-06 VERSION 2.6.1 ([HANDOFF-06.md](HANDOFF-06.md)): visual composition whole site, gift contact/scale and same-edition presentation consistency, strip loading/ghosting quality, mobile hierarchy, letter polish and integrated UX. No rerun models or source intake, preserve original art, no backend/payment. Software active 3D remains slow (10.322s TTI), hardware unknown; final performance separate HANDOFF-07. Prompt-only author update; no runtime/deploy or independent browser tests. Direct-main safe stages, stop after HANDOFF-06.

## ACTIVE 2.6.2 — HANDOFF-07
HANDOFF-06 complete at verified main bec111e1a9c492719a45d4c0ecb2bec6178a005c, Vercel READY same SHA. Author inspected all four compact proof boards, raw benchmarks, current order service/DTO, index.html and vercel config; technical baseline accepted, owner visual signoff pending. Hardware UHD620 reported balanced 58.70fps, high33–39fps, product viewer58–60fps (rAF not unique renders). Next RUN LX-V2-HANDOFF-07 VERSION 2.6.2 ([HANDOFF-07.md](HANDOFF-07.md)): comparable real rendering/network/resource profiling, privacy/storage hardening, deployment headers, accessibility/compatibility, accurate demo metadata/noindex and final release QA. Current demo persists raw name/phone; minimize and migrate with scoped tests. Context loss proof needs visible before/after, not just element existence. No new art/models/backend/payment, no commercial release claim. Prompt version not app semver. No author runtime edit/deploy; stop after demo release candidate.

## ACTIVE 2.6.3 — visual demo priority (owner override)
Owner clarified project is frontend practice/demo, not business. HANDOFF-07 2.6.2 DEFERRED until owner authorizes; do not execute performance/security/SEO release campaign now. Next RUN LX-V2-HERO-VISUAL-RECOVERY-01 VERSION 2.6.3 ([HERO-VISUAL-RECOVERY-01.md](HERO-VISUAL-RECOVERY-01.md)): normalized concept16 calibration, actual full Hero frame, upright Sơn Son pilot and low wide drum, visible sun/lighting and cohesive landscape/cloud/lantern/framing, actual fresh-load dragon from ground + phoenix from roof with size growth and goat gaze, demo visual QA. Use existing engine/art, no full concept screenshot as background, no reruns, no blanket performance downgrade. Owner-reuploaded concept same visible design but different file hash; preserve canonical source and compare if available. No author runtime edit/deploy. Owner aesthetic signoff still pending.
