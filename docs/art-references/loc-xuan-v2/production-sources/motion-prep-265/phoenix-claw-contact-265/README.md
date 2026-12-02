# PREP-20E — individual claw contact diagnostics

Reuses PREP-20D GLB unchanged. Tracks all 8 rigid talon bones, 42 indexed vertices per claw, at 240 Hz from 0 to 2.1 seconds. Tests planted drift, nearest 3D relief trace, screen-space ridge distance and silhouette overlap after release with no grace. The trace is not a closed roof or collision body. The 0.01 world-unit and 2 px thresholds are diagnostic, not physical acceptance criteria.

Run from the repository root: `node docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/phoenix-claw-contact-265/run.mjs`. This verifies the pinned input and numeric replay against contact-test.json; no new GLB is emitted. The current report was executed in a JS isolate, not the Node CLI. Runtime assets and integration remain HOLD.
