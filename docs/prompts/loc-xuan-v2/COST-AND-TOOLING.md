# LX-V2 — Local-first, cost & token control / 2.3.0
Owner decisions 2026-11-28: no repeat MIT audit of installed skill pack, no extra paid Blender substitute if Blender is free. This contract overrides conflicting cost/tooling guidance in older prompt versions. It does not alter the creative target, P0 or quality gates.

## Verified public references
- Blender license: https://www.blender.org/about/license/ — Blender is GPL/free software; user-created artwork is not automatically GPL because it was made in Blender. Third-party assets retain their own terms.
- Blender releases: https://www.blender.org/releases/ — 5.2 LTS, 5.2.5 dated 2026-11-24; 5.3 stable available. Choose 5.2 LTS for skill compatibility, do not force an upgrade if an installed compatible version is verified.
- Windows download: https://www.blender.org/download/ and https://www.blender.org/download/lts/
- Local CLI: https://docs.blender.org/manual/en/latest/advanced/command_line/render.html
- Antigravity model quota/plans: https://antigravity.google/docs/plans and CLI usage https://antigravity.google/docs/cli/commands/usage — model usage depends on task and quota; /usage applies to CLI, do not assume IDE command exists.

## 1. Budget boundaries
- Blender license/use/modeling/rigging/texturing/local rendering/GLB export: no software subscription or Blender token charge. CPU/GPU/RAM/storage/electricity and local runtime remain real resource costs.
- Antigravity's reasoning, script generation, tool interaction, reviewing screenshots/frames and agent iterations can consume its own model quota. No zero-token promise. No fixed token estimate unless actual data available.
- Existing skills are local files; no per-use fee for reading those files, but content loaded into model context can consume quota. Read only 1–3 relevant skills per subtask and necessary references. No full 100-skill reload, 310-skill re-audit, duplicate CESP install, or MIT re-check. Existing registry and security report are accepted as working baseline, not an independent certification.
- Extra paid services = 0 by default. No paid AI image/3D generation, cloud render farm, external API key, paid asset, Blender Studio subscription, premium addons, or automatic model credit top-up/overage. Do not switch to another paid plan/model provider without approval. User checks their Antigravity usage/credit settings and disables automatic overage if present. Agent cannot assume it controls account billing. Stop if a known paid action is required, record blocker, continue independent local work.
- No MCP requirement; use CLI, keep external providers off. No need to use system Python bpy. No new npm deps unless measured need + owner approval.

## 2. Owner setup — Windows (one time)
Download Blender 5.2 LTS Windows x64 from official release page. Install or extract official portable build outside repo. No API key/login/subscription needed for local software. Do not add Blender installer/binaries to Git. If Blender already installed, check version first. Reopen Antigravity workspace/new session.
In PowerShell:
```powershell
Get-Command blender -ErrorAction SilentlyContinue
# If PATH is configured:
blender --version
# If not, locate installed binary under the actual installation directory:
Get-ChildItem "$env:ProgramFiles\Blender Foundation" -Filter blender.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName
```
Use verified absolute path if PATH absent. Example below uses a placeholder to replace, not an asserted host path:
```powershell
$blender = "<verified full path to blender.exe>"
& $blender --version
& $blender --background --factory-startup --python-exit-code 1 --python-expr "import bpy; print('LX_BLENDER_READY', bpy.app.version_string)"
```
RUN LX-V2-PRE permits safe local readiness probe; installation itself is owner action or separately authorized. Agent should create reviewed staging script for test render/export and run with `& $blender --background --factory-startup --python-exit-code 1 --python <verified-script-path>`. Check exit code and actual files. CLI primitive is tooling test only, not production creature.

## 3. Default execution architecture
- Blender CLI + embedded bpy: create/refine continuous organic mesh, materials, rig, clips, bake and export; offline render alpha sprites if needed. Prefer built-in EEVEE for quick preview where supported; Cycles only when quality needs it and local resources allow.
- Three.js r172 (actual installed version to verify) for necessary realtime GLB playback; existing SeasonalExperienceEngine and native motion path/ParallaxController for choreography. CSS/Canvas for environment, light spill, glow, flowers, lanterns, VFX and scroll. HTML commerce stays independent.
- Fallback when local modeling is unsuitable: existing approved asset or free, commercially usable high-quality rigged GLB/atlas; verify rights of asset once. Or local offline rendered animation/2.5D if visual gate passes. Blender not needed for web-only checkpoints. Do not replace Blender simply due to imagined fee; do not replace organic creatures with primitive geometry.
- Local-only rendering asset creation is not generative AI; quality depends on model, texture, rig and art direction. No guarantee that AI-written bpy will yield cinematic animal automatically.

## 4. Efficient agent workflow
1. Resume from STATUS.md and matching evidence; inspect diff since last checkpoint, avoid rerunning full inventory and baseline if unchanged. Select relevant skill(s), report their names and applied rule only.
2. Prototype one creature or effect at a time, small stills/short motion, deterministic seed, low resolution and samples, cache local output in ignored .staging/lx-v2/. Reuse base mesh/rig/material and scripts. No production-scale batch until visual proof passes.
3. Automate repeatable operations via reviewed local scripts; record command/exit code and output manifest. Render/test loops execute locally; avoid model calls for every frame. Capture contact sheet/key poses and selected clip; send only relevant image evidence and concise failures into agent context, not entire raw logs/texture binaries.
4. Default retry cap: first prototype plus at most 2 targeted corrective iterations per asset/subtask before FAIL/BLOCKED and report. Stop earlier when quality passes. For defects requiring more iterations, ask owner for direction; continue independent tasks. Never hide defects or waive quality gates.
5. Full QA matrix only at release candidate or when shared runtime changes warrant it; focused smoke per feature. Reuse evidence only if corresponding inputs unchanged. Persist checkpoints and short reports so new sessions need not load chat history.
6. Quota: use existing included model capacity; if available choose a suitable lower-cost model for routine code/tests and stronger model only for complex visual judgment, without automatically changing account settings. Record actual quota if surfaced, otherwise NOT_AVAILABLE. No invented token savings percentage.

## 5. Commands
Send to Antigravity agent chat, not terminal:
- RUN LX-V2-PRE VERSION 2.3.0
- RUN LX-V2-ALL VERSION 2.3.0
- RUN LX-V2-NEXT VERSION 2.3.0
- RUN LX-V2-02 VERSION 2.3.0 (creature asset proof after readiness)
- STATUS LX-V2 VERSION 2.3.0

Do not auto-buy, activate MCP, push/deploy app, or reopen MIT skill audit. Follow PRE/MASTER/ASSETS/MOTION/INTERACTION/QA. Report real blockers and local/agent cost distinction.

## Product 3D extension (2.3.0)
LX-V2-06A is P0: use the same free local Blender CLI, approved reference images, reusable geometry and material/packaging library for four editions. Prototype Sơn Son first, then reuse proven construction with edition-specific dimensions, surface finish, decoration, tray and item list. No paid AI/asset service, no mandatory MCP, no repeat MIT audit. Low-res contact sheets and max two targeted corrections after first proof by default, then report blocker if asset quality cannot pass. Cost policy does not authorize keeping visually unacceptable old product primitives. New command: RUN LX-V2-06A VERSION 2.3.0.
