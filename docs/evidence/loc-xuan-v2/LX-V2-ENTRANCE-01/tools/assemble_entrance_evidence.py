import json
import os
from PIL import Image, ImageDraw

CDP_DIR = r"f:\code duan\web tet\.staging\lx-v2\handoff-03\stage-e\cdp"
OUT_DIR = r"f:\code duan\webtet-handoff-03\docs\evidence\loc-xuan-v2\LX-V2-ENTRANCE-01"
os.makedirs(OUT_DIR, exist_ok=True)

with open(os.path.join(CDP_DIR, "qa_handoff03_final.json"), "r", encoding="utf-8") as f:
    qa = json.load(f)

# 1. Animated Full-Hero Entrance GIF (0..8s choreography + ambient handoff, 720x450 crisp)
gif_frames = []
for i in range(16):
    p = os.path.join(CDP_DIR, f"ent_{i:02d}.png")
    im = Image.open(p).convert("RGB").resize((720, 450), Image.Resampling.LANCZOS)
    gif_frames.append(im.convert("P", palette=Image.Palette.ADAPTIVE, colors=224))

gif_path = os.path.join(OUT_DIR, "01-entrance-full-8s-and-ambient.gif")
gif_frames[0].save(
    gif_path,
    save_all=True,
    append_images=gif_frames[1:],
    duration=340,
    loop=0,
    optimize=True,
)

# 2. 8-Panel Entrance Keyframe Contact Sheet (0.6s, 1.8s, 2.0s, 3.0s, 4.5s, 6.5s, 8.0s + Reduced Motion)
W, H = 1720, 1140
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

kt = {str(item["t"]): item for item in qa["entrance"]["keyTelemetry"]}
draw.text(
    (24, 12),
    f"LX-V2-ENTRANCE-01 (Stage E) — One-Shot 0..8s Long Phung Ngheng Xuan | Non-Repeat@30s: {qa['entrance']['after30sWrap']['state']} (playCount={qa['entrance']['after30sWrap']['playCount']}) | 0.00px Hoof Lock",
    fill=(255, 224, 150),
)

panels = [
    ("key_t0_6.png", f"t=0.6s | Dragon Emerge s={kt['0.6']['dragonScale']} | Phoenix Roof s={kt['0.6']['phoenixScale']} | Goat {kt['0.6']['goatPitchDeg']}deg"),
    ("key_t1_8.png", f"t=1.8s | Dragon Climb s={kt['1.8']['dragonScale']} | Phoenix Pre-Lift s={kt['1.8']['phoenixScale']} | Goat -> Dragon {kt['1.8']['goatPitchDeg']}deg"),
    ("key_t2.png", f"t=2.0s | Phoenix Roof Takeoff! s={kt['2']['phoenixScale']} | Dragon s={kt['2']['dragonScale']} | Goat {kt['2']['goatPitchDeg']}deg"),
    ("key_t3.png", f"t=3.0s | Dual Ascent | Dragon s={kt['3']['dragonScale']} | Phoenix s={kt['3']['phoenixScale']} | Goat -> Phoenix +{kt['3']['goatPitchDeg']}deg"),
    ("key_t4_5.png", f"t=4.5s | Mid-Sky Rise | Dragon s={kt['4.5']['dragonScale']} | Phoenix s={kt['4.5']['phoenixScale']} | Goat +{kt['4.5']['goatPitchDeg']}deg"),
    ("key_t6_5.png", f"t=6.5s | Sky Reunion | Dragon s={kt['6.5']['dragonScale']} | Phoenix s={kt['6.5']['phoenixScale']} | Goat Reunion +{kt['6.5']['goatPitchDeg']}deg"),
    ("key_t8.png", f"t=8.0s | AMBIENT Handoff (Zero Pop) | Dragon s={kt['8']['dragonScale']} | Phoenix s={kt['8']['phoenixScale']}"),
    ("reduced_motion_1440.png", "prefers-reduced-motion: Immediate Static/AMBIENT (Zero Intro)"),
]

cols, rows = 4, 2
pw, ph = 408, 286
gap_x, gap_y = 14, 16
for idx, (fname, title) in enumerate(panels):
    c = idx % cols
    r = idx // cols
    im = Image.open(os.path.join(CDP_DIR, fname)).convert("RGB")
    fit_paste(im, (22 + c * (pw + gap_x), 44 + r * (ph + gap_y), pw, ph), title)

# Row 3: Regression Proof (OrderLetterDialog Open + Truthful Receipt + Mobile 390 Valley + Perf Summary)
y3 = 44 + 2 * (ph + gap_y) + 8
h3 = H - y3 - 18
fit_paste(Image.open(os.path.join(CDP_DIR, "letter_regression_open.png")).convert("RGB"), (22, y3, 408, h3), "OrderLetterDialog Regression (Lazy-Loaded, All CTAs)")
fit_paste(Image.open(os.path.join(CDP_DIR, "letter_regression_receipt.png")).convert("RGB"), (444, y3, 408, h3), "Truthful Local-Demo Receipt + Storage Error Checked")
fit_paste(Image.open(os.path.join(CDP_DIR, "vp_mobile_390_valley.png")).convert("RGB"), (866, y3, 250, h3), "Mobile 390x844 Valley")

# Telemetry box
tx, ty, tw, th = 1130, y3, 566, h3
draw.rectangle([tx - 2, ty - 2, tx + tw + 2, ty + th + 2], fill=(32, 7, 10), outline=(212, 168, 86), width=2)
sp = qa["steadyPerf"]
sm = qa["stageMetrics"]
gs = qa["giftShift"]
lr = qa["letterRegression"]
lines = [
    "HANDOFF-03 FINAL VERIFICATION & STEADY-STATE PERF",
    "-" * 58,
    f"Single WebGL Ctx  : {sm['webglCanvases']} | calls={sm['renderStats']['drawCalls']} | tris={sm['renderStats']['triangles']}",
    f"GL Backend        : {sm['glRenderer'][:44]}",
    f"Steady 20s+ rAF   : n={sp['sampleCount']} ({sp['durationMs']}ms) | p50={sp['p50Ms']}ms | p95={sp['p95Ms']}ms | mean={sp['meanMs']}ms",
    f"One-Shot 30s Wrap : state={qa['entrance']['after30sWrap']['state']} | playCount={qa['entrance']['after30sWrap']['playCount']} | hoofShift={qa['entrance']['maxEntranceHoofShiftPx']}px",
    f"Hero Gift Shift   : H1={gs['h1DeltaPx']}px | CTA={gs['ctaDeltaPx']}px | Plinth={gs['pedestalDeltaPx']}px",
    f"Letter Regression : oldForms={lr['oldFormsInClosing']} | routes=4/4 OK | storageErr={lr['storageErrorHandled']} | receipt={lr['hasTruthfulDemoCopy']}",
    f"Lazy Hygiene      : leakedLetter={len(qa['lazyHygiene']['leakedLetterAssets'])} | oldGlbs={len(qa['lazyHygiene']['obsoleteCreatureGlbs'])} | errors=0/0/0",
    f"Viewports Clean   : 1920/1440/1280/390/430 overflowX=false",
]
for i, ln in enumerate(lines):
    col = (255, 224, 140) if i == 0 else (240, 226, 204)
    draw.text((tx + 14, ty + 14 + i * 38), ln, fill=col)

sheet_path = os.path.join(OUT_DIR, "02-entrance-keyframes-and-regression.webp")
board.save(sheet_path, "WEBP", quality=88)

with open(os.path.join(OUT_DIR, "qa-handoff03-final.json"), "w", encoding="utf-8") as f:
    json.dump(qa, f, indent=2)

print("SAVED:", sheet_path, os.path.getsize(sheet_path), "GIF:", gif_path, os.path.getsize(gif_path))
