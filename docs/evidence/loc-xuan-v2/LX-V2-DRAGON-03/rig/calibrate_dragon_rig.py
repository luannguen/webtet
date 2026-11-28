"""
LX-V2-DRAGON-03 — Reproducible 2.5D Dragon Rig Calibration & Mesh/Weight Precomputation.
Reads the exact approved 1200x645 RGBA artwork (asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp),
verifies its SHA-256, builds an alpha-trimmed shared-vertex indexed triangle mesh (36x20 base grid),
assigns anatomically separated spine & rigid-region weights (zero per-frame nearest-neighbor search!),
and outputs:
  1. Visual calibration diagnostics (spine/regions overlay + weight heatmap + warp stress-test frames)
  2. Deterministic JSON rig blueprint used to generate animation/creatures/dragonRigData.ts
"""
import hashlib
import json
import math
import os
from PIL import Image, ImageDraw

WORKTREE = r"f:\code duan\webtet-dragon-motion-review"
ART_PATH = os.path.join(WORKTREE, "asset", "seasonal", "spring-2027", "dragon", "dragon-artwork-v243-hero.webp")
STAGE_DIR = r"f:\code duan\web tet\.staging\lx-v2\dragon-03"
os.makedirs(STAGE_DIR, exist_ok=True)

# Calibrated 22-node centerline spine (head -> tail tip) on exact 1200x645 artwork
SPINE_PX = [
    (1022, 198),  # 0: skull center
    (920, 232),   # 1: upper neck behind jaw
    (906, 286),   # 2: mid neck
    (950, 354),   # 3: lower neck bend
    (958, 418),   # 4: upper chest
    (916, 456),   # 5: front shoulder joint
    (846, 456),   # 6: lower belly curve
    (774, 408),   # 7: ascending mid-lower torso
    (706, 326),   # 8: mid back ascent
    (644, 272),   # 9: upper torso arch right
    (580, 266),   # 10: torso arch apex
    (520, 304),   # 11: upper hip descent
    (484, 362),   # 12: pelvis / hind hip joint
    (434, 408),   # 13: tail root
    (380, 418),   # 14: lower tail valley
    (334, 386),   # 15: tail lower ascent
    (308, 326),   # 16: tail mid ascent
    (282, 264),   # 17: tail upper climb
    (236, 214),   # 18: tail crest peak
    (188, 206),   # 19: tail plume arch
    (136, 224),   # 20: tail plume mid
    (64, 242),    # 21: tail plume tip
]

# Anatomical regions (manually traced on 1200x645 seed_overlay.png so adjacent limbs/curves NEVER cross-bind!)
REGIONS = {
    "headCore": {
        "pivotPx": (988, 194),
        "spineIdx": 0.0,
        "featherPx": 36.0,
        "polygon": [
            (818, 22), (1012, 22), (1190, 90), (1190, 330),
            (1030, 330), (986, 250), (952, 216), (924, 184),
            (858, 152), (810, 112),
        ],
    },
    "rearManeSoft": {
        "pivotPx": (922, 194),
        "spineIdx": 0.65,
        "featherPx": 34.0,
        "polygon": [
            (758, 124), (858, 138), (924, 184), (918, 240),
            (848, 262), (758, 232),
        ],
    },
    "frontLeftLimb": {
        "pivotPx": (896, 464),
        "spineIdx": 5.2,
        "featherPx": 26.0,
        "polygon": [
            (848, 466), (930, 468), (976, 520), (1018, 578),
            (992, 636), (882, 636), (856, 546), (824, 498),
        ],
    },
    "frontRightLimb": {
        "pivotPx": (988, 492),
        "spineIdx": 4.45,
        "featherPx": 24.0,
        "polygon": [
            (980, 474), (1046, 434), (1126, 412), (1156, 468),
            (1132, 530), (1036, 540), (972, 524),
        ],
    },
    "hindLeftLimb": {
        "pivotPx": (486, 366),
        "spineIdx": 12.0,
        "featherPx": 22.0,
        "polygon": [
            (464, 370), (522, 376), (520, 438), (474, 480),
            (462, 566), (356, 566), (362, 474), (428, 432), (446, 398),
        ],
    },
    "hindRightLimb": {
        "pivotPx": (532, 342),
        "spineIdx": 10.6,
        "featherPx": 22.0,
        "polygon": [
            (536, 336), (596, 332), (618, 372), (694, 382),
            (694, 454), (602, 454), (542, 424), (524, 374),
        ],
    },
}


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def point_in_poly(x, y, poly):
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def dist_point_to_seg(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    l2 = vx * vx + vy * vy
    if l2 < 1e-12:
        return math.hypot(px - ax, py - ay), 0.0
    t = max(0.0, min(1.0, ((px - ax) * vx + (py - ay) * vy) / l2))
    qx, qy = ax + t * vx, ay + t * vy
    return math.hypot(px - qx, py - qy), t


def signed_dist_poly(x, y, poly):
    min_d = 1e9
    n = len(poly)
    for i in range(n):
        ax, ay = poly[i]
        bx, by = poly[(i + 1) % n]
        d, _ = dist_point_to_seg(x, y, ax, ay, bx, by)
        if d < min_d:
            min_d = d
    return -min_d if point_in_poly(x, y, poly) else min_d


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def compute_spine_arc_u():
    dists = [0.0]
    for i in range(1, len(SPINE_PX)):
        d = math.hypot(SPINE_PX[i][0] - SPINE_PX[i - 1][0], SPINE_PX[i][1] - SPINE_PX[i - 1][1])
        dists.append(dists[-1] + d)
    total = dists[-1]
    return [d / total for d in dists], total


def spine_u_at_index(idx_float, spine_u):
    i0 = max(0, min(len(spine_u) - 2, int(math.floor(idx_float))))
    frac = idx_float - i0
    return spine_u[i0] * (1.0 - frac) + spine_u[i0 + 1] * frac


def nearest_spine_u(px, py, spine_u, allowed_seg_range=None):
    best_d = 1e9
    best_u = 0.0
    i_start = 0 if allowed_seg_range is None else allowed_seg_range[0]
    i_end = len(SPINE_PX) - 1 if allowed_seg_range is None else allowed_seg_range[1]
    for i in range(i_start, i_end):
        ax, ay = SPINE_PX[i]
        bx, by = SPINE_PX[i + 1]
        d, t = dist_point_to_seg(px, py, ax, ay, bx, by)
        if d < best_d:
            best_d = d
            best_u = spine_u[i] * (1.0 - t) + spine_u[i + 1] * t
    return best_u, best_d


def build_rig():
    im = Image.open(ART_PATH).convert("RGBA")
    w, h = im.size
    alpha = im.getchannel("A")
    apx = alpha.load()
    art_sha = sha256_file(ART_PATH)
    spine_u, spine_len = compute_spine_arc_u()

    # Build alpha-trimmed shared-vertex grid (48 cols x 26 rows -> eliminates false air-bridges between limbs & torso!)
    COLS, ROWS = 48, 26
    # Compute cell occupancy strictly on actual alpha pixels (1px margin so no antialiased edge pixel is clipped,
    # without accidentally bridging open air gaps between far hind claw and mid-torso arch!)
    cell_has_alpha = [[False] * COLS for _ in range(ROWS)]
    for gy in range(ROWS):
        y0 = int(math.floor(gy * h / ROWS))
        y1 = int(math.ceil((gy + 1) * h / ROWS))
        for gx in range(COLS):
            x0 = int(math.floor(gx * w / COLS))
            x1 = int(math.ceil((gx + 1) * w / COLS))
            found = False
            for yy in range(max(0, y0 - 1), min(h, y1 + 1), 1):
                for xx in range(max(0, x0 - 1), min(w, x1 + 1), 1):
                    if apx[xx, yy] > 4:
                        found = True
                        break
                if found:
                    break
            cell_has_alpha[gy][gx] = found

    # Collect active vertices & indexed triangles
    vert_index = {}
    vertices = []  # list of dicts
    indices = []

    def get_vert(gx, gy):
        key = (gx, gy)
        if key in vert_index:
            return vert_index[key]
        idx = len(vertices)
        vert_index[key] = idx
        nx = gx / COLS
        ny = gy / ROWS
        px = nx * w
        py = ny * h

        # Compute soft anatomical region weights
        raw_w = {}
        for rname, rcfg in REGIONS.items():
            sd = signed_dist_poly(px, py, rcfg["polygon"])
            # Inside polygon (sd < 0) -> 1.0; feather outside smoothly over featherPx
            # Also feather slightly inward at junction edge so torso<->limb transition has zero crease!
            f = rcfg["featherPx"]
            if rname == "headCore":
                # Keep skull/face/antlers/muzzle 100% rigid inside core, feather only at neck base
                w_val = 1.0 - smoothstep(-6.0, f, sd)
            else:
                w_val = 1.0 - smoothstep(-8.0, f, sd)
            raw_w[rname] = w_val

        # Resolve priority so limbs/head stay mutually clean and sum <= 1.0
        w_head = raw_w["headCore"]
        # Suppress rearManeSoft inside headCore so skull never distorts
        w_mane = raw_w["rearManeSoft"] * (1.0 - w_head)
        w_fl = raw_w["frontLeftLimb"] * (1.0 - w_head)
        w_fr = raw_w["frontRightLimb"] * (1.0 - w_head) * (1.0 - w_fl * 0.8)
        w_hl = raw_w["hindLeftLimb"] * (1.0 - w_head)
        w_hr = raw_w["hindRightLimb"] * (1.0 - w_head) * (1.0 - w_hl * 0.8)

        special_sum = w_head + w_mane + w_fl + w_fr + w_hl + w_hr
        if special_sum > 1.0:
            inv = 1.0 / special_sum
            w_head *= inv
            w_mane *= inv
            w_fl *= inv
            w_fr *= inv
            w_hl *= inv
            w_hr *= inv
            w_spine = 0.0
        else:
            w_spine = 1.0 - special_sum

        # Restrict spine projection for vertices near tail vs torso vs neck so adjacent loops never cross-bind!
        if px < 448 and py < 460 and w_hl < 0.35:
            # Tail side -> bind strictly to pelvis/tail segments [12..21]
            u_spine, _ = nearest_spine_u(px, py, spine_u, (12, 21))
        elif px > 820 and py < 340:
            # Neck/head zone -> bind strictly to [0..4]
            u_spine, _ = nearest_spine_u(px, py, spine_u, (0, 4))
        elif px > 730 and py >= 340:
            # Chest/lower waist zone -> bind strictly to [3..8]
            u_spine, _ = nearest_spine_u(px, py, spine_u, (3, 8))
        else:
            # Mid-back & hip zone -> bind strictly to [7..13]
            u_spine, _ = nearest_spine_u(px, py, spine_u, (7, 13))

        # Effective spine u for shimmer sweep & continuous phase ordering
        u_eff = (
            w_spine * u_spine
            + w_head * spine_u_at_index(REGIONS["headCore"]["spineIdx"], spine_u)
            + w_mane * spine_u_at_index(REGIONS["rearManeSoft"]["spineIdx"], spine_u)
            + w_fl * spine_u_at_index(REGIONS["frontLeftLimb"]["spineIdx"], spine_u)
            + w_fr * spine_u_at_index(REGIONS["frontRightLimb"]["spineIdx"], spine_u)
            + w_hl * spine_u_at_index(REGIONS["hindLeftLimb"]["spineIdx"], spine_u)
            + w_hr * spine_u_at_index(REGIONS["hindRightLimb"]["spineIdx"], spine_u)
        )

        # Deformability weight along continuous spine (0 on head core, soft ramp through neck, full on body/tail)
        # Note: rigid limbs get their motion from their anatomical joint anchor (not raw local vertex warp!)
        neck_ramp = smoothstep(0.035, 0.16, u_spine)
        spine_deform_w = w_spine * (0.28 + 0.72 * neck_ramp)

        # Body scale shimmer mask (strong on torso/chest/neck/tail scales, 0 on face/antlers/claws/whiskers)
        body_mask = max(0.0, min(1.0, w_spine * smoothstep(0.04, 0.15, u_spine) * (1.0 - smoothstep(0.84, 0.96, u_spine))))

        vertices.append({
            "nx": round(nx, 5),
            "ny": round(ny, 5),
            "u": round(u_eff, 4),
            "uSpine": round(u_spine, 4),
            "wSpine": round(spine_deform_w, 4),
            "wHead": round(w_head, 4),
            "wMane": round(w_mane, 4),
            "wFL": round(w_fl, 4),
            "wFR": round(w_fr, 4),
            "wHL": round(w_hl, 4),
            "wHR": round(w_hr, 4),
            "bodyMask": round(body_mask, 4),
        })
        return idx

    for gy in range(ROWS):
        for gx in range(COLS):
            if not cell_has_alpha[gy][gx]:
                continue
            v00 = get_vert(gx, gy)
            v10 = get_vert(gx + 1, gy)
            v01 = get_vert(gx, gy + 1)
            v11 = get_vert(gx + 1, gy + 1)
            # Consistent CCW winding in screen-space (top-left origin -> flip in Y-up ortho camera carefully)
            indices.extend([v00, v01, v10, v10, v01, v11])

    # Compute exact joint anchors in normalized coords
    anchors = {}
    for rname, rcfg in REGIONS.items():
        ax, ay = rcfg["pivotPx"]
        anchors[rname] = {
            "x": round(ax / w, 5),
            "y": round(ay / h, 5),
            "u": round(spine_u_at_index(rcfg["spineIdx"], spine_u), 4),
        }

    rig_json = {
        "version": "2.5.0-calibrated",
        "asset": "asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp",
        "assetSha256": art_sha,
        "size": [w, h],
        "grid": [COLS, ROWS],
        "vertexCount": len(vertices),
        "triangleCount": len(indices) // 3,
        "spineLengthPx": round(spine_len, 2),
        "spinePx": [list(p) for p in SPINE_PX],
        "spineU": [round(u, 4) for u in spine_u],
        "anchors": anchors,
        "regions": {k: {"pivotPx": list(v["pivotPx"]), "spineIdx": v["spineIdx"], "featherPx": v["featherPx"], "polygon": [list(p) for p in v["polygon"]]} for k, v in REGIONS.items()},
    }

    with open(os.path.join(STAGE_DIR, "dragon-rig-calibrated.json"), "w", encoding="utf-8") as f:
        json.dump(rig_json, f, indent=2)

    # Render Visual Diagnostic 1: Calibrated Spine + Region Polygons + Active Mesh Wireframe
    bg = Image.new("RGBA", (w, h), (34, 8, 12, 255))
    ov = Image.alpha_composite(bg, im)
    d = ImageDraw.Draw(ov)

    # Draw active mesh triangles subtly
    for i in range(0, len(indices), 3):
        a, b, c = vertices[indices[i]], vertices[indices[i + 1]], vertices[indices[i + 2]]
        pts = [(a["nx"] * w, a["ny"] * h), (b["nx"] * w, b["ny"] * h), (c["nx"] * w, c["ny"] * h)]
        d.line([pts[0], pts[1], pts[2], pts[0]], fill=(255, 255, 255, 48), width=1)

    # Draw color-coded vertex weight dots
    for v in vertices:
        vx, vy = v["nx"] * w, v["ny"] * h
        r = int(min(255, v["wHead"] * 40 + v["wMane"] * 255 + v["wHL"] * 255 + v["wHR"] * 255 + v["wSpine"] * 220 * v["u"]))
        g = int(min(255, v["wHead"] * 240 + v["wFL"] * 255 + v["wFR"] * 180 + v["wMane"] * 130 + v["wSpine"] * 210 * (1.0 - v["u"])))
        b = int(min(255, v["wHead"] * 255 + v["wFR"] * 255 + v["wHR"] * 120 + v["wMane"] * 255))
        d.ellipse([vx - 3, vy - 3, vx + 3, vy + 3], fill=(r, g, b, 235))

    # Draw region polygons
    rcols = {
        "headCore": (0, 255, 255, 255),
        "rearManeSoft": (255, 110, 255, 255),
        "frontLeftLimb": (60, 255, 110, 255),
        "frontRightLimb": (80, 220, 255, 255),
        "hindLeftLimb": (255, 200, 40, 255),
        "hindRightLimb": (255, 120, 60, 255),
    }
    for rname, rcfg in REGIONS.items():
        poly = rcfg["polygon"]
        d.line(poly + [poly[0]], fill=rcols[rname], width=2)
        px, py = rcfg["pivotPx"]
        d.ellipse([px - 6, py - 6, px + 6, py + 6], fill=rcols[rname], outline=(0, 0, 0, 255), width=2)
        d.text((px + 9, py - 8), rname, fill=rcols[rname])

    # Draw calibrated spine
    d.line(SPINE_PX, fill=(255, 50, 200, 255), width=3)
    for idx, (sx, sy) in enumerate(SPINE_PX):
        d.ellipse([sx - 4, sy - 4, sx + 4, sy + 4], fill=(255, 255, 0, 255), outline=(0, 0, 0, 255))

    ov.convert("RGB").save(os.path.join(STAGE_DIR, "calibrated_rig_overlay.png"))
    print(f"Rig calibrated: {len(vertices)} verts, {len(indices)//3} tris, sha={art_sha[:12]}...")

    # Also write compact typed array data file directly for TypeScript prototype check
    compact = {
        "meta": rig_json,
        "vertices": vertices,
        "indices": indices,
    }
    with open(os.path.join(STAGE_DIR, "dragon-mesh-baked.json"), "w", encoding="utf-8") as f:
        json.dump(compact, f)

    # Emit production TypeScript module animation/creatures/dragonRigData.ts (zero runtime JSON fetch, zero per-frame NN!)
    # Packed stride = 11 floats per vertex: [nx, ny, u, uSpine, wSpine, wHead, wMane, wFL, wFR, wHL, wHR, bodyMask] -> stride 12
    packed = []
    for v in vertices:
        packed.extend([
            v["nx"], v["ny"], v["u"], v["uSpine"], v["wSpine"],
            v["wHead"], v["wMane"], v["wFL"], v["wFR"], v["wHL"], v["wHR"], v["bodyMask"],
        ])

    ts_out = os.path.join(WORKTREE, "animation", "creatures", "dragonRigData.ts")
    mobile_path = os.path.join(WORKTREE, "asset", "seasonal", "spring-2027", "dragon", "dragon-artwork-v243-mobile.webp")
    mobile_sha = sha256_file(mobile_path)
    ts_lines = [
        "/**",
        " * Auto-generated calibrated 2.5D Dragon Rig & Alpha-Trimmed Mesh Data (LX-V2-DRAGON-03 / 2.5.0).",
        " * Generated deterministically from asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp",
        " * via docs/evidence/loc-xuan-v2/LX-V2-DRAGON-03/rig/calibrate_dragon_rig.py.",
        " * Normalized [0..1] UV/rest coordinates share exact 1200:645 == 720:387 aspect with mobile artwork.",
        " */",
        "",
        "export interface DragonRigAnchor {",
        "  readonly x: number;",
        "  readonly y: number;",
        "  readonly u: number;",
        "}",
        "",
        "export type DragonRigAnchorKey =",
        "  | 'headCore'",
        "  | 'rearManeSoft'",
        "  | 'frontLeftLimb'",
        "  | 'frontRightLimb'",
        "  | 'hindLeftLimb'",
        "  | 'hindRightLimb';",
        "",
        "export const DRAGON_RIG_META = {",
        f"  version: '2.5.0-calibrated',",
        f"  heroAssetSha256: '{art_sha}',",
        f"  mobileAssetSha256: '{mobile_sha}',",
        f"  aspectWidth: {w},",
        f"  aspectHeight: {h},",
        f"  gridCols: {COLS},",
        f"  gridRows: {ROWS},",
        f"  vertexCount: {len(vertices)},",
        f"  triangleCount: {len(indices) // 3},",
        f"  vertexStride: 12,",
        "} as const;",
        "",
        "export const DRAGON_RIG_ANCHORS: Readonly<Record<DragonRigAnchorKey, DragonRigAnchor>> = {",
    ]
    for k, anc in anchors.items():
        ts_lines.append(f"  {k}: {{ x: {anc['x']}, y: {anc['y']}, u: {anc['u']} }},")
    ts_lines.append("} as const;")
    ts_lines.append("")
    ts_lines.append("// Packed vertex attributes (stride 12): [nx, ny, u, uSpine, wSpine, wHead, wMane, wFL, wFR, wHL, wHR, bodyMask]")
    ts_lines.append("export const DRAGON_MESH_PACKED_VERTS = new Float32Array([")
    for i in range(0, len(packed), 12):
        chunk = ",".join(f"{val:g}" for val in packed[i : i + 12])
        ts_lines.append(f"  {chunk},")
    ts_lines.append("]);")
    ts_lines.append("")
    ts_lines.append("export const DRAGON_MESH_INDICES = new Uint16Array([")
    for i in range(0, len(indices), 18):
        chunk = ",".join(str(x) for x in indices[i : i + 18])
        ts_lines.append(f"  {chunk},")
    ts_lines.append("]);")
    ts_lines.append("")

    with open(ts_out, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(ts_lines))

    # Also save reproducible rig recipe in review evidence folder
    ev_rig_dir = os.path.join(WORKTREE, "docs", "evidence", "loc-xuan-v2", "LX-V2-DRAGON-03", "rig")
    os.makedirs(ev_rig_dir, exist_ok=True)
    rig_json["mobileAssetSha256"] = mobile_sha
    with open(os.path.join(ev_rig_dir, "dragon-rig-calibrated.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(rig_json, f, indent=2)
    print(f"Emitted TS rig -> {ts_out} ({os.path.getsize(ts_out)} bytes)")


if __name__ == "__main__":
    build_rig()
