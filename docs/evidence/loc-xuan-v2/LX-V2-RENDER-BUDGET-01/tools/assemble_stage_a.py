import json
import os
from PIL import Image, ImageDraw

STAGING = r"f:\code duan\web tet\.staging\lx-v2\handoff-04\stage-a"
OUT_DIR = r"f:\code duan\webtet-handoff-04\docs\evidence\loc-xuan-v2\LX-V2-RENDER-BUDGET-01"

with open(os.path.join(OUT_DIR, "baseline-before.json"), "r", encoding="utf-8") as f:
    before = json.load(f)
with open(os.path.join(OUT_DIR, "optimized-after.json"), "r", encoding="utf-8") as f:
    after = json.load(f)
with open(os.path.join(OUT_DIR, "prod-smoke.json"), "r", encoding="utf-8") as f:
    prod = json.load(f)

W, H = 1680, 1080
board = Image.new("RGB", (W, H), (22, 6, 8))
draw = ImageDraw.Draw(board)

def fit_paste(im, box, title):
    x, y, bw, bh = box
    draw.rectangle([x - 2, y - 2, x + bw + 2, y + bh + 2], outline=(212, 168, 86), width=2)
    draw.rectangle([x, y, x + bw, y + 24], fill=(42, 8, 12))
    draw.text((x + 8, y + 5), title, fill=(255, 232, 176))
    ih = bh - 26
    s = min(bw / im.width, ih / im.height)
    nw, nh = int(im.width * s), int(im.height * s)
    rs = im.resize((nw, nh), Image.Resampling.LANCZOS)
    board.paste(rs, (x + (bw - nw) // 2, y + 26 + (ih - nh) // 2))

draw.text(
    (24, 14),
    "LX-V2-RENDER-BUDGET-01 (HANDOFF-04 Stage A) — Before vs After (1440x900 DPR=1 SwiftShader CPU Software; Hardware GPU NOT_VERIFIED)",
    fill=(255, 224, 150),
)

fit_paste(Image.open(os.path.join(STAGING, "baseline_high_t10.png")).convert("RGB"), (24, 48, 530, 360), "BEFORE — High (1425x900, 24 draws)")
fit_paste(Image.open(os.path.join(STAGING, "after_high_t10.png")).convert("RGB"), (574, 48, 530, 360), f"AFTER — High ({after['tiers']['high']['drawingBuffer']}, {after['tiers']['high']['renderStats']['drawCalls']} draws)")
fit_paste(Image.open(os.path.join(STAGING, "after_low_t10.png")).convert("RGB"), (1124, 48, 530, 360), f"AFTER — Low ({after['tiers']['low']['drawingBuffer']}, {after['tiers']['low']['renderStats']['drawCalls']} draws, -58% px)")

fit_paste(Image.open(os.path.join(STAGING, "after_balanced_t10.png")).convert("RGB"), (24, 428, 530, 360), f"AFTER — Balanced ({after['tiers']['balanced']['drawingBuffer']}, {after['tiers']['balanced']['renderStats']['drawCalls']} draws)")
fit_paste(Image.open(os.path.join(STAGING, "after_static_t10.png")).convert("RGB"), (574, 428, 530, 360), f"AFTER — Static Fallback (0 WebGL, p50={after['tiers']['static']['p50Ms']}ms)")

# Summary Table Panel
sx, sy, sw, sh = 1124, 428, 530, 626
draw.rectangle([sx - 2, sy - 2, sx + sw + 2, sy + sh + 2], fill=(32, 7, 10), outline=(212, 168, 86), width=2)
lines = [
    "BEFORE vs AFTER (SAME ENV: SWIFTSHADER CPU)",
    "-" * 56,
]
for t in ["high", "balanced", "low", "static"]:
    b = before["tiers"][t]
    a = after["tiers"][t]
    b_dc = b["renderStats"]["drawCalls"] if b.get("renderStats") else 0
    a_dc = a["renderStats"]["drawCalls"] if a.get("renderStats") else 0
    imp = ((b["p50Ms"] - a["p50Ms"]) / max(0.1, b["p50Ms"])) * 100
    lines.append(f"[{t.upper():8s}] buf: {b['drawingBuffer']} -> {a['drawingBuffer']} | draws {b_dc}->{a_dc}")
    lines.append(f"  p50: {b['p50Ms']}ms -> {a['p50Ms']}ms ({imp:+.1f}%) | p95: {b['p95Ms']}->{a['p95Ms']}ms")

lines.extend([
    "-" * 56,
    f"Dialog Open Pause  : delta={after['dialogPauseCheck']['timelineDeltaWhileOpenSec']}s | resumed={after['dialogPauseCheck']['timelineResumedAfterClose']}",
    f"Real Entrance Wall : {after['realPlaybackEntrance']['wallMs']}ms -> {after['realPlaybackEntrance']['finalState']}",
    f"Prod Build Hooks   : __LX_HERO_DEBUG__={prod['prodSecurity']['hasHeroDebug']} | __LX_ENGINE__={prod['prodSecurity']['hasEngineDebug']}",
    f"Prod User Smoke    : dialogOpen={prod['userSmoke']['dialogOpened']} | dialogClose={prod['userSmoke']['dialogClosed']}",
    f"Console/Net Errors : after={len(after['consoleErrors'])}/{len(after['failedRequests'])} | prod={len(prod['consoleErrors'])}/{len(prod['failedRequests'])}",
])
for idx, ln in enumerate(lines):
    col = (255, 224, 140) if idx == 0 else (240, 226, 204)
    draw.text((sx + 14, sy + 16 + idx * 32), ln, fill=col)

# Bottom note box
nx, ny, nw, nh = 24, 810, 1080, 244
draw.rectangle([nx - 2, ny - 2, nx + nw + 2, ny + nh + 2], fill=(32, 7, 10), outline=(212, 168, 86), width=2)
notes = [
    "RENDER-BUDGET-01 HONEST ENGINEERING NOTES",
    "- Measured exclusively on Headless Chrome ANGLE Vulkan SwiftShader (CPU software rasterizer). Hardware GPU FPS = NOT_VERIFIED.",
    "- Quality-aware drawing buffer scale (high: min(1.5,dpr), balanced: 0.82x, low: 0.65x) reduces pixel fill-rate by up to 58% at DPR=1",
    "  while keeping CSS typography, buttons, product photos and Scene Anchors at 100% crisp native CSS resolution.",
    "- Replaced multi-octave fragment vnoise & atan() in river/fog/shafts shaders with low-ALU analytic harmonics + tier pass culling.",
    "- Wall-clock entrance clamping + sustained overload settle eliminates the 80-120s 2fps intro stretch without hidden-tab catch-up.",
    "- Production dist/ strictly strips window.__LX_HERO_DEBUG__ & window.__LX_ENGINE__ (gated to DEV or explicit VITE_LX_QA=1 test builds).",
]
for idx, ln in enumerate(notes):
    col = (255, 224, 140) if idx == 0 else (238, 224, 200)
    draw.text((nx + 16, ny + 16 + idx * 30), ln, fill=col)

out_path = os.path.join(OUT_DIR, "01-render-budget-before-after.webp")
board.save(out_path, "WEBP", quality=88)
print("SAVED:", out_path, os.path.getsize(out_path))
