# LX-V2 — Verification and consolidation / 2.0.0

## §08 LX-V2-08 — Release candidate quality gate
Run actual package scripts (README), record exact commands/exit code. Use browser testing skill and available browser tooling. If no Playwright dependency, use existing tool or approved temporary dev setup; do not pretend it is installed. No real purchase/order or deployment. Test desktop 1920×1080,1440×900,1366×768,1280×720; tablet 1024×768,768×1024; mobile 430×932,390×844,360×800. Chrome/Edge plus Firefox/Safari/mobile if available; label untested environments NOT_VERIFIED. No forced all-browser claims.
 
## Visual review
- Baseline and after screenshots at matching viewport/quality/phase; capture initial static and steady loop. Inspect actual video one 30s cycle, or frame series + live observation if video unavailable. Frame at 0,3,8,13,17,22,25,29.9 and loop boundary; mid wing/body deformation, cloud occlusion, reunion; no hiding bad frames. Provide contact sheets of model, texture, pose.
- Check composition/headline/CTA/product safe rect during motion/pointer/scroll; dragon no ellipse/lò xo, head-body consistent, vảy detailed; phoenix feather structure, wing/feather dance visible; swallow real silhouette and wing beat. Trống relief, mountains/mist depth; cành sway, đèn pivot/tassel/light spill, sparkles soft. VFX subordinate to product.
- Show pointer parallax three layers moving different amounts with stable UI, scroll reversible, transition, hover click tap unboxing, product inspect, reduced static composition.
- Visual score rubric (subjective, evidence required): art 10, composition 10, dragon 12, phoenix 10, bird 7, material 8, motion 10, lighting 8, VFX 5, parallax 5, product 5, responsive 5, performance 5 =100. Critical failure cannot be averaged away. Compare baseline, document reasons, no self-awarded pass based on score alone. Owner visual approval remains separate from technical pass.

## Functional & lifecycle
First load/reload, slow network/asset failure, quality switch, rapid hover/re-enter, click lock, tap, keyboard/focus, Escape, scroll rapid/reverse, resize, tab hidden/resume, outside viewport, remount, WebGL failure/context lost if applicable, user motion toggle, OS reduced motion, no horizontal overflow, navigation links, product catalog and personal/corporate order mocked. Console errors, network requests, no request per frame/hover. Check rendering when animation JS fails. Confirm no actual order sent.
 
## Performance
Targets not claims: lab LCP ≤2.5s, CLS ≤0.1, field INP ≤200ms when real field data available (otherwise report lab interaction latency as proxy, not INP claim). Desktop near 60 FPS, midrange mobile ~30 FPS or better under stated test; frame time p50/p95, long tasks, CPU/GPU if tooling available, memory after repeated mounts, bundle & network transferred initial/deferred, cache behavior. Record device/browser/DPR/throttle/run count. Compare same conditions V1 vs V2; target initial decorative assets ~1.5MB, justify deviation. Reduce effects before harming commerce. No fabricated field metrics.

## Consolidation
Remove obsolete V1 ellipse/primitive and other dead renderer code/assets only after verifying no references or fallback dependency. Retain canonical controller, config, registry; clean duplicate timers/CSS/dependencies. No independent V1/V2 production system. Document architecture, ADR and asset licenses; verify typecheck/build and browser regression after cleanup. Commit scoped code/evidence locally; no push/deploy without instruction, no version downgrade. Release candidate PASS only if P0 gates verified; owner visual approval and production deploy are separate, explicitly NOT DONE unless actual evidence.
 
## Final report
ID/version, base/head SHA, skills & tools, file changes, assets & rights, animation clips, before/after screenshots, video/frame evidence, performance conditions, test matrix actual pass/fail/not verified, blocker, remaining risks, next action. Update STATUS. Do not mark incomplete asset or motion as done. 
