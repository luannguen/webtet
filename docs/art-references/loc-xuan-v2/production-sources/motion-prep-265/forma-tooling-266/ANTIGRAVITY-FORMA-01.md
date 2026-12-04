# LX-FORMA-01 — Antigravity execution contract (offline tooling only)
Date: 2026-12-04. Repo: luannguen/webtet. Branch: prep/265-visual-verified.
Baseline sampled strain: 27e4defeab616f6dfb475dc864fd8d647175d338.
Phoenix candidate: phoenix-junction-correction-266/phoenix-junction-corrected-266.glb, Git blob 3555e91150ac94ece0b6d8e888fb2a3d6996a62b.
This is an explicitly authorized tooling experiment, not the production handoff.

## 1. Install and inspect
- Fetch the current prep branch; preserve local changes and record exact HEAD. Clone https://github.com/wrong-nebula/forma.git into an isolated sibling tools workspace, not inside tracked webtet.
- Inspect upstream LICENSE, Cargo.toml, Cargo.lock, README, SKILL.md, AGENTS.md, roadmap and source. Pin an explicit commit SHA or verified release; record version, SHA, dependencies, checksums. As of review the public repository declares GPL-3.0; do not vendor/link/bundle engine code into webtet. Review output provenance and license obligations before distributing anything.
- Prefer native local CLI: cargo build --release --locked from pinned source if lockfile supports it. Inspect build scripts/dependencies first, run without production credentials, with least privileges and bounded resources. If native build unavailable, evaluate exact pinned forma-3d package with verified integrity in isolated tooling workspace; no unpinned npx downloads.
- Record CLI help and capabilities. Optional local stdio MCP using verified executable and actual host config schema; otherwise use shell. No public server, no remote tools, no global settings changes.

## 2. Smoke test and real project fit
- Use verified upstream syntax for a strict simple solid, cut, clearance, section, lint and GLB/PNG export. Independently validate dimensions, units, orientation, manifold edge counts, reproducibility and actual GLB loading. Save commands, source scripts, results, previews and failure logs.
- Read current roof registration and ridge-solid proxy files under motion-prep-265; create an independent static roof/ridge candidate aligned to existing roof art, camera presets, feet and measured coordinates. No guessed physical dimensions presented as measured. Compare original proxy vs candidate, using actual project collision checks, four-view images and browser overlay. Keep candidate isolated.
- Test import/export ONLY on a disposable copy of the existing phoenix GLB; compare skins, JOINTS_0, WEIGHTS_0, inverse bind matrices, animations, channels, textures, materials, UV, normals, alpha, hierarchy and geometry. If any data missing/changed, mark unsupported for rig roundtrip and never use that result as replacement.
- If feasible, generate static collision fixtures or separate accessories for the dragon and phoenix; no organic feather/character remodel or broad boolean union. Test clearance on selected rigid static proxy only; no claims about animated triangle CCD or visual defects from solid lint.

## 3. Integration boundary and gates
- Keep Forma an optional offline asset-authoring tool, invoked by explicit local command; no runtime dependency, no change to package.json/build/Vercel/main, no autopromotion. Store own .forma scripts, adapter if justified, asset manifest, allowed generated candidates and evidence in motion-prep-265/forma-tooling-266. Do not commit binaries, upstream code, caches or external credentials.
- Preserve current GLB and existing animation pipeline. Existing sampled strain report covers 3841 poses, 0 severe and 0 collapse. Re-run verify-fast-strain.mjs (all partitions) and existing regression on any actual rig change; baseline is not a claim of collision-free animation.
- Read collision-screen-41.json: prioritize right-leg/tail intersection during flight (14/41 poses); use current skinned triangle diagnostics, targeted renders and exact pair IDs; Forma may aid static geometry, not substitute animation validation.
- Record PASS/PARTIAL/FAIL per capability. Approve offline tooling only if reproducible output, geometry/camera alignment and license/supply chain review pass. If no measurable advantage, mark NO_ADOPTION and keep current pipeline.
- Commit only reviewed project-authored tooling/candidate/evidence to prep branch. Confirm remote SHA and files. No main merge, no deploy, no final prompt execution. Keep SOURCE_COMPLETE=false, ART_COMPLETE=false, PRODUCTION_READY=false, execution=HOLD until all existing art and browser acceptance gates pass.

## 4. Return evidence
Provide exact upstream version and commit, installed command and output, environment, smoke test metrics, roof overlay and 4-view renders, roundtrip diff, measured usefulness versus current workflow, source/asset manifests, Git commit links, limitations and suggested next decision.
