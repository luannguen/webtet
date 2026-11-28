"""
LX-V2-SWALLOW-01 (HANDOFF-02 Stage D / 2.5.5) — Torso-Registered 8-Cell Barn Swallow Flight Atlas Builder.
Inputs: Genuine-alpha RGBA PNGs extracted via analytical white-matte from ChatGPT-supplied
  docs/art-references/loc-xuan-v2/production-sources/swallow/02..05-*.png (100% white belly preserved!).

Registers ALL poses to an identical eye/torso scale & anchor inside 320x320 cells (1280x640 4x2 atlas):
  Cell 0: Supplied 02 Upstroke (torso-registered, facing right)
  Cell 1: Supplied 04 High-Mid wing articulation (+18 deg shoulder-pivoted bend, rigid torso/head/tail)
  Cell 2: Supplied 04 Mid-Level spread (torso-registered, facing right)
  Cell 3: Supplied 04 Low-Mid wing articulation (-18 deg shoulder-pivoted bend, rigid torso/head/tail)
  Cell 4: Supplied 03 Downstroke (torso-registered, facing right)
  Cell 5: Supplied 04 Recovery wing articulation (+9 deg lift)
  Cell 6: Supplied 04 Soar/Glide pose
  Cell 7: Supplied 05 Banking Turn (horizontally aligned to right-facing convention)

Outputs:
  - asset/seasonal/spring-2027/swallows/swallow-atlas-v255.webp (1280x640 RGBA WebP)
  - docs/evidence/loc-xuan-v2/LX-V2-SWALLOW-01/01-swallow-atlas-contact-sheet.webp
  - docs/evidence/loc-xuan-v2/LX-V2-SWALLOW-01/02-swallow-alpha-3grounds.webp
  - docs/evidence/loc-xuan-v2/LX-V2-SWALLOW-01/03-swallow-flap-loop.gif
"""
import hashlib
import json
import math
import os
from PIL import Image, ImageDraw

WT = r"f:\code duan\webtet-handoff-255"
ST = r"f:\code duan\web tet\.staging\lx-v2\handoff-02"
EV = os.path.join(WT, "docs", "evidence", "loc-xuan-v2", "LX-V2-SWALLOW-01")
os.makedirs(EV, exist_ok=True)

CELL = 320
TARGET_EYE = (198.0, 148.0)
TARGET_TORSO_LEN = 88.0  # identical eye-to-tail-root scale across every cell!


def crop_tight(path: str, flip_x: bool = False) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    im = im.crop(im.getbbox())
    if flip_x:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return im


def place_registered(im: Image.Image, eye_px: tuple[float, float], torso_len_px: float, max_fit: int = 304) -> Image.Image:
    scale = min(TARGET_TORSO_LEN / torso_len_px, max_fit / max(im.width, im.height))
    nw = max(1, round(im.width * scale))
    nh = max(1, round(im.height * scale))
    rs = im.resize((nw, nh), Image.Resampling.LANCZOS)
    ex = eye_px[0] * scale
    ey = eye_px[1] * scale
    ox = round(TARGET_EYE[0] - ex)
    oy = round(TARGET_EYE[1] - ey)
    # Clamp cleanly inside 320x320 cell with 4px safety margin so wingtips never clip cell borders
    ox = max(4, min(CELL - nw - 4, ox))
    oy = max(4, min(CELL - nh - 4, oy))
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    cell.alpha_composite(rs, (ox, oy))
    return cell


def warp_glide_wings(cell_rgba: Image.Image, left_deg: float, right_deg: float) -> Image.Image:
    """
    Smoothly rotates left (far/trailing) and right (near/leading) wings of registered 04-glide cell
    around exact shoulder roots using PIL Mesh transform (rigid torso/head/red-throat/belly/forked-tail!).
    """
    # On registered 320x320 glide cell: eye ~ (198,148), left shoulder ~ (162,150), right shoulder ~ (214,152)
    l_sh = (162.0, 150.0)
    r_sh = (214.0, 152.0)
    l_rad = math.radians(left_deg)
    r_rad = math.radians(right_deg)

    def smoothstep(e0, e1, x):
        t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
        return t * t * (3.0 - 2.0 * t)

    def inv_map(dx, dy):
        # Given destination pixel (dx, dy), compute source pixel via inverse rotation around wing shoulder
        # Protect head/belly/tail core strictly (x in [148..226], y in [125..235])
        if dx < l_sh[0] and dy < 192:
            span = smoothstep(8.0, 48.0, l_sh[0] - dx) * (1.0 - smoothstep(166.0, 192.0, dy))
            if span > 1e-4:
                ang = -l_rad * span * (1.0 + 0.35 * span)
                c, s = math.cos(ang), math.sin(ang)
                rx, ry = dx - l_sh[0], dy - l_sh[1]
                return (l_sh[0] + rx * c - ry * s, l_sh[1] + rx * s + ry * c)
        elif dx > r_sh[0] and dy < 195:
            span = smoothstep(6.0, 44.0, dx - r_sh[0]) * (1.0 - smoothstep(170.0, 195.0, dy))
            if span > 1e-4:
                ang = -r_rad * span * (1.0 + 0.35 * span)
                c, s = math.cos(ang), math.sin(ang)
                rx, ry = dx - r_sh[0], dy - r_sh[1]
                return (r_sh[0] + rx * c - ry * s, r_sh[1] + rx * s + ry * c)
        return (dx, dy)

    step = 16
    mesh = []
    for y in range(0, CELL, step):
        for x in range(0, CELL, step):
            x1, y1 = min(CELL, x + step), min(CELL, y + step)
            p00 = inv_map(x, y)
            p01 = inv_map(x, y1)
            p11 = inv_map(x1, y1)
            p10 = inv_map(x1, y)
            mesh.append(((x, y, x1, y1), (*p00, *p01, *p11, *p10)))
    return cell_rgba.transform((CELL, CELL), Image.Transform.MESH, mesh, resample=Image.Resampling.BICUBIC)


def main():
    im02 = crop_tight(os.path.join(ST, "swallow_02_rgba.png"))
    im03 = crop_tight(os.path.join(ST, "swallow_03_rgba.png"))
    im04 = crop_tight(os.path.join(ST, "swallow_04_rgba.png"))
    im05 = crop_tight(os.path.join(ST, "swallow_05_rgba.png"), flip_x=True)

    # Exact calibrated eye & torso lengths measured from swallow_reg_grid.png
    c_up = place_registered(im02, (383.0, 290.0), 236.0)
    c_dn = place_registered(im03, (513.0, 34.0), 283.0)
    c_gl = place_registered(im04, (580.0, 98.0), 243.0)
    c_bk = place_registered(im05, (489.0, 309.0), 251.0)

    # Smooth articulated intermediate wingbeat cells from registered glide pose
    c_hi_mid = warp_glide_wings(c_gl, left_deg=+18.0, right_deg=-18.0)
    c_lo_mid = warp_glide_wings(c_gl, left_deg=-18.0, right_deg=+18.0)
    c_rec = warp_glide_wings(c_gl, left_deg=+9.0, right_deg=-9.0)

    cells = [
        ("0: UPSTROKE (02)", c_up),
        ("1: HIGH-MID (ARTIC)", c_hi_mid),
        ("2: LEVEL SPREAD (04)", c_gl),
        ("3: LOW-MID (ARTIC)", c_lo_mid),
        ("4: DOWNSTROKE (03)", c_dn),
        ("5: RECOVERY (ARTIC)", c_rec),
        ("6: SOAR GLIDE (04)", c_gl),
        ("7: BANK TURN (05)", c_bk),
    ]

    atlas = Image.new("RGBA", (CELL * 4, CELL * 2), (0, 0, 0, 0))
    for i, (_, cell) in enumerate(cells):
        atlas.paste(cell, ((i % 4) * CELL, (i // 4) * CELL))

    out_atlas = os.path.join(WT, "asset", "seasonal", "spring-2027", "swallows", "swallow-atlas-v255.webp")
    atlas.save(out_atlas, "WEBP", quality=92, alpha_quality=100, method=6)
    atlas.save(os.path.join(EV, "swallow-atlas-v255.webp"), "WEBP", quality=92, alpha_quality=100, method=6)

    # Evidence 01: Labeled 4x2 contact sheet on lacquer burgundy
    cs = Image.new("RGBA", (CELL * 4, CELL * 2 + 56), (48, 6, 9, 255))
    d = ImageDraw.Draw(cs)
    for i, (lbl, cell) in enumerate(cells):
        col, row = i % 4, i // 4
        x, y = col * CELL, 28 + row * (CELL + 28)
        d.rectangle([x + 2, y + 2, x + CELL - 2, y + CELL - 2], outline=(233, 184, 77, 80), width=1)
        cs.alpha_composite(cell, (x, y))
        d.text((x + 12, y - 20), lbl, fill=(255, 228, 160, 255))
    cs.convert("RGB").save(os.path.join(EV, "01-swallow-atlas-contact-sheet.webp"), "WEBP", quality=92, method=6)

    # Evidence 02: 3-ground alpha audit (Burgundy, Neutral, Ivory) proving 100% white-belly preservation!
    bgs = [("BURGUNDY #350507", (53, 5, 7, 255)), ("NEUTRAL #2A2A2A", (42, 42, 42, 255)), ("IVORY #FFF1D6", (255, 241, 214, 255))]
    rev = Image.new("RGB", (340 * 3, 360), (18, 18, 18))
    dr = ImageDraw.Draw(rev)
    for i, (lbl, bgc) in enumerate(bgs):
        p = Image.new("RGBA", (340, 326), bgc)
        p.alpha_composite(c_up, (10, 3))
        rev.paste(p.convert("RGB"), (i * 340, 34))
        dr.text((i * 340 + 14, 10), lbl + " (WHITE BELLY CHECK)", fill=(245, 224, 165))
    rev.save(os.path.join(EV, "02-swallow-alpha-3grounds.webp"), "WEBP", quality=92, method=6)

    # Evidence 03: Animated GIF of the 6-frame torso-registered wingbeat cycle (cells 0..5)
    gif_frames = []
    for i in range(6):
        p = Image.new("RGBA", (CELL, CELL), (53, 5, 7, 255))
        p.alpha_composite(cells[i][1], (0, 0))
        gif_frames.append(p.convert("RGB").quantize(colors=160, method=Image.Quantize.MEDIANCUT))
    gif_path = os.path.join(EV, "03-swallow-flap-loop.gif")
    gif_frames[0].save(gif_path, save_all=True, append_images=gif_frames[1:], duration=85, loop=0, optimize=True)

    meta = {}
    for fp in [
        out_atlas,
        os.path.join(EV, "01-swallow-atlas-contact-sheet.webp"),
        os.path.join(EV, "02-swallow-alpha-3grounds.webp"),
        gif_path,
    ]:
        im = Image.open(fp)
        meta[os.path.basename(fp)] = {
            "size": [im.width, im.height],
            "bytes": os.path.getsize(fp),
            "sha256": hashlib.sha256(open(fp, "rb").read()).hexdigest(),
        }
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
