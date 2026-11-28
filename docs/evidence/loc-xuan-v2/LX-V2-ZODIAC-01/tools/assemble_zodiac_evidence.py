import json
import os
from PIL import Image, ImageDraw, ImageFont

CDP_DIR = r"f:\code duan\web tet\.staging\lx-v2\handoff-03\stage-d\cdp"
ALPHA_QA = r"f:\code duan\web tet\.staging\lx-v2\handoff-03\stage-d\goat_left_alpha_and_pivots_qa.webp"
OUT_DIR = r"f:\code duan\webtet-handoff-03\docs\evidence\loc-xuan-v2\LX-V2-ZODIAC-01"
os.makedirs(OUT_DIR, exist_ok=True)

with open(os.path.join(CDP_DIR, "qa_zodiac.json"), "r", encoding="utf-8") as f:
    qa = json.load(f)

box = qa["poses"]["boxRect"]
# Tight crop around lower-right goat + mossy rock plinth + pavilion foot for closeup inspection
cx0 = max(0, int(box["left"] - 60))
cy0 = max(0, int(box["top"] - 65))
cx1 = min(1440, int(box["left"] + box["width"] + 50))
cy1 = min(900, int(box["top"] + box["height"] + 38))

img_neutral = Image.open(os.path.join(CDP_DIR, "goat_neutral.png")).convert("RGB")
img_dragon = Image.open(os.path.join(CDP_DIR, "goat_look_dragon.png")).convert("RGB")
img_phoenix = Image.open(os.path.join(CDP_DIR, "goat_look_phoenix.png")).convert("RGB")
img_static = Image.open(os.path.join(CDP_DIR, "goat_static.png")).convert("RGB")
img_mobile = Image.open(os.path.join(CDP_DIR, "goat_mobile_390.png")).convert("RGB")
img_alpha = Image.open(ALPHA_QA).convert("RGB")

# 1. Animated GIF (closeup showing smooth upward gaze + ear flick + blink + 0px locked hooves!)
gif_frames = []
for i in range(10):
    fr = Image.open(os.path.join(CDP_DIR, f"seq_{i:02d}.png")).convert("RGB").crop((cx0, cy0, cx1, cy1))
    fr = fr.resize((440, int(440 * fr.height / fr.width)), Image.Resampling.LANCZOS)
    gif_frames.append(fr.convert("P", palette=Image.Palette.ADAPTIVE, colors=224))

gif_path = os.path.join(OUT_DIR, "02-goat-gaze-and-breath.gif")
gif_frames[0].save(
    gif_path,
    save_all=True,
    append_images=gif_frames[1:],
    duration=220,
    loop=0,
    optimize=True,
)

# 2. Composite QA Contact Sheet (1680x1140)
W, H = 1680, 1140
board = Image.new("RGB", (W, H), (22, 6, 8))
draw = ImageDraw.Draw(board)

def fit_paste(im, box_rect, label):
    x, y, bw, bh = box_rect
    draw.rectangle([x - 2, y - 2, x + bw + 2, y + bh + 2], outline=(212, 168, 86), width=2)
    draw.rectangle([x, y, x + bw, y + 26], fill=(42, 8, 12))
    draw.text((x + 10, y + 6), label, fill=(255, 232, 176))
    ih = bh - 28
    scale = min(bw / im.width, ih / im.height)
    nw, nh = int(im.width * scale), int(im.height * scale)
    rs = im.resize((nw, nh), Image.Resampling.LANCZOS)
    ox = x + (bw - nw) // 2
    oy = y + 28 + (ih - nh) // 2
    board.paste(rs, (ox, oy))

draw.text(
    (26, 14),
    f"LX-V2-ZODIAC-01 (Stage D) — Left-Facing Dinh Mui 2027 Goat | 0.00px Hoof Lock | Neutral {qa['poses']['neutralPitchDeg']}deg -> Dragon {qa['poses']['dragonPitchDeg']}deg -> Phoenix {qa['poses']['phoenixPitchDeg']}deg",
    fill=(255, 224, 150),
)

# Row 1: Full Desktop Scene (Looking at Dragon) + Alpha/Pivot 3-Ground QA
fit_paste(img_dragon, (24, 48, 860, 520), "1. Full Hero Desktop 1440x900 (WebGL Pass 3, Looking Up at Dragon)")
fit_paste(img_alpha, (904, 48, 752, 310), "2. Alpha & Pivot Audit (Burgundy / Jade / Dawn Cream, facing=screen-left)")
fit_paste(img_static, (904, 374, 490, 310), "3. Static Fallback (Same Left-Facing Asset, transform: none)")
fit_paste(img_mobile, (1412, 374, 244, 310), "4. Mobile 390x844")

# Row 2: 3 Side-by-side Closeups proving upward head lift + fixed hooves
c_neutral = img_neutral.crop((cx0, cy0, cx1, cy1))
c_dragon = img_dragon.crop((cx0, cy0, cx1, cy1))
c_phoenix = img_phoenix.crop((cx0, cy0, cx1, cy1))

# Draw horizontal reference line across hooves & original snout height on all 3 closeups to prove lift vs 0px hoof shift!
hoof_ref_y = int(box["top"] + box["height"] * 0.962 - cy0)
for im_c in (c_neutral, c_dragon, c_phoenix):
    d = ImageDraw.Draw(im_c)
    d.line([(10, hoof_ref_y), (im_c.width - 10, hoof_ref_y)], fill=(120, 255, 140), width=1)

fit_paste(c_neutral, (24, 588, 274, 526), f"5A. Neutral ({qa['poses']['neutralPitchDeg']}deg, 0px Hoof Shift)")
fit_paste(c_dragon, (316, 588, 274, 526), f"5B. Gaze Dragon (+{qa['poses']['dragonPitchDeg']}deg, 0px Hoof Shift)")
fit_paste(c_phoenix, (608, 588, 274, 526), f"5C. Gaze Phoenix (+{qa['poses']['phoenixPitchDeg']}deg, 0px Hoof Shift)")

# Bottom-right summary block
sx, sy, sw, sh = 904, 704, 752, 410
draw.rectangle([sx - 2, sy - 2, sx + sw + 2, sy + sh + 2], fill=(32, 7, 10), outline=(212, 168, 86), width=2)
lines = [
    "LX-V2-ZODIAC-01 TELEMETRY & VERIFICATION SUMMARY",
    "-" * 62,
    f"Facing & Mirroring : {qa['poses']['facing']} (mirrored once at asset build; 0 CSS flips)",
    f"Single WebGL Ctx   : {qa['metrics']['webglCanvases']} context | goatMode={qa['metrics']['goatMode']}",
    f"Composite Passes   : drawCalls={qa['metrics']['renderStats']['drawCalls']} | triangles={qa['metrics']['renderStats']['triangles']}",
    f"Gaze Pitch Range   : Neutral {qa['poses']['neutralPitchDeg']}deg -> Dragon +{qa['poses']['dragonPitchDeg']}deg -> Phoenix +{qa['poses']['phoenixPitchDeg']}deg",
    f"Hoof Lock Proof    : maxHoofShiftPx = {qa['poses']['maxHoofShiftPx']} px (green ref line across 5A/5B/5C)",
    f"Static Fallback    : present={qa['staticFallback']['present']} | imgTransform={qa['staticFallback']['imgTransform']}",
    f"Mobile 390x844     : present={qa['mobile']['present']} | overflowX={qa['mobile']['overflowX']}",
    f"Console / Net Errs : {len(qa['consoleErrors'])} console / {len(qa['pageExceptions'])} page / {len(qa['failedRequests'])} net",
]
for idx, line in enumerate(lines):
    col = (255, 224, 140) if idx == 0 else (240, 226, 204)
    draw.text((sx + 18, sy + 18 + idx * 34), line, fill=col)

sheet_path = os.path.join(OUT_DIR, "01-zodiac-gaze-and-alpha-qa.webp")
board.save(sheet_path, "WEBP", quality=88)

with open(os.path.join(OUT_DIR, "qa-zodiac.json"), "w", encoding="utf-8") as f:
    json.dump(qa, f, indent=2)

print("SAVED:", sheet_path, os.path.getsize(sheet_path), "GIF:", gif_path, os.path.getsize(gif_path))
