# CESP Environment & Framework Compatibility Matrix

## 1. Antigravity Discovery & Loading Verification
- **Antigravity Desktop Version**: `1.107.0` (`%LOCALAPPDATA%\Programs\Antigravity`)
- **Official Workspace Discovery Path**: `.agents/skills/<skill-name>/SKILL.md` (confirmed via built-in `agy-customizations` skill and official docs at `https://antigravity.google/docs/skills`).
- **Priority Order**: Workspace `.agents/skills/` > Workspace `skills.json` > Global `~/.gemini/config/skills/` > Built-in skills.
- **Collision Check**: Verified **0 name collisions** between all 100 workspace skills in `.agents/skills/` and the 20 existing global skills in `~/.gemini/config/skills/`.
- **Legacy Paths**: Did NOT duplicate skills into `.agent/skills/`, `_agents/skills/`, or `~/.gemini/antigravity/skills/`.
- **Session Recognition Caveat**: Because workspace skills are indexed into the agent's available-skills system prompt at session startup, newly created `.agents/skills/*` directories are statically validated on disk (`INSTALLED`) and require starting a new conversation/reloading the workspace to verify automatic startup injection (`RECOGNIZED` = `NOT_VERIFIED` within this same session).

## 2. Runtime & Dependency Alignment (Current Workspace: `loc-xuan-2027`)

| Stack Component | Installed in Workspace / Host | Upstream Skill Requirement | Compatibility Status |
|---|---|---|---|
| **OS** | Windows NT `10.0.26200.0` (Windows 11) | Cross-platform; Blender skills note MSYS Git Bash path gotcha (`MSYS_NO_PATHCONV=1`) | Compatible (PowerShell recommended) |
| **Node.js / npm** | Node `v24.11.0`, npm `11.6.1` | Node >= 18 | Compatible |
| **Python / uv** | Python `3.14.0`, `uv` at `%USERPROFILE%\.local\bin\uv.exe` | `mcp-for-blender` requires Python >= 3.10 (recommends `--python 3.11` with `UV_PYTHON_PREFERENCE=only-managed` for wheel safety) | Compatible (pin 3.11 via `uvx`) |
| **React / Vite / TS** | React `19.0.0`, Vite `6.2.0`, TS `5.7.3` | Standard ESM / React hooks | Compatible |
| **Three.js** | `three` `^0.172.0` (`package.json`) | `threejs-skills` targets modern r160+; MengTo `relight-painted-surfaces` demo uses r187 WebGL2 | Compatible (check exact API signatures against `three@0.172.0`; WebGPU optional, not required) |
| **GSAP** | **Not yet installed** in `package.json` (by CESP-01 constraint) | `gsap` public npm package (all plugins including ScrollTrigger, MotionPath, SplitText, MorphSVG are 100% free) | Skills Ready; runtime awaits CESP-02+ dependency approval |
| **Blender** | **Not installed** on host | `blender-skills` requires **Blender 5.2 LTS+** (verified 5.3); `mcp-for-blender` requires Blender >= 3.0 (5.3+ for World Labs) | **BLOCKED** for execution; guidance-only until Blender 5.2+ installed |
| **Playwright (Python)** | Not verified for `webapp-testing` local CLI | `playwright` Python package + Chromium | Browser subagent available natively; local Playwright CLI optional |
