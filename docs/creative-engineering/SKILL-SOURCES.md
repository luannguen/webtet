# CESP Upstream Sources & Version Pinning

All 7 upstream repositories were cloned read-only (`--depth 1`) into the staging area `.staging/cesp-upstream/` (explicitly excluded from Git via `.gitignore` and from TypeScript/Vite production builds).

| # | Repository | Origin URL | Verified Commit SHA | Commit Date | License | Skills Discovered | Installed to `.agents/skills/` | Status |
|---:|---|---|---|---|---|---:|---:|---|
| 1 | `MengTo/Skills` | `https://github.com/MengTo/Skills.git` | `3a8517e09e9a258a8b8a1dfdb71579abe75f1c22` | `2026-11-27 00:22:00 +0800` | MIT | 226 | 44 | APPROVED (Curated) |
| 2 | `greensock/gsap-skills` | `https://github.com/greensock/gsap-skills.git` | `aed9cfd3277740755f6bfc1155c7aa645403b760` | `2026-04-21 18:47:02 -0500` | MIT | 8 | 8 | APPROVED (Full) |
| 3 | `EL4CTEO/blender-skills` | `https://github.com/EL4CTEO/blender-skills.git` | `15cebb2dc94a0c77bef2d9a5e6e378138488dcf7` | `2026-11-27 17:24:33 +0100` | MIT | 28 | 21 | APPROVED (Guidance Ready / Exec Blocked: No Blender) |
| 4 | `cesartevisual/threejs-skills` | `https://github.com/cesartevisual/threejs-skills.git` | `84f9bcb4bea1f7a28d57fe7f0af78f7f9c3dc467` | `2026-09-10 16:53:33 -0600` | MIT | 24 | 20 | APPROVED (Curated) |
| 5 | `anthropics/skills` | `https://github.com/anthropics/skills.git` | `e4bb5d960d87126ff3b3a8af1a104b7db67560ba` | `2026-11-16 09:22:47 -0500` | Apache-2.0 (per-skill `LICENSE.txt`) | 20 | 4 | APPROVED (Curated) |
| 6 | `skinnye/3d-web-pack` | `https://github.com/skinnye/3d-web-pack.git` | `cabd2213daf6cbcc4a6d371d20dfdba0329cee49` | `2026-06-14 16:42:41 +0500` | MIT | 4 (+6 agents) | 2 | APPROVED (Unique Only) |
| 7 | `ahujasid/mcp-for-blender` | `https://github.com/ahujasid/mcp-for-blender.git` | `7f31a4623cafac7441ba9b97e67a8787b9069ee2` | `2026-11-26 22:25:13 +0530` | MIT | 0 (MCP Server + Addon v2.3.3) | 0 | AUDIT ONLY (`REVIEW REQUIRED`) |
| — | **Internal Orchestrator** | `.agents/skills/creative-engineering` | `workspace-cesp-01` | `2026-11-28` | Project-Internal | — | 1 | CREATED & VALIDATED |

**Totals**: **310** upstream `SKILL.md` discovered → **99** curated upstream skills installed verbatim + **1** internal orchestrator = **100** skills in `.agents/skills/`.

## Update & Rollback Procedure
- **Verify current upstream pin**: compare `docs/creative-engineering/registry.json` commit SHAs against `git -C .staging/cesp-upstream/<repo> rev-parse HEAD`.
- **Update safely**: re-clone into `.staging/cesp-upstream/`, re-run security audit before overwriting any folder in `.agents/skills/`.
- **Rollback**: restore `.agents/skills/<skill-name>` from git commit history (`git checkout <commit> -- .agents/skills/<skill-name>`) and sync `docs/creative-engineering/registry.json`.
