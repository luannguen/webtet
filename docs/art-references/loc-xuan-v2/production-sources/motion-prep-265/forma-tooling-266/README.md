# LX-FORMA-01 — Optional Offline Forma 3D Tooling (`forma-tooling-266`)

> **Gate Status**: `EXECUTION=HOLD` · `SOURCE_COMPLETE=false` · `ART_COMPLETE=false` · `PRODUCTION_READY=false`  
> **Scope**: Isolated, optional offline static 3D geometry authoring & QA tooling trial. Zero production runtime dependencies; `package.json`, `src/`, `animation/`, `asset/`, `main`, and Vercel remain untouched.

## 1. Upstream Tooling Pin & License Boundary
- **Upstream Repository**: `https://github.com/wrong-nebula/forma`
- **Pinned Version / Commit**: `v0.4.4` (`f5cb42d815fbd62818d0bb5935a55d00fd4b772e`)
- **License**: `GPL-3.0-or-later`
- **Supply-Chain Boundary**:
  - Upstream source, Rust toolchain, compiled binaries (`forma.exe`, `forma-mcp.exe`), WASM packages, and caches live strictly in an isolated sibling tooling workspace outside this repository (`F:\code duan\forma-tooling-ws\`).
  - No Forma engine code is vendored, linked, or bundled into the Lộc Xuân web application.
  - Project-authored `.forma` scripts and static `.glb` geometry outputs are clean offline data assets; review distribution/provenance obligations before any public redistribution.

## 2. Directory Layout
- `ANTIGRAVITY-FORMA-01.md` — Execution contract (pinned).
- `manifest.json` — Version pin, SHA-256 inventory, license & build provenance.
- `REPORT.md` — Full LX-FORMA-01 evaluation report, capability matrix, measured benefits, limitations, and adoption recommendation.
- `mcp-config.local.example.json` — Optional local stdio MCP config template (not applied globally).
- `sources/` — Reproducible project-authored `Forma-Pipe` (`.forma`) scripts.
- `scripts/` — Modular Node/Python offline adapters, independent GLB auditor, capability suite, pavilion roof builder/overlay, phoenix roundtrip audit, dragon detail trial, static QA CLI, and Phase 4 right-leg/tail diagnostic.
- `candidates/` — Isolated offline `.glb` candidates generated strictly from `sources/`.
- `evidence/` — Machine-readable JSON audits, 4-view studio PNGs, website camera overlays, and Phase 4 close-up renders.

## 3. Running Offline Commands
Set `FORMA_BIN` to your local verified `forma` binary (or `FORMA_WASM_CLI` for pinned WASM):

```bash
# Phase 2: 12-item capability verification suite
node docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/forma-tooling-266/scripts/run-capability-suite.mjs

# Phase 3A: Rebuild Dinh Lang roof candidate & compare vs ridge-solid proxy
node docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/forma-tooling-266/scripts/build-pavilion-roof.mjs

# Phase 3B: Disposable copy Phoenix GLB roundtrip audit + static perch fixture
node docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/forma-tooling-266/scripts/audit-phoenix-roundtrip.mjs

# Phase 3C: Dragon static detail trial (offline reference only)
node docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/forma-tooling-266/scripts/evaluate-dragon-details.mjs

# Phase 3D: Standalone static geometry QA check
node docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/forma-tooling-266/scripts/forma-static-qa.mjs <path/to/model.forma> --out-report <report.json>

# Phase 4: Dense Phoenix right-leg vs tail flight intersection diagnostic
node docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/forma-tooling-266/scripts/audit-phoenix-leg-tail.mjs
```

## 4. Explicit Limitations
- **Not a rigging/animation/texturing tool**: Forma drops skins, `JOINTS_0`, `WEIGHTS_0`, `inverseBindMatrices`, animations, image textures, alpha modes, doubleSided flags, and multi-node hierarchies on GLB roundtrip. Never route rigged assets (`phoenix-*.glb`) through Forma.
- **Static QA only**: `forma-static-qa.mjs` checks watertightness, dimensions, clearance, lint, and deterministic GLB export on rigid static geometry only. It does **not** verify animated skin deformation, continuous triangle collision (CCD), or visual art quality.
