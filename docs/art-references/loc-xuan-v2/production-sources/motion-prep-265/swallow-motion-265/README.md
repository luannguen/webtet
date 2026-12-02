# PREP-07 / layered swallow motion — HOLD
Actual offline render generated from existing native glide source (not new independent art). Initial connected mesh failed at larger amplitudes and produced a weak flutter; do not use that candidate. Separate torso and two visible wing textures with fixed shoulder pivots and delayed span bend produced 32 distinct rendered poses, common body anchor, no nonzero alpha at cell borders, 181 sampled phases per amplitude. The angle is a numerical projected rotation parameter, not measured physical anatomy. Inspect the known small wing-root collar seam on downstroke and only use as limited-view candidate. Do not claim hidden surfaces, full 3D roll or flight integration.
## Reproduce
From repo root, set a separate writable output directory; run with the existing Python environment with Pillow/NumPy/OpenCV/SciPy, no paid tools.
```
python docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/swallow-motion-265/prepare_alpha.py OUTPUT_DIR docs/art-references/loc-xuan-v2/production-sources/swallow/04-glide-crop.png
python docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/swallow-motion-265/build_swallow_layers.py OUTPUT_DIR
```
Verify source SHA and output dimensions, fixed anchor, 32 unique decoded cells, seam continuity and alpha. Byte exact hashes are local reference (encoder versions may change compressed bytes); never substitute the old atlas silently. Output binaries are currently local only, not committed, because file read supplies opaque image references rather than raw bytes. Scripts committed as exact tested Git blobs. See preparation-report.json for measured results and expected bytes. User receives candidate ZIP for inspection; not an Antigravity execution request.
Use actual scene flight trajectory and phaseIntegral in eventual integration, no independent loop or pose crossfade; test apparent direction and scale. Keep all runtime unchanged. Execution remains HOLD until the complete source and visual integration gates pass.

## Exact ZIP publication (still HOLD)
15 archive members, all 14 declared SHA-256 values verified. Archive SHA-256: 43289b9a71a8b24b90a4e924d8f5388e5beb6e3eec46ece1bb1f36ce8e87df9a. Container cannot resolve github.com, GitHub connector requires actual Base64 rather than local file reference; binary publication remains BLOCKED. Do not interpret scripts/manifest as published binary outputs. 
Optional source-only publication from a Git-authenticated workstation, after obtaining these scripts, from repo root:
```
python docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/swallow-motion-265/publish_candidate.py "PATH_TO/Loc_Xuan_Swallow_Motion_Candidate_265.zip" --publish
```
Uses isolated detached worktree from origin/main, verifies actual ZIP, stages exact new paths, fast-forward push, checks remote SHA. Original worktree preserved. Local bare repository test with actual pack PASS, 12 new files, rerun idempotent, corrupt ZIP/conflicting file rejected. Real remote push NOT performed here. No Antigravity, no runtime edits; Git integration may trigger Vercel deployment on docs-only push. ChatGPT must verify final remote tree before marking source publication complete. 
