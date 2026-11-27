# Visual Quality Gates (GATE 01 — GATE 12)

Every creative production pass must pass the applicable gates in sequence. Never mask a failed upstream gate with downstream bloom or glow.

| Gate | Name | Mandatory Pass Criteria | Blocking Rule |
|---|---|---|---|
| **GATE 01** | **Art Direction** | Clear visual reference, deliberate palette/typography/material brief, zero generic AI-slop templates. | Block production until aesthetic brief & safe zones are defined. |
| **GATE 02** | **Asset Quality** | Transparent cutouts have zero black/white halos or trapped cavities; verified commercial license & provenance; total web budget respected. | Reject blurry cutouts, watermarked assets, or placeholder clipart. |
| **GATE 03** | **Modeling** | Clean topology, real silhouette readability, non-manifold/flipped-normal check (`blender-asset-qa`), zero primitive blocks masquerading as organic creatures. | Never move to rigging or animation if silhouette/topology fails. |
| **GATE 04** | **Texture & Materials** | Accurate PBR roughness/metalness/normal separation (gold/bronze metallic, lacquer clearcoat, paper matte), zero stretched UVs, KTX2/WebP sized to budget. | Never rely on flat untextured colors for hero craft objects. |
| **GATE 05** | **Rigging** | Logical pivot/hinge/bone placement (wings pivot at shoulders, lids at real rear hinge, lanterns at top cord), clean skin weights with zero mesh tearing. | Never rotate an entire static sprite to fake wing flapping or hinging. |
| **GATE 06** | **Animation** | Continuous motion paths (zero teleport), secondary motion (whiskers/mane/tail/tassels), easing without cheap bounce, conflict-free wrapper separation, full `prefers-reduced-motion` support. | Reject static translation pretending to be serpentine or organic flight. |
| **GATE 07** | **Lighting** | Intentional key/rim/fill hierarchy + meaningful environment reflection on metals; lighting guides visual focus without washing out product detail. | Never use flat excessive ambient light on metallic gold/bronze. |
| **GATE 08** | **VFX** | Pooled particles (fixed allocation cap, clean lifetime recycle), restrained bloom threshold (`luminanceThreshold` selective), atmospheric depth serves readability. | Never use heavy bloom/glow to hide low-quality geometry. |
| **GATE 09** | **Composition** | Strict layer ordering (background → landscape → drum → creatures → product → foreground → UI), Content & Product Safe Zones unobstructed on desktop & mobile. | Block if decorative layers overlap headlines, CTAs, or navigation. |
| **GATE 10** | **Browser Integration** | Clean Vite/TS build, lazy-loaded WebGL chunks, proper Three.js / GSAP / rAF disposal on unmount, single rAF scheduler, zero console or WebGL errors. | Block on runtime errors, memory leaks, or scroll hijacking. |
| **GATE 11** | **Performance** | GPU-composited transforms/opacity, DPR capped `<= 2`, adaptive quality tiers (`high/balanced/low/static`), offscreen & tab-hidden pause, mobile fallback verified. | Block if mobile overheats, overflows horizontally, or stalls main thread. |
| **GATE 12** | **Visual Acceptance** | Verified via multi-timestamp browser screenshots (proving actual live motion) across desktop & mobile viewports, plus interactive flow & keyboard/a11y checks. | Never mark done based solely on build success or single static screenshot. |
