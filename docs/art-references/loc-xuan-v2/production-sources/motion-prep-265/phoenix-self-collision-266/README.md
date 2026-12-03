# ART-08B — Self-intersection triage (HOLD)
Input: pruned Candidate 266, Git blob `0d387155d5f304411d768294d07cfb6a8cd4d17b`.

## Decision
The prior roof-triangle pass is not a self-collision pass. The current model has proper noncoplanar crossings in all sampled poses. Do not reject every crossing: feathers, coverts and leg attachments are intentionally layered, and the original rig already contains crossings at the first pose. No global whitelist or blanket threshold is accepted.

| Priority | Evidence | Repair contract |
|---|---|---|
| P1 | Opposite-leg components: 68 crossing pairs at rest and at 1.50s; 54 at 1.55s; zero at sampled 1.60s onward | Identify exact toe/leg components and solve bilateral grip targets jointly; preserve all eight contact targets, bounded reach, planted drift and roof triangle clearance. |
| P1 | Wing-tail: 541 pairs at rest; 240 at 1.00s; zero at 1.33s in coarse sweep | Fit folded wing and tail independently, preserve wing root, flight silhouette, tail clearance, underside topology and continuous release. |
| P2 | Same-component body and leg crossings | Diagnose deformation around joints; fix weight/geometry where needed without erasing intentional attachment. |
| P2 | Same-side wing layers, tail layers and torso attachments | Classify component-pair contacts and inspect projected seam and visible surface before allowing any intersection. |

Sampled proper crossings are not equivalent to a count of visible defects. Duplicate reverse-winding triangles are excluded (2,896); indexed adjacency is excluded. Coplanar, tangent, closed-volume containment, continuous motion and actual rendering remain open. Classification uses dominant skin weights, not anatomical ground truth.

## Reproduction
`node docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/phoenix-self-collision-266/run.mjs` from repository root. Optional output path must not exist. JavaScript isolate execution completed; Node CLI and browser reproduction not yet executed. Production integration remains HOLD.
