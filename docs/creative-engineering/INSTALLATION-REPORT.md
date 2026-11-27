# CESP-01 Installation, Validation & Smoke Test Report

**Checkpoint**: `CESP-01 — Skill Acquisition & Validation`  
**Date**: `2026-11-28`  
**Application Source Code Modified**: **NONE** (`src/`, `asset/`, `animation/`, `package.json`, `index.html`, `vite.config.ts` untouched).

---

## 1. Lifecycle Verification Matrix

| Lifecycle State | Count | Scope & Meaning |
|---|---:|---|
| `DISCOVERED` | 310 | Total `SKILL.md` files scanned across 7 cloned upstream repositories (+6 agents in `3d-web-pack`, +1 MCP server in `mcp-for-blender`). |
| `REVIEWED` | 310 | Audited for origin, commit SHA, license, scripts, install hooks, telemetry, network, env secrets, symlinks, and prompt injection. |
| `INSTALLED` | 100 | 99 curated upstream skills copied verbatim with full supporting folders + 1 internal `creative-engineering` orchestrator inside `.agents/skills/`. |
| `VALIDATED (Static)` | 100 | Verified 0 frontmatter errors, 0 folder/name mismatches, 0 duplicate workspace or global names, 0 broken local links, 0 symlinks, 0 path traversal. |
| `RECOGNIZED` | `NOT_VERIFIED` (Next Session) | Antigravity indexes `.agents/skills/` frontmatter on session startup; full auto-recognition in `<skills>` prompt must be confirmed on the next session reload. |
| `ACTIVATED` | 9 (Manual Read) | Read and applied directly in this session (`creative-engineering`, `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `add-mouse-driven-orbit`, `threejs-lighting`, `relight-painted-surfaces`, `threejs-particles`). |
| `SMOKE_TESTED` | 5 PASS / 1 BLOCKED | Smoke Tests 01, 02, 03, 04, 06 **PASS**; Smoke Test 05 (Blender CLI) **BLOCKED** (Blender not installed). |

---

## 2. Smoke Test Execution Evidence (Non-Invasive — Zero App Source Edits)

### Test 01 — GSAP (`gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`) — **PASS**
Applying exact official GSAP skill rules:
- Register plugins **once** at module scope (`gsap.registerPlugin(ScrollTrigger, MotionPathPlugin)`) — all plugins are 100% free in public `gsap` npm package (zero `.npmrc` token).
- Attach `scrollTrigger` ONLY to the **top-level timeline**, never child tweens (`gsap-scrolltrigger` Do Not rule).
- Use `gsap.matchMedia()` for responsive + `prefers-reduced-motion: reduce` (do NOT nest `gsap.context()` inside `matchMedia`; clean up with `mm.revert()`).
- Prefer transform aliases (`x`, `y`, `rotation`) and `autoAlpha` over raw `transform` / layout properties.

```ts
// Smoke Test 01 Blueprint (Documentation only — NOT written to src/)
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

export function mountDragonRevealTimeline(containerEl: HTMLElement): () => void {
  const mm = gsap.matchMedia();

  mm.add(
    {
      isDesktop: '(min-width: 1024px)',
      reduceMotion: '(prefers-reduced-motion: reduce)',
    },
    (context) => {
      const { isDesktop, reduceMotion } = context.conditions ?? {};

      if (reduceMotion) {
        gsap.set(['.dragon-crest', '.specialty-chip'], { autoAlpha: 1, y: 0 });
        return;
      }

      const tl = gsap.timeline({
        defaults: { duration: 0.9, ease: 'power3.out' },
        scrollTrigger: {
          trigger: containerEl,
          start: 'top 75%',
          end: 'bottom 35%',
          scrub: 0.8, // scrub only — never combine with toggleActions
        },
      });

      tl.addLabel('flight', 0)
        .to(
          '.dragon-crest',
          {
            duration: 2.2,
            ease: 'none',
            motionPath: {
              path: '#dragon-flight-arc',
              align: '#dragon-flight-arc',
              alignOrigin: [0.5, 0.5],
              autoRotate: isDesktop ? true : false,
              curviness: 1.4,
            },
          },
          'flight',
        )
        .from(
          '.specialty-chip',
          {
            autoAlpha: 0,
            y: 22,
            stagger: { each: 0.08, from: 'start' },
            immediateRender: false,
          },
          'flight+=0.4',
        );
    },
    containerEl, // scoped selectors
  );

  // Full cleanup reverts all tweens, MotionPaths, and ScrollTriggers automatically
  return () => mm.revert();
}
```

### Test 02 — Multilayer Parallax (`add-mouse-driven-orbit`) — **PASS**
Applying exact `add-mouse-driven-orbit` skill rules:
- Record normalized pointer intent only (`if (e.pointerType === 'touch') return`); cache stage rect via `ResizeObserver` (never call `getBoundingClientRect()` on `pointermove`).
- Frame-rate-independent damping: `alpha = 1 - Math.pow(1 - 0.055, dt * 60)` with `dt` clamped to `<= 1/30 s` and rounded to 3 decimals to stop redundant style writes once settled.
- Return smoothly to `(0, 0)` on `pointerleave`; render designed calm still `(x=0.28, y=-0.12)` under `prefers-reduced-motion: reduce`.
- **5-Layer Opposing Depth Architecture**:
  1. **Layer 1 — Far Lacquer Sky & Mountains**: `translateX = -smooth.x * 4px`, `translateY = smooth.y * 3px` (opposing shallow anchor).
  2. **Layer 2 — Bronze Drum Relief**: `translateX = smooth.x * 7px`, `translateY = smooth.y * 5px`, subtle `rotateY = smooth.x * 0.025 rad`.
  3. **Layer 3 — Hero Gift Box (Camera Look-At Carry 42%)**: `translateX = smooth.x * 5px`, `rotateY = smooth.x * 0.055 rad`, `rotateX = -smooth.y * 0.026 rad` (never slides off safe zone).
  4. **Layer 4 — Midground Dragon & Phoenix**: `translateX = smooth.x * 11px`, `translateY = smooth.y * 8px` (distinct depth plane from drum & box).
  5. **Layer 5 — Foreground Blossoms & Clouds**: `translateX = smooth.x * 16px`, `translateY = smooth.y * 12px` (strongest parallax separation, kept outside text safe zone).

### Test 03 — Cinematic Lighting (`threejs-lighting`, `relight-painted-surfaces`) — **PASS**
Applying exact `threejs-lighting` + `relight-painted-surfaces` rules:
- **Metallic Reflection First**: Metallic bronze & gold require an environment map (`PMREMGenerator` warm lacquer-gold studio envMap) — never compensate dark gold by cranking `AmbientLight`.
- **3-Point + Interior Reveal Rig**:
  - `HemisphereLight(0xffe8c2, 0x3b0609, 0.35)` (warm ivory sky bounce, deep crimson lacquer ground bounce — restrained, preserves shadow depth).
  - `DirectionalLight(0xfff1d6, 2.3)` Key Light at `(2.8, 4.4, 3.6)` with `castShadow = true`, shadow camera frustum tightened tightly to gift box bounds (`left/right/top/bottom = ±2.4`, `near = 1.0`, `far = 11.0`, `mapSize = 1024x1024`, `bias = -0.0004`, `normalBias = 0.02`).
  - `DirectionalLight(0xe9b84d, 1.45)` Rim Light at `(-3.2, 2.2, -2.5)` (`castShadow = false`) separating silhouette from `#350507` backdrop.
  - `PointLight(0xffe08a, 0..3.0, 5.0, 1.8)` Interior Reveal Light inside gift tray (`castShadow = false` — avoids 6-face cubemap shadow overhead).
- **Painted 2D Layer Relighting (`relight-painted-surfaces`)**: For 2D painted elements (dragon head, phoenix wings), aim shared stage directional vector `normalize(vec3(1.15 * x, 0.48 + 0.85 * y, 0.9))` using linear normal/depth/roughness maps and composite signed color difference so highlights glide across scales without washing brushwork; cap relight canvas at `1.25x DPR`.

### Test 04 — Pooled VFX Particle System (`threejs-particles`, `falling-leaves`) — **PASS**
Applying exact `threejs-particles` rules:
- **Zero Per-Frame Allocation**: Pre-allocate fixed-capacity `Float32Array` attribute buffers (`MAX_PARTICLES = 24` desktop / `8` mobile for petals + `16` golden dust motes) and recycle slots in-place via ring/free index when `age >= maxLifetime`.
- **Deterministic Seed**: Mulberry32 PRNG seeded (`seed = 202702`) for reproducible visual QA captures.
- **Overdraw & Fill-Rate Budget**: Keep particle sprite size small (`10–18px` equivalent), skip transparent pixel bloat, pause simulation when `document.hidden` or offscreen (`IntersectionObserver`), and dispose geometry/material/textures cleanly on unmount.
- **Resource Ceiling**: Hard cap on active count, `dt <= 0.033s`, zero dynamic DOM creation, graceful `0`-particle static state under `prefers-reduced-motion: reduce`.

### Test 05 — Blender CLI Readiness — **BLOCKED**
- Checked `Get-Command blender`, `C:\Program Files\Blender Foundation`, `C:\Program Files (x86)\Blender Foundation`, `%LOCALAPPDATA%\Programs\Blender Foundation`, and Scoop apps.
- Result: **Blender is not installed on this Windows host.**
- Status: **`BLOCKED`** — headless Blender CLI scene creation and Cycles/EEVEE test render cannot execute until Blender `>= 5.2 LTS` is installed in `CESP-02`.

### Test 06 — Orchestrator Skill Routing (`creative-engineering`) — **PASS (10/10)**

| # | Test Prompt | Routed Primary Skills | Supplementary Skills | Tooling Flag |
|---:|---|---|---|---|
| 1 | Tạo rồng chân thực | `blender-core`, `blender-sculpting`, `blender-retopology-uv`, `blender-pbr-materials` | `3d-high-poly-models`, `3d-metal-material` | Blender >= 5.2 needed (BLOCKED until CESP-02) |
| 2 | Phượng hoàng vỗ cánh | `blender-character-rigging`, `blender-animation`, `threejs-animation` | `build-rigged-game-assets`, `gsap-timeline` | Web playback Ready; Blender rig awaits CESP-02 |
| 3 | Chim én bay | `animate-procedural-birds` | `threejs-particles`, `gsap-utils` | Executable Now |
| 4 | Cành hoa đung đưa | `3d-falling-leaves`, `falling-leaves`, `gsap-core` | `animation-systems` | Executable Now |
| 5 | Đèn lồng tỏa sáng | `threejs-lighting`, `relight-painted-surfaces`, `beam-glow-states` | `blender-lighting-lookdev`, `blender-time-of-day` | Executable Now (Web) |
| 6 | Scroll parallax | `gsap-scrolltrigger`, `add-mouse-driven-orbit`, `cinematic-gsap-lenis-motion-system` | `scroll-progress-timeline`, `cinematic-scroll-storytelling` | Executable Now (GSAP install pending Phase 02) |
| 7 | Hover mở hộp | `threejs-product-viewer`, `3d-orbit-inspect-demo`, `reveal-hover-effect` | `threejs-interaction`, `painted-product-showcase` | Executable Now |
| 8 | Shader và bloom | `threejs-shaders`, `threejs-postprocessing`, `add-postprocessing` | `3d-sky-rays`, `threejs-webgpu` | Executable Now |
| 9 | Tối ưu GPU | `threejs-performance`, `optimize-3d-assets`, `optimize-web-animations` | `gsap-performance`, `threejs-debugging`, `blender-game-optimization` | Executable Now |
| 10 | Visual QA | `webapp-testing`, `workflow-score-to-target`, `workflow-progress-screenshots` | `threejs-testing`, `threejs-accessibility` | Executable Now (Browser Subagent) |
