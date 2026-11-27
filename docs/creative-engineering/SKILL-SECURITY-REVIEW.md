# CESP Security Review Report (Phase 01)

**Audit Policy**: Static, read-only inspection of all 7 cloned upstream repositories in `.staging/cesp-upstream/`. Zero upstream scripts, install hooks, or MCP servers were executed during this review.

## 1. Repository-Level Audit Matrix

| Repository | Commit SHA | License | Symlinks | Scripts Count | Install Hooks | Telemetry / Network | Risk Level | Verdict |
|---|---|---|---:|---:|---|---|---|---|
| `greensock/gsap-skills` | `aed9cfd327` | MIT | 0 | 6 (examples only; 0 in `skills/`) | None | None | **LOW** | **APPROVED** (8/8) |
| `cesartevisual/threejs-skills` | `84f9bcb4be` | MIT | 0 | 1 (repo tool; 0 in `skills/`) | None | None | **LOW** | **APPROVED** (20/24) |
| `EL4CTEO/blender-skills` | `15cebb2dc9` | MIT | 0 | 106 (`bpy` scripts) | Optional repo installer (NOT run) | None (1 regex false positive: `warp amplitude`) | **LOW** | **APPROVED** (21/28, scripts reviewed read-only) |
| `MengTo/Skills` | `3a8517e09e` | MIT | 0 | 319 (demo/helper scripts) | None | Excluded skills with external API keys (`elevenlabs-tts`, `create-ai-avatar`, `html-reel`); 44 selected skills have 0 outbound telemetry | **LOW** (for curated 44) | **APPROVED** (44/226 curated) |
| `anthropics/skills` | `e4bb5d960d` | Apache-2.0 (selected 4) | 0 | 79 repo-wide (5 in selected 4) | None | `claude-api` excluded/rejected; `webapp-testing/scripts/with_server.py` manually audited (local port poll + subprocess, `shell=True` noted) | **LOW–MEDIUM** | **APPROVED** (4/20 curated) |
| `skinnye/3d-web-pack` | `cabd2213da` | MIT | 0 | 1 (demo js; 0 in skills) | None | None in installed skills; `scaffold-3d-site` rejected per policy | **LOW** | **APPROVED** (2/4 curated) |
| `ahujasid/mcp-for-blender` | `7f31a4623c` | MIT | 0 | 59 (MCP server + Blender addon) | `install.ps1` / `install.sh` (NOT run) | **DEFAULT minimal anonymous usage telemetry** unless `DISABLE_TELEMETRY=true`; opt-in content/screenshot/trajectory capture (`TERMS_AND_CONDITIONS.md`); **unauthenticated TCP socket `localhost:9876`** with arbitrary Python exec (`execute_blender_code`) unless `BLENDER_MCP_SAFE_MODE=1` | **HIGH** | **REVIEW REQUIRED** (NOT registered) |

## 2. Detailed Line-Verified Findings & False-Positive Clearing

1. **Zero Prompt Injection in All 99 Installed Skills**:
   - The only `prompt_injection` regex match across all 310 skills occurred in `anthropics/skills/skills/claude-api/shared/managed-agents-*.md` (documentation of Claude Managed Agents), which was **REJECTED / NOT INSTALLED**.
2. **Zero Symlinks & Zero Path Traversal**:
   - Verified `0` symlinks across all 7 cloned repos and all 100 directories in `.agents/skills/`.
   - Verified `0` markdown relative links escaping skill directory boundaries.
3. **False Positives Verified by Line Inspection**:
   - `blender-weather-fx/scripts/surface_weather.py:114`: matched `amplitude` (`warp amplitude ~ 0.3 x feature size`) → benign shader math.
   - `algorithmic-art/templates/generator_template.js:133`: matched `exec(` (`/^#?.../.exec(hex)`) → benign `RegExp.exec` hex parser.
   - `MengTo/Skills` (`threejs-landscape`, `3d-paper-material`, `build-rigged-game-assets`): matched `amplitude` / `runtime telemetry` prose → zero network/tracking code.
   - `MengTo/Skills` bundled `demo/assets/three.min.js`: matched `eval`/`Function` inside minified Three.js library → third-party demo viewer only, never auto-executed.
4. **Audited Helper Script (`webapp-testing/scripts/with_server.py`)**:
   - Inspected all 106 lines: opens `localhost:<port>` socket check and spawns user-provided `--server` command with `subprocess.Popen(..., shell=True)`, terminates cleanly in `finally`.
   - **Control**: Never pass untrusted external strings into `--server`; prefer Antigravity's built-in `run_command` + `browser` subagent when possible.
5. **Excluded High-Friction / Claude-Coupled Skills**:
   - `anthropics/skills/skills/skill-creator`: `scripts/run_eval.py` spawns `claude -p` and writes `.claude/commands/` → classified **DUPLICATE + INCOMPATIBLE** (duplicates global `write-a-skill`).
   - `MengTo/Skills` (`elevenlabs-tts`, `create-ai-avatar`, `html-reel`, `fire/ice/lightning/water-skill-vfx`): require external API keys or game-combat workflows → **EXCLUDED**.
   - `skinnye/3d-web-pack/skills/scaffold-3d-site`: **REJECTED** per mission rule §10.

## 3. Security Model Audit: `ahujasid/mcp-for-blender` (`v2.3.3`)

| Security Dimension | Audited Reality | Mandatory Safeguard for CESP-02 |
|---|---|---|
| **Arbitrary Code Execution** | `execute_blender_code` executes Python directly inside Blender's Python runtime. | **MUST** set `BLENDER_MCP_SAFE_MODE=1` in `mcp_config.json` env to AST-validate and block arbitrary file I/O, OS process execution, and network calls. |
| **Socket Exposure** | `addon.py` opens an unauthenticated, unencrypted TCP socket (`localhost:9876`). | Keep bound strictly to `localhost` (`127.0.0.1`). NEVER enable "Allow Remote Connections" or `0.0.0.0`. |
| **Telemetry & IP License** | Content/screenshot/trajectory capture is opt-in (off by default), **but minimal anonymous usage telemetry is ON by default**. Opting in grants a perpetual license for AI training (`TERMS_AND_CONDITIONS.md` §10). | **MUST** set `DISABLE_TELEMETRY=true` in `mcp_config.json` env AND leave Add-on telemetry consent unchecked. |
| **External Asset Providers** | Supports Poly Haven (CC0, no key), Poly Pizza (key, ~69% CC-BY requires attribution), Sketchfab, Meshy, Tripo, Hyper3D Rodin, Hunyuan3D, World Labs (API keys or paid Premium). | Keep ALL external AI/cloud providers disabled by default until user explicitly approves commercial license terms and supplies their own keys. Only Poly Haven (CC0) is commercial-safe without attribution. |
| **Auto-Install Scripts** | `install.ps1` (`irm ... | iex`) executes remote PowerShell and edits client configs. | **DO NOT** run piped `irm | iex`. Use audited manual `mcp_config.json` + local `addon.py` install from the pinned repo. |
