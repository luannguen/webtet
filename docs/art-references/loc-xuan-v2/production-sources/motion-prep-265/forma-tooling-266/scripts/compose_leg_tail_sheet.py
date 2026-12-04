# Stitch 4 headless Blender 5.3 renders into one labeled Phase 4 visual proof contact sheet.
import sys
from pathlib import Path
from PIL import Image, ImageDraw

if len(sys.argv) < 3:
    raise SystemExit("Usage: python compose_leg_tail_sheet.py <panels_dir> <out_png>")

pdir = Path(sys.argv[1])
out_png = Path(sys.argv[2])

panels = [
    (pdir / "p1_full.png", "1. BASELINE t=2.4833s | Right Profile Context (Cyan=Toe4.R, Gold=TailR Plume, Pink=Hit Tris)"),
    (pdir / "p2_macro_side.png", "2. BASELINE t=2.4833s | Macro Right-Oblique: Toe4.R Talon Piercing Plume 19:6:9:10:255 (5.60mm)"),
    (pdir / "p3_macro_rear.png", "3. BASELINE t=2.4833s | Macro Ventral Cross-Section: Rigid Talon Slicing Through Tail Sheet"),
    (pdir / "p4_patched_macro.png", "4. SURGICAL FLIGHT-ONLY FIX (In-Memory, -0.65rad) | Same Camera: Clear Air Gap (0/481 Hits, 0/3841 Strain)"),
]

tw, th = 800, 600
hdr = 34
sheet = Image.new("RGB", (tw * 2, (th + hdr) * 2), (14, 12, 16))
draw = ImageDraw.Draw(sheet)

for idx, (fp, title) in enumerate(panels):
    col, row = idx % 2, idx // 2
    x0, y0 = col * tw, row * (th + hdr)
    draw.rectangle([x0, y0, x0 + tw - 1, y0 + hdr - 1], fill=(28, 22, 26))
    draw.text((x0 + 12, y0 + 10), title, fill=(252, 232, 198))
    im = Image.open(fp).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
    sheet.paste(im, (x0, y0 + hdr))

sheet.save(out_png, optimize=True)
print("SHEET_OK", out_png, sheet.size)
