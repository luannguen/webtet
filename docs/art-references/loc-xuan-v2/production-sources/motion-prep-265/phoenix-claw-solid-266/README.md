# ART-03B — actual GLB claw contact diagnostics

Run from repository root: `node docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/phoenix-claw-solid-266/test.mjs`. The runner pins all ten inputs by Git blob SHA and compares the complete numerical report. The existing GLB and ART-03A candidate roof are unchanged.

## Measured result (HOLD)
- 505 decoded poses at 240 Hz, 349 planted and 156 after release; eight claws, 42 indexed rigid vertices per claw.
- Six forward claws have positive minimum vertical gap of approximately 0.079–0.134 world units over the provisional roof footprint. Rear left has a 0.00464 gap; rear right has a 0.01043 penetration. Fixed ankle/contact drift does not prove grip.
- Rear right has five post-release samples inside the candidate roof and six trajectory-chord hit samples. Rear left has zero physical-proxy hits but up to 6.19 px projected silhouette overlap. These are different metrics; do not use projection alone to tune the physical solver.
- Candidate roof dimensions are provisional. The 0.005 world-unit contact tolerance is a numerical hypothesis, not art approval. The model has no calibrated roof material or full roof volume, and vertex/chord tests are not mesh triangle CCD.

## Next fit
1. Preserve the registered crest and evaluate per-foot ankle orientation, toe articulation and attainable two-link IK targets against the calibrated surface; require meaningful supporting contacts, not necessarily all eight tips touching the same plane.
2. Keep the root path and wing timing as the baseline. Blend changes to the foot and toe transforms across release with continuous derivatives; verify no new reach violations, non-leg overlap or tail regression.
3. Rerun this exact diagnostic and four-camera close-ups. Do not hide intersections with mist, change roof dimensions solely to force a passing score, or promote the GLB without visual review.

Execution: actual remote GLB decoded and measured using exact module bodies in JS isolate. Node CLI and browser not run. Source complete=false; production HOLD.
