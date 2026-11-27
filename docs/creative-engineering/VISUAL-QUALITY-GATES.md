# CESP Visual Quality Gates (GATE 01 — GATE 12)

Shared mandatory quality-control workflow for all Creative Engineering tasks. Canonical copy also stored inside `.agents/skills/creative-engineering/references/visual-quality-gates.md`.

```text
GATE 01 — Art Direction          (Brief, visual ref, zero AI slop)
GATE 02 — Asset Quality          (Clean alpha, provenance, size budget)
GATE 03 — Modeling               (Real silhouette, topology, zero primitive creatures)
GATE 04 — Texture & Materials    (Accurate PBR maps, UVs, color space)
GATE 05 — Rigging                (True hinges/shoulder pivots/skin weights)
GATE 06 — Animation              (Continuous paths, secondary motion, reduced-motion)
GATE 07 — Lighting               (Key/rim/env reflections, no flat ambient wash)
GATE 08 — VFX                    (Pooled particles, selective bloom, no glow cover-up)
GATE 09 — Composition            (Strict z-layers, Content & Product Safe Zones)
GATE 10 — Browser Integration    (Single rAF, proper disposal, 0 console errors)
GATE 11 — Performance            (GPU transforms, DPR cap, adaptive quality tiers)
GATE 12 — Visual Acceptance      (Multi-timestamp motion screenshots, desktop + mobile)
```

## Non-Negotiable Enforcement Rules
1. Never advance to rigging or animation while **GATE 03 (Modeling)** or **GATE 02 (Asset Quality)** fails.
2. Never mask low-craft meshes or rough cutouts with bloom, fog, or glow (**GATE 07/08**).
3. Never treat `vite build` exit code 0 as graphical quality approval (**GATE 12**).
4. Never evaluate motion quality from a single static screenshot — require at least two timestamps or video evidence (**GATE 06/12**).
5. Never substitute rough primitive boxes/cylinders for organic creatures (dragon, phoenix, swallows) and claim photorealism (**GATE 03**).
