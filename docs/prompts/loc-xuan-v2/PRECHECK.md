# LX-V2-PRE — CESP readiness and quality guard / 2.1.0
Date 2026-11-28. Scope: audit only, before changing application. Read README/MASTER and CESP docs. Use existing skills, do not reinstall the pack.

## 1. Remote review facts (author inspected Git)
CESP baseline e7233772db978af188342e940fff2d3f69cd0522. Compared entire blob trees with 58668205b71c92e7268dfe2bdde08ac1e47f2279: 543 paths changed, all under .agents/skills/, docs/, or .gitignore; 100 SKILL.md folders match 100 registry entries, 532 files in skills. Source unchanged. Report lists 99 upstream + 1 router. This is structural verification, not independent security or local execution certification.
- Reports: docs/creative-engineering/INSTALLATION-REPORT.md, TOOLING-READINESS.md, SKILL-COMPATIBILITY.md, SKILL-SOURCES.md, SKILL-SECURITY-REVIEW.md, registry.json; docs/reports/LOC-XUAN-2027-BUILD-AND-QA-REPORT.md.
- Report auto recognition NOT_VERIFIED; 9 manual read/activated; 5/6 smoke PASS with documentation blueprints and routing, Blender test BLOCKED. No actual GSAP runtime evidence. V1 browser functionality PASS (4 Chromium viewports); performance and other browser coverage NOT_VERIFIED. Owner visual complaint remains valid.
- Report host Win11, Node 24.11.0/npm 11.6.1, Python 3.14, uv/uvx, Three.js r172. Blender absent; MCP audit-only; GSAP absent package; numpy/opencv missing. Recheck actual host, do not assume stale report true.
- Public repo: tree shows per-skill Apache license files for selected Anthropic skills and some demo third-party notices, but no obvious upstream MIT license files for the other copied packs at root or separate notices directory. This is a potential notice-retention gap, not a definitive legal verdict. Review pinned upstream LICENSE/NOTICE text and embedded demo asset rights, ensure notices retained verbatim with redistribution. Record issue and remediation plan or separate approved docs/skills fix; don't use unverified demo art in application. Also asset/raw.zip ~6.22 MB remains tracked despite .gitignore. No auto rm, no history rewrite; inspect and report, request permission for cleanup. .gitignore does not protect already tracked files. Prior regex scan ≠ proof of no secrets/prompt injection.

## 2. Workspace and actual skill activation
Open new Antigravity conversation after workspace reload. Verify repo remote/head and worktree; fetch without destructive changes. Confirm discovery list if accessible. If no visibility, mark NOT_VERIFIED and manually read .agents/skills/creative-engineering/SKILL.md + references/routing-matrix.md + references/visual-quality-gates.md. Verify selected folders match registry. Choose 1–3 skills per subtask, report path + applied rule. Do not load all 100. CESP static review is not a guarantee of safe execution; inspect helper scripts before any invocation, no untrusted shell strings, no network/secret access from demos.

## 3. PowerShell readiness commands (read-only except explicitly authorized dev/test)
```powershell
git status --short
git remote -v
git log -1 --oneline
node --version
npm --version
python --version
Get-Command blender -ErrorAction SilentlyContinue
Get-Command uvx -ErrorAction SilentlyContinue
npm ls --depth=0
git ls-files -- asset/raw.zip
```
Check package.json/lock and local module presence. npm ls may return nonzero when deps missing: report it. Verify browser subagent opens localhost (dev server after authorized existing npm scripts) and can screenshot; try motion/frame capture and evaluate if available. Do not send actual orders. Inspect config/shell scripts before running. No automatic installs, no app code edits in PRE.

## 4. Capability routing
| Capability | Reported readiness | Action |
|---|---|---|
| UI/UX/art direction | READY guidance | frontend-design + build-awwwards-quality-sites; browser proof |
| Web parallax / scroll | existing engine, runnable if dev works | add-mouse-driven-orbit + native controller; no GSAP required |
| Web lighting/VFX | Three.js r172/Canvas/CSS | threejs-lighting, particles, beam-glow-states; check API |
| Creature modeling/rigging/render | BLOCKED Blender absent | Blender CLI or licensed ready asset route |
| Blender MCP | NOT_REGISTERED, high risk | not required, keep off by default |
| GSAP runtime | NOT INSTALLED | existing engine first; install only if justified and approved |
| Auto depth/normal maps | dependencies absent per report | use existing maps/hand-authored masks or approved isolated Python tooling |
| Browser QA/perf | browser subagent reported; metrics limited | actual browser run, evidence, NOT_VERIFIED where missing |

### Blender readiness: CLI first, MCP optional
Official stable/LTS releases: https://www.blender.org/releases/ ; prefer 5.2 LTS (5.2.5 listed 2026-11-28) or 5.3 stable after compatibility check. Download Windows x64 official installer or portable build; user approval required for installation. Do not run random remote install script. User may install manually outside project and reopen Antigravity. Check executable path and version; if not PATH, use resolved absolute path. Blender CLI uses its embedded bpy; do not pip install bpy into system Python as a substitute.
After installation and explicit approval to run local probe, example:
```powershell
$blender = (Get-Command blender -ErrorAction Stop).Source
& $blender --version
& $blender --background --factory-startup --python-expr "import bpy; print('LX_BLENDER_READY', bpy.app.version_string)"
```
If not PATH substitute verified executable. Then use a reviewed local minimal script in ignored .staging/lx-v2-probe/ to create a primitive ONLY for tooling smoke, export GLB, render low-res PNG, check file opens, report exit codes and elapsed time. Primitive smoke does not satisfy creature gate. Test GPU/CPU render budget; do not promise film quality. Production creature vertical slice defined ASSETS §02A.
Do not register MCP as prerequisite. If later explicitly approved: inspect pinned source and exact package/version/hash, local socket only, telemetry off, external providers off, verify supported safe-mode controls and behavior, no assumption safe-mode isolates host. Unpinned uvx invocation in original guide is not enough; resolve version before execution. Prefer CLI with audited scripts and isolated staging. Do not alter existing MCP config automatically.

### Optional GSAP
Only if native controller cannot meet measured needs or simpler integration demonstrated: request approval; audit current compatible version/lockfile, package license; install pinned gsap with npm, add @gsap/react only if used; ensure no conflicting animation loop, scope/cleanup, reduced motion, actual browser test. Do not run smoke blueprint as production code; check exact API against installed runtime.

## 5. Stop/continue rules
PRE writes readiness report, evidence and STATUS only, no app edits. Mark overall preflight review completed if reviewed, with capability rows READY/BLOCKED/NOT_VERIFIED; do not imply all tools ready. Missing Blender does not stop LX-V2-00/01/04 web subset/05 web subset/06. LX-V2-02 requires quality-proven asset route; no asset route = BLOCKED, not primitive substitute. LX-V2-03 waits 02. Later complete integrated FX and scroll after creature. Owner visual approval is separate from technical proof; do not finalize 08 before mandatory gates. 
Output: version, head, skill recognition result, actual tools and commands, dependency/license findings, confirmed or blocked asset route, next independent checkpoint, owner actions (if any). No push/deploy/system install or license remediation outside approval. Use docs/evidence/loc-xuan-v2/LX-V2-PRE/ for report; STATUS update.
