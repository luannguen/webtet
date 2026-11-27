# CESP Tooling Readiness & Windows Blender/MCP Setup Guide

## 1. Local Environment Audit (`2026-11-28`)

| Tool / Component | Detected State | Version / Path | Readiness |
|---|---|---|---|
| **Operating System** | Installed | Windows NT `10.0.26200.0` (Windows 11) | READY |
| **Antigravity Desktop** | Installed | `v1.107.0` (`%LOCALAPPDATA%\Programs\Antigravity`) | READY |
| **Git** | Installed | `2.51.2.windows.1` | READY |
| **Node.js / npm** | Installed | Node `v24.11.0` / npm `11.6.1` | READY |
| **Python** | Installed | `Python 3.14.0` (Pillow installed; NumPy/OpenCV not installed) | READY (pin 3.11 via `uvx` for MCP) |
| **`uv` / `uvx`** | Installed | `%USERPROFILE%\.local\bin\uv.exe` | READY |
| **Three.js (App)** | Installed | `three@0.172.0` in `package.json` | READY |
| **GSAP (App)** | Not installed | Deferred (CESP-01 prohibits modifying `package.json`) | READY WHEN APPROVED |
| **Blender** | **MISSING** | Not found in `PATH`, `Program Files`, `LocalAppData`, or `scoop` | **BLOCKED** |
| **Blender MCP (`mcp-for-blender`)** | Cloned & audited only | `.staging/cesp-upstream/mcp-for-blender` (`v2.3.3`, commit `7f31a4623c`) | **NOT REGISTERED** (Awaits CESP-02 user approval) |
| **Active Antigravity MCPs** | Configured | `claude-mem`, `firebase-mcp-server`, `gitnexus`, `pencil`, `sequential-thinking`, `structural-biology_structure_viewer_mcp` | READY |

## 2. Capability Split: Executable Now vs. Guidance-Only

### Executable Immediately (No Additional System Tools)
- Creative UI & Art Direction (`frontend-design`, `build-awwwards-quality-sites`, `design-first-ui-prompting`, `canvas-design`, global `impeccable`)
- Three.js WebGL/PBR/Lighting/Shaders/Particles/Product Viewer/Postprocessing/Performance (`threejs-*`, MengTo `3d-*` materials & lighting, `add-mouse-driven-orbit`, `optimize-web-animations`)
- Procedural Web Canvas / SVG / CSS Cinematic Motion & Particle Systems (`animate-procedural-birds`, `falling-leaves`, `ambient-section-particles`, `algorithmic-art`, `reveal-hover-effect`)
- Browser Visual QA via Antigravity Browser Subagent (`workflow-score-to-target`, `workflow-progress-screenshots`, `threejs-testing`)

### Guidance-Only Until Tooling / Dependency Approval (CESP-02)
- **Blender 5.2+ Sculpting, Retopology, Baking, Rigging, Cycles/EEVEE Rendering & Headless CLI (`21 blender-*` skills + `build-rigged-game-assets`)**: **BLOCKED** until Blender >= 5.2 LTS is installed on Windows.
- **Live Blender Viewport Automation (`mcp-for-blender`)**: **BLOCKED** until Blender is installed and user approves MCP registration.
- **GSAP Runtime Code (`8 gsap-*` + MengTo GSAP scroll skills)**: Blueprints ready; requires `npm install gsap @gsap/react` when user approves application changes in Phase 02.
- **CLI GLB Compression (`optimize-3d-assets`)**: Requires `npx @gltf-transform/cli` / `gltfpack` invocation during Phase 02 asset optimization.
- **Painted Depth/Normal Auto-Baking (`relight-painted-surfaces/scripts/bake_maps.py`)**: Requires `numpy`, `opencv-python`, and optionally `onnxruntime`.

## 3. Safe Windows Setup Guide for CESP-02 (Deferred — User Action Required)

> **Important**: Nothing below has been executed automatically. Apply only after approving CESP-02.

### Step A — Install Blender 5.2 LTS+ (Windows)
1. Download official **Blender 5.2 LTS or 5.3** for Windows x64 from `https://www.blender.org/download/` (or `winget install BlenderFoundation.Blender`).
2. Verify in PowerShell: `blender --version` (must report `>= 5.2.0` for `EL4CTEO/blender-skills` full API compatibility).

### Step B — Install Local Blender Addon (Manual, No Remote `irm | iex`)
1. Open Blender → **Edit → Preferences → Add-ons → Install from Disk...**
2. Select the audited local file: `<repo-root>\.staging\cesp-upstream\mcp-for-blender\addon.py`.
3. Enable **Interface: MCP for Blender**.
4. **Security Checklist inside Blender Preferences**:
   - Leave **Telemetry Consent** UNCHECKED.
   - Leave **Allow Remote Connections** UNCHECKED (`localhost:9876` only).
   - Leave all paid/AI external providers (Meshy, Tripo, Hyper3D, Hunyuan3D, World Labs, Sketchfab) UNCHECKED unless explicitly needed and licensed.

### Step C — Register MCP in Antigravity (`~/.gemini/config/mcp_config.json`)
Add under `"mcpServers"` using your local `uvx.exe` path (check with `where.exe uvx`), pinned Python `3.11`, **Safe Mode ON**, and **Telemetry OFF**:

```json
{
  "mcpServers": {
    "blender-mcp": {
      "command": "C:\\Users\\<YOUR_WINDOWS_USER>\\.local\\bin\\uvx.exe",
      "args": ["--python", "3.11", "mcp-for-blender"],
      "env": {
        "UV_PYTHON_PREFERENCE": "only-managed",
        "BLENDER_HOST": "localhost",
        "BLENDER_PORT": "9876",
        "BLENDER_MCP_SAFE_MODE": "1",
        "DISABLE_TELEMETRY": "true"
      }
    }
  }
}
```
Fully quit Antigravity (including Windows system tray) and reopen, then open Blender → `N` sidebar → **MCP for Blender** → **Start MCP Server**.
