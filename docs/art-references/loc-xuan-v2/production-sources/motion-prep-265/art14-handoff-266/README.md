# ART-14A/B — Candidate inventory and build preparation

Production HOLD. This is a verification candidate, not a production integration instruction. No deployment.

- Baseline: 60713ea265e08a93af5f366897bf48aee864e0e8
- 47 pinned binary resources across 8 inspected source modules. 94 local import edges resolve at the baseline. See inventory.json for exact sizes and Git blob SHA-1.
- Fixed undefined GLSL pow on negative inputs in valley fog, nested relief material discovery, and hidden-pass uniform multiplication. Corrected readiness of reduced-motion playback and resize guard.
- The earlier PREP-265 browser verification is historical, not current candidate evidence.

## Local verification (repository root)

1. `npm ci`
2. `node docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/art14-handoff-266/verify-inventory.mjs`
3. `node --test docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/scene-director-266/scene-director.test.mjs docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/scene-performance-266/performance.test.mjs docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/cinematic-vfx-266/vfx-math.test.mjs docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/valley-atmosphere-266/atmosphere-look.test.mjs docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/pavilion-lookdev-266/roof-bake.test.mjs`
4. `npm exec -- vite build --config docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/art14-handoff-266/vite.lab.config.ts` (separate .art14-lab-dist output; never deploy)
5. `npm run dev` then open /docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/index.html?scene=cinematic266&quality=auto&t=0.

## Unresolved gates
Actual Node test and Vite build results, shader compile, full fresh-load browser evidence, motion video, mobile FPS, original missing folded/underside art and complete valley art. Partial roof is not full architecture. Inventory is intentionally bounded, not a complete graph. No handoff prompt or production readiness claim until the resource and acceptance gates have been resolved.
