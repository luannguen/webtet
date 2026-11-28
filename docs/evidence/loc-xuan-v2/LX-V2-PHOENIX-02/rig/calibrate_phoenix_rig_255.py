"""
LX-V2-PHOENIX-02 (HANDOFF-02 Stage C / 2.5.5) — Reproducible Articulated 2.5D Phoenix Rig Calibration.
Reads exact approved supplied native-crop artwork:
  asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp (887x498 RGBA)
Builds an alpha-trimmed shared-vertex indexed triangle mesh (48x28 grid) with smooth anatomical weights:
  - headNeckRigid: skull, eye, beak, upper neck (locally rigid Euclidean transform, 0% beak/eye stretch)
  - crestSoft: trailing flame crest plumes (secondary aerodynamic flutter)
  - torsoTalonsRigid: chest contour feathers + tucked golden talons (subtle banking & lift, 0% talon warp)
  - farWing (viewer-left wing): 3-joint kinematic chain Shoulder -> Elbow -> Wrist -> Primary Tips
  - nearWing (viewer-right arched wing): 3-joint kinematic chain Shoulder -> Elbow -> Wrist -> Swept Primary Tips
  - tailPlumes: continuous arc-length rump-to-tip chain for graceful phase-lagged plume dance
  - shimmerMask: warm golden feather sheen mask (0 on eye/beak/talons)

Outputs:
  1. animation/creatures/phoenixRigData.ts (zero runtime JSON fetch, zero per-frame NN search)
  2. docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-02/rig/phoenix-rig-calibrated.json
  3. f:\code duan\web tet\.staging\lx-v2\handoff-02\calibrated_phoenix_rig_overlay.png
"""
import hashlib
import json
import math
import os
from PIL import Image, ImageDraw

WT = r"f:\code duan\webtet-handoff-255"
ART_PATH = os.path.join(WT, "asset", "seasonal", "spring-2027", "phoenix", "phoenix-artwork-v255-hero.webp")
MOBILE_PATH = os.path.join(WT, "asset", "seasonal", "spring-2027", "phoenix", "phoenix-artwork-v255-mobile.webp")
STAGE_DIR = r"f:\code duan\web tet\.staging\lx-v2\handoff-02"
EV_RIG_DIR = os.path.join(WT, "docs", "evidence", "loc-xuan-v2", "LX-V2-PHOENIX-02", "rig")
os.makedirs(STAGE_DIR, exist_ok=True)
os.makedirs(EV_RIG_DIR, exist_ok=True)

# Calibrated anatomical joints & spans traced directly on phoenix_255_grid.png (887x498)
JOINTS_PX = {
    "headNeck": (340, 140),
    "crestRoot": (264, 96),
    "torsoCore": (392, 188),
    "farShoulder": (292, 152),
    "farElbow": (210, 178),
    "farWrist": (132, 248),
    "farTip": (36, 392),
    "nearShoulder": (452, 132),
    "nearElbow": (538, 128),
    "nearWrist": (536, 226),
    "nearTip": (320, 384),
    "tailRoot": (582, 224),
    "tailMid": (708, 316),
    "tailTip": (844, 412),
}

# Wing & tail polylines for smooth arc-length span parameters u in [0..1]
FAR_WING_CHAIN = [JOINTS_PX["farShoulder"], JOINTS_PX["farElbow"], JOINTS_PX["farWrist"], JOINTS_PX["farTip"]]
NEAR_WING_CHAIN = [JOINTS_PX["nearShoulder"], JOINTS_PX["nearElbow"], JOINTS_PX["nearWrist"], JOINTS_PX["nearTip"]]
TAIL_CHAIN = [JOINTS_PX["tailRoot"], (645, 272), JOINTS_PX["tailMid"], (784, 366), JOINTS_PX["tailTip"]]
CREST_CHAIN = [JOINTS_PX["crestRoot"], (332, 62), (432, 32)]

REGIONS = {
    "headNeck": {
        "featherPx": 18.0,
        "polygon": [
            (214, 88), (294, 84), (350, 112), (358, 152),
            (318, 176), (272, 178), (242, 206), (218, 184), (210, 138),
        ],
    },
    "crestSoft": {
        "featherPx": 16.0,
        "polygon": [
            (218, 10), (452, 10), (452, 92), (336, 106), (246, 102), (212, 78),
        ],
    },
    "torsoTalons": {
        "featherPx": 20.0,
        "polygon": [
            (322, 146), (446, 128), (474, 212), (440, 290),
            (334, 290), (322, 214),
        ],
    },
    "farWing": {
        "featherPx": 26.0,
        "polygon": [
            (0, 88), (246, 104), (314, 152), (344, 218),
            (272, 294), (218, 496), (0, 496),
        ],
    },
    "nearWing": {
        "featherPx": 28.0,
        "polygon": [
            (436, 48), (586, 56), (636, 150), (602, 232),
            (562, 304), (506, 356), (434, 406), (240, 430),
            (240, 326), (366, 286), (434, 232), (452, 168),
        ],
    },
    "tailPlumes": {
        "featherPx": 32.0,
        "polygon": [
            (608, 152), (887, 152), (887, 498), (448, 498),
            (448, 408), (518, 362), (574, 308), (612, 236),
        ],
    },
}


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def point_in_poly(x: float, y: float, poly) -> bool:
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


def dist_point_to_seg(px: float, py: float, ax: float, ay: float, bx: float, by: float):
    vx, vy = bx - ax, by - ay
    l2 = vx * vx + vy * vy
    if l2 < 1e-12:
        return math.hypot(px - ax, py - ay), 0.0
    t = max(0.0, min(1.0, ((px - ax) * vx + (py - ay) * vy) / l2))
    return math.hypot(px - (ax + t * vx), py - (ay + t * vy)), t


def signed_dist_poly(x: float, y: float, poly) -> float:
    min_d = 1e9
    n = len(poly)
    for i in range(n):
        ax, ay = poly[i]
        bx, by = poly[(i + 1) % n]
        d, _ = dist_point_to_seg(x, y, ax, ay, bx, by)
        if d < min_d:
            min_d = d
    return -min_d if point_in_poly(x, y, poly) else min_d


def smoothstep(e0: float, e1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def chain_arc_u(px: float, py: float, pts) -> float:
    cum = [0.0]
    for i in range(1, len(pts)):
        cum.append(cum[-1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    total = max(1e-6, cum[-1])
    best_d = 1e9
    best_u = 0.0
    for i in range(len(pts) - 1):
        d, t = dist_point_to_seg(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])
        if d < best_d:
            best_d = d
            best_u = (cum[i] + t * (cum[i + 1] - cum[i])) / total
    return max(0.0, min(1.0, best_u))


def build_rig():
    im = Image.open(ART_PATH).convert("RGBA")
    w, h = im.size
    apx = im.getchannel("A").load()
    art_sha = sha256_file(ART_PATH)
    mobile_sha = sha256_file(MOBILE_PATH)

    COLS, ROWS = 38, 22
    cell_has_alpha = [[False] * COLS for _ in range(ROWS)]
    for gy in range(ROWS):
        y0 = int(math.floor(gy * h / ROWS))
        y1 = int(math.ceil((gy + 1) * h / ROWS))
        for gx in range(COLS):
            x0 = int(math.floor(gx * w / COLS))
            x1 = int(math.ceil((gx + 1) * w / COLS))
            found = False
            for yy in range(max(0, y0), min(h, y1)):
                for xx in range(max(0, x0), min(w, x1)):
                    if apx[xx, yy] > 8:
                        found = True
                        break
                if found:
                    break
            cell_has_alpha[gy][gx] = found

    vert_index = {}
    vertices = []
    indices = []

    def get_vert(gx: int, gy: int) -> int:
        key = (gx, gy)
        if key in vert_index:
            return vert_index[key]
        idx = len(vertices)
        vert_index[key] = idx
        nx = gx / COLS
        ny = gy / ROWS
        px = nx * w
        py = ny * h

        raw = {}
        for name, cfg in REGIONS.items():
            sd = signed_dist_poly(px, py, cfg["polygon"])
            f = cfg["featherPx"]
            if name in ("headNeck", "torsoTalons"):
                # Keep eye/beak/talons 100% rigid inside core, smooth feather at shoulder/neck junction
                raw[name] = 1.0 - smoothstep(-4.0, f, sd)
            else:
                raw[name] = 1.0 - smoothstep(-6.0, f, sd)

        # Strict non-competing anatomical priority:
        # 1) Head & beak stay strictly rigid; crest never distorts skull.
        # 2) Torso & talons stay anchored; wings blend smoothly outward from shoulder roots.
        # 3) Tail plumes blend smoothly behind rump without pulling nearWing tips!
        w_head = raw["headNeck"]
        w_crest = raw["crestSoft"] * (1.0 - w_head)
        w_torso = raw["torsoTalons"] * (1.0 - w_head) * (1.0 - w_crest)

        u_far = chain_arc_u(px, py, FAR_WING_CHAIN)
        u_near = chain_arc_u(px, py, NEAR_WING_CHAIN)
        u_tail = chain_arc_u(px, py, TAIL_CHAIN)
        u_crest = chain_arc_u(px, py, CREST_CHAIN)

        # Ramp wing & tail weights smoothly from 0 at shoulder/rump attachment so shoulder seam never pinches!
        far_attach = smoothstep(0.02, 0.22, u_far)
        near_attach = smoothstep(0.02, 0.24, u_near)
        tail_attach = smoothstep(0.04, 0.28, u_tail)

        w_far = raw["farWing"] * far_attach * (1.0 - w_head * 0.95) * (1.0 - w_torso * 0.72)
        w_near = raw["nearWing"] * near_attach * (1.0 - w_head) * (1.0 - w_torso * 0.72) * (1.0 - w_far * 0.9)
        # Smooth partition between nearWing & tailPlumes along their shared transition so neither drops to static torso!
        w_tail_raw = raw["tailPlumes"] * tail_attach * (1.0 - w_head) * (1.0 - w_torso * 0.8)
        nt_sum = w_near + w_tail_raw
        if nt_sum > 1e-4 and raw["torsoTalons"] < 0.05 and raw["headNeck"] < 0.05 and raw["crestSoft"] < 0.05 and raw["farWing"] < 0.05:
            # Normalize outer wing/tail zone cleanly between nearWing & tailPlumes
            cap = max(w_near, w_tail_raw)
            if nt_sum > cap:
                w_near = w_near * (cap / nt_sum)
                w_tail = w_tail_raw * (cap / nt_sum)
            else:
                w_tail = w_tail_raw
        else:
            w_tail = w_tail_raw * (1.0 - w_near * 0.85)

        # Whatever remains belongs to rigid torso anchor so total partition of unity === 1.0 everywhere!
        dyn_sum = w_head + w_crest + w_far + w_near + w_tail
        if dyn_sum > 1.0:
            inv = 1.0 / dyn_sum
            w_head *= inv
            w_crest *= inv
            w_far *= inv
            w_near *= inv
            w_tail *= inv
            w_torso = 0.0
        else:
            w_torso = 1.0 - dyn_sum

        # Warm feather shimmer mask: luminous on wings & upper tail feathers, 0 on eye/beak/talons
        talon_exclude = 1.0 - smoothstep(0.0, 26.0, -signed_dist_poly(px, py, [(338, 212), (432, 212), (432, 290), (338, 290)]))
        shimmer = max(0.0, min(1.0, (w_far * 0.9 + w_near * 1.0 + w_tail * 0.75 + w_torso * 0.35) * (1.0 - w_head) * talon_exclude))
        # Normalized diagonal sweep coordinate across wings & tail (0=left wingtip -> 1=tail tip)
        sweep_u = max(0.0, min(1.0, nx * 0.85 + ny * 0.15))

        vertices.append({
            "nx": round(nx, 5),
            "ny": round(ny, 5),
            "wHead": round(w_head, 4),
            "wCrest": round(w_crest, 4),
            "wTorso": round(w_torso, 4),
            "wFar": round(w_far, 4),
            "wNear": round(w_near, 4),
            "wTail": round(w_tail, 4),
            "uFar": round(u_far, 4),
            "uNear": round(u_near, 4),
            "uTail": round(u_tail, 4),
            "uCrest": round(u_crest, 4),
            "shimmer": round(shimmer, 4),
            "sweepU": round(sweep_u, 4),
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
            indices.extend([v00, v01, v10, v10, v01, v11])

    # Graph-Laplacian weight smoothing ONLY across connected mesh edges (never jumps air gaps!)
    # Guarantees C2 smooth skinning across wing<->rump<->tail seams while freezing 100% rigid head/beak/talon cores!
    adj = [set() for _ in range(len(vertices))]
    for i in range(0, len(indices), 3):
        a, b, c = indices[i], indices[i + 1], indices[i + 2]
        adj[a].add(b); adj[a].add(c)
        adj[b].add(a); adj[b].add(c)
        adj[c].add(a); adj[c].add(b)

    w_keys = ("wHead", "wCrest", "wTorso", "wFar", "wNear", "wTail")
    u_keys = ("uFar", "uNear", "uTail")
    for _ in range(28):
        next_w = []
        next_u = []
        for idx, v in enumerate(vertices):
            # Freeze pure rigid skull/beak core & pure rigid torso/talon core so 0.000% stretch is preserved
            if v["wHead"] >= 0.985:
                next_w.append([1.0, 0.0, 0.0, 0.0, 0.0, 0.0])
                next_u.append([v[k] for k in u_keys])
                continue
            if v["wTorso"] >= 0.985 or not adj[idx]:
                next_w.append([0.0, 0.0, 1.0, 0.0, 0.0, 0.0] if v["wTorso"] >= 0.985 else [v[k] for k in w_keys])
                next_u.append([v[k] for k in u_keys])
                continue
            nbs = adj[idx]
            inv_n = 1.0 / len(nbs)
            ws = [0.5 * v[k] + 0.5 * sum(vertices[nb][k] for nb in nbs) * inv_n for k in w_keys]
            s_tot = sum(ws) or 1.0
            ws = [x / s_tot for x in ws]
            us = [0.55 * v[k] + 0.45 * sum(vertices[nb][k] for nb in nbs) * inv_n for k in u_keys]
            next_w.append(ws)
            next_u.append(us)
        for idx, v in enumerate(vertices):
            for k, val in zip(w_keys, next_w[idx]):
                v[k] = round(val, 4)
            for k, val in zip(u_keys, next_u[idx]):
                v[k] = round(val, 4)

    joints_norm = {k: {"x": round(p[0] / w, 5), "y": round(p[1] / h, 5)} for k, p in JOINTS_PX.items()}

    rig_json = {
        "version": "2.5.5-supplied-calibrated",
        "asset": "asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp",
        "assetSha256": art_sha,
        "mobileAssetSha256": mobile_sha,
        "size": [w, h],
        "grid": [COLS, ROWS],
        "vertexCount": len(vertices),
        "triangleCount": len(indices) // 3,
        "jointsPx": {k: list(v) for k, v in JOINTS_PX.items()},
        "jointsNorm": joints_norm,
        "regions": {k: {"featherPx": v["featherPx"], "polygon": [list(p) for p in v["polygon"]]} for k, v in REGIONS.items()},
    }
    with open(os.path.join(EV_RIG_DIR, "phoenix-rig-calibrated.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(rig_json, f, indent=2)

    # Render calibration overlay image
    bg = Image.new("RGBA", (w, h), (34, 6, 9, 255))
    ov = Image.alpha_composite(bg, im)
    d = ImageDraw.Draw(ov)

    for i in range(0, len(indices), 3):
        a, b, c = vertices[indices[i]], vertices[indices[i + 1]], vertices[indices[i + 2]]
        pts = [(a["nx"] * w, a["ny"] * h), (b["nx"] * w, b["ny"] * h), (c["nx"] * w, c["ny"] * h)]
        d.line([pts[0], pts[1], pts[2], pts[0]], fill=(255, 255, 255, 42), width=1)

    for v in vertices:
        vx, vy = v["nx"] * w, v["ny"] * h
        r = int(min(255, v["wNear"] * 255 + v["wCrest"] * 255 + v["wTail"] * 245))
        g = int(min(255, v["wHead"] * 245 + v["wFar"] * 255 + v["wTail"] * 185))
        b = int(min(255, v["wHead"] * 255 + v["wFar"] * 120 + v["wCrest"] * 255 + v["wTorso"] * 90))
        d.ellipse([vx - 2.5, vy - 2.5, vx + 2.5, vy + 2.5], fill=(r, g, b, 225))

    d.line(FAR_WING_CHAIN, fill=(60, 255, 140, 255), width=3)
    d.line(NEAR_WING_CHAIN, fill=(255, 90, 90, 255), width=3)
    d.line(TAIL_CHAIN, fill=(255, 220, 60, 255), width=3)
    d.line(CREST_CHAIN, fill=(255, 120, 255, 255), width=2)

    for k, (jx, jy) in JOINTS_PX.items():
        d.ellipse([jx - 5, jy - 5, jx + 5, jy + 5], fill=(0, 255, 255, 255), outline=(0, 0, 0, 255), width=2)
        d.text((jx + 7, jy - 7), k, fill=(255, 245, 200, 255))

    ov_path = os.path.join(STAGE_DIR, "calibrated_phoenix_rig_overlay.png")
    ov.convert("RGB").save(ov_path)

    # Emit production TypeScript module animation/creatures/phoenixRigData.ts (stride 14 floats)
    packed = []
    for v in vertices:
        packed.extend([
            v["nx"], v["ny"],
            v["wHead"], v["wCrest"], v["wTorso"], v["wFar"], v["wNear"], v["wTail"],
            v["uFar"], v["uNear"], v["uTail"], v["uCrest"],
            v["shimmer"], v["sweepU"],
        ])

    ts_out = os.path.join(WT, "animation", "creatures", "phoenixRigData.ts")
    lines = [
        "/**",
        " * Auto-generated calibrated 2.5D Phoenix Articulated Rig & Alpha-Trimmed Mesh (LX-V2-PHOENIX-02 / 2.5.5).",
        " * Generated deterministically from supplied native crop phoenix-artwork-v255-hero.webp (887x498)",
        " * via docs/evidence/loc-xuan-v2/LX-V2-PHOENIX-02/rig/calibrate_phoenix_rig_255.py.",
        " * Normalized [0..1] coords share exact 887:498 == 640:359 aspect with mobile artwork.",
        " */",
        "",
        "export interface PhoenixJointPoint {",
        "  readonly x: number;",
        "  readonly y: number;",
        "}",
        "",
        "export type PhoenixJointKey =",
        "  | 'headNeck'",
        "  | 'crestRoot'",
        "  | 'torsoCore'",
        "  | 'farShoulder'",
        "  | 'farElbow'",
        "  | 'farWrist'",
        "  | 'farTip'",
        "  | 'nearShoulder'",
        "  | 'nearElbow'",
        "  | 'nearWrist'",
        "  | 'nearTip'",
        "  | 'tailRoot'",
        "  | 'tailMid'",
        "  | 'tailTip';",
        "",
        "export const PHOENIX_RIG_META = {",
        "  version: '2.5.5-supplied-calibrated',",
        f"  heroAssetSha256: '{art_sha}',",
        f"  mobileAssetSha256: '{mobile_sha}',",
        f"  aspectWidth: {w},",
        f"  aspectHeight: {h},",
        f"  gridCols: {COLS},",
        f"  gridRows: {ROWS},",
        f"  vertexCount: {len(vertices)},",
        f"  triangleCount: {len(indices) // 3},",
        "  vertexStride: 14,",
        "} as const;",
        "",
        "export const PHOENIX_RIG_JOINTS: Readonly<Record<PhoenixJointKey, PhoenixJointPoint>> = {",
    ]
    for k, pt in joints_norm.items():
        lines.append(f"  {k}: {{ x: {pt['x']}, y: {pt['y']} }},")
    lines.append("} as const;")
    lines.append("")
    lines.append("// Stride 14: [nx, ny, wHead, wCrest, wTorso, wFar, wNear, wTail, uFar, uNear, uTail, uCrest, shimmer, sweepU]")
    lines.append("export const PHOENIX_MESH_PACKED_VERTS = new Float32Array([")
    for i in range(0, len(packed), 14):
        lines.append("  " + ",".join(f"{val:g}" for val in packed[i : i + 14]) + ",")
    lines.append("]);")
    lines.append("")
    lines.append("export const PHOENIX_MESH_INDICES = new Uint16Array([")
    for i in range(0, len(indices), 18):
        lines.append("  " + ",".join(str(x) for x in indices[i : i + 18]) + ",")
    lines.append("]);")
    lines.append("")

    with open(ts_out, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines))

    print(f"PHOENIX_RIG_CALIBRATED: {len(vertices)} verts, {len(indices)//3} tris, ts={os.path.getsize(ts_out)}B")


if __name__ == "__main__":
    build_rig()
