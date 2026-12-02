# PREP-15 — Phoenix takeoff reference / HOLD
Reuses the existing motion math and real repository model; does not replace the 2D artwork or production renderer.
- `takeoff-reference.mjs`: deterministic crouch, planted feet, push, release, tuck, climb, 8-second C1 ambient transition. Two-link IK rejects unreachable targets. Wing phase is integrated independently of flight path.
- `test-takeoff.mjs`: numerical regression over 2,401 samples and transition boundaries. Run `node test-takeoff.mjs` from this directory.
- `takeoff-test.json`: evidence from execution of the same module bodies in one JS isolate (imports/exports stripped for execution; native Node module invocation not performed here).
- `existing-model-audit.json`: inspection of the actual existing GLB JSON chunk, not a new model.
The existing 3D phoenix has independently articulated wings and tail, but no leg/foot joints; source mesh construction also has no talon/leg geometry. It is a possible source for matching multi-view poses, not proof of the accepted painted visual style. The numeric rig is a synthetic reference, NOT a calibrated skin/foot model. Do not render skeleton as final art. Actual painted folded perch and wing underside, matching hidden surfaces, leg mesh/skin, roof collision/tail clearance and rendered transition acceptance remain required. No runtime wiring or prompt authorization.
