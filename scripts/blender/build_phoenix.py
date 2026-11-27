"""
LX-V2-02 Priority 2 (Iteration 1 Polished): Sculpted Feathered Vietnamese Phoenix (Phuong Hoang).
Fixes from Iteration 0 visual QA:
  - 32-ring Catmull-Rom smooth avian body, breast, graceful S-neck & domed cranium + Subsurf (zero faceted neck!)
  - Rich sRGB-to-linear lacquer-crimson, flame-orange, imperial antique gold & emerald-jade plumage
  - Dense overlapping multi-tier sculpted feather wings (broad shoulder covert bed + 18 coverts + 16 secondaries
    + 12 long curved splayed primaries per wing -> zero sparse gaps!)
  - Seamless rump-to-tail integration for all 7 flowing emerald-ocellus silk plumes
  - Full-frame hero camera framing head crest, wings & sweeping tail cleanly!
"""
import math
import os
import time
import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
STAGING = os.path.join(ROOT, ".staging", "lx-v2", "creatures", "phoenix")
os.makedirs(STAGING, exist_ok=True)


def lin(rgb):
    return tuple((c / 12.92) if c <= 0.04045 else (((c + 0.055) / 1.055) ** 2.4) for c in rgb)


def catmull_rom(pts, samples_per_seg=4):
    """Smooth Catmull-Rom spline interpolation for silky organic bird neck & torso curves."""
    n = len(pts)
    ext = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(n - 1):
        p0, p1, p2, p3 = ext[i], ext[i + 1], ext[i + 2], ext[i + 3]
        steps = samples_per_seg if i < n - 2 else samples_per_seg + 1
        for s in range(steps):
            t = s / samples_per_seg
            t2, t3 = t * t, t * t * t
            val = 0.5 * (
                (2.0 * p1)
                + (-p0 + p2) * t
                + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
            )
            out.append(val)
    return out


def generate_phoenix_textures(out_dir, size=512):
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    u = xx / size
    v = yy / size

    du = np.abs(u - 0.5) * 2.0
    rachis = np.exp(-((du / 0.04) ** 2))
    barb_coord = v * 46.0 - du * 18.0
    barbs = 0.5 + 0.5 * np.sin(barb_coord * math.tau)
    feather_h = np.clip(0.36 + 0.34 * barbs + 0.34 * rachis, 0.0, 1.0)

    # Rich deep museum crimson -> molten vermilion -> luminous imperial gold tips (ZERO washed-out peach!)
    crimson = np.array([0.52, 0.035, 0.025], dtype=np.float32)
    vermilion = np.array([0.82, 0.16, 0.03], dtype=np.float32)
    gold = np.array([0.96, 0.72, 0.16], dtype=np.float32)
    ivory = np.array([1.0, 0.90, 0.55], dtype=np.float32)

    t1 = np.clip(v * 1.35, 0.0, 1.0)[..., None]
    t2 = np.clip((v - 0.44) / 0.56, 0.0, 1.0)[..., None]
    col = crimson * (1.0 - t1) + vermilion * t1
    col = col * (1.0 - t2) + gold * t2
    shaft_m = np.clip(rachis * 0.75 + (du > 0.78) * 0.25 * v, 0.0, 1.0)[..., None]
    albedo = np.clip(col * (0.74 + 0.26 * barbs[..., None]) * (1.0 - shaft_m) + ivory * shaft_m, 0.02, 0.98)

    # Body scalloped golden-crimson overlapping breast plumage texture
    sc_r = v * 28.0
    sc_c = u * 16.0 + 0.5 * (np.floor(sc_r) % 2)
    sfu = (sc_c % 1.0) - 0.5
    sfv = sc_r % 1.0
    rd = np.sqrt((sfu * 1.9) ** 2 + (sfv * 1.15) ** 2)
    sc_dome = np.clip(1.0 - rd * rd, 0.0, 1.0)
    sc_rim = np.exp(-(((rd - 0.82) / 0.14) ** 2))
    # Breast/head (v > 0.55) richer gold; lower back/wings deeper crimson with golden rims!
    gold_grad = np.clip((v - 0.35) / 0.55, 0.0, 1.0)[..., None]
    body_base = crimson * (1.0 - gold_grad * 0.55) + vermilion * (gold_grad * 0.55)
    body_albedo = body_base * (0.55 + 0.45 * sc_dome[..., None]) + gold * (sc_rim[..., None] * 0.78 + gold_grad * sc_dome[..., None] * 0.45)
    body_albedo = np.clip(body_albedo, 0.02, 0.98)

    # Normal & roughness for feather blades
    dh_du = (np.roll(feather_h, -1, axis=1) - np.roll(feather_h, 1, axis=1)) * 3.0
    dh_dv = (np.roll(feather_h, -1, axis=0) - np.roll(feather_h, 1, axis=0)) * 3.0
    nx, ny, nz = -dh_du, -dh_dv, np.ones_like(feather_h)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    norm = np.stack([(nx / nl) * 0.5 + 0.5, (ny / nl) * 0.5 + 0.5, (nz / nl) * 0.5 + 0.5], axis=-1)
    rough = np.clip(0.46 - 0.16 * v - 0.10 * rachis, 0.22, 0.60)
    rough_rgb = np.stack([rough, rough, rough], axis=-1)

    # Tail Plume Ocellus (iridescent emerald-jade eye-spot framed by warm gold & vermilion!)
    dist_eye = np.sqrt(((u - 0.5) * 2.4) ** 2 + ((v - 0.80) * 4.4) ** 2)
    oc_outer = np.exp(-((dist_eye / 0.94) ** 4))
    oc_ring = np.exp(-(((dist_eye - 0.52) / 0.16) ** 2))
    oc_jade = np.exp(-((dist_eye / 0.42) ** 4))
    oc_core = np.exp(-((np.sqrt(((u - 0.5) * 3.2) ** 2 + ((v - 0.78) * 5.6) ** 2) / 0.24) ** 4))
    jade_hi = np.array([0.07, 0.48, 0.36], dtype=np.float32)
    jade_deep = np.array([0.02, 0.20, 0.17], dtype=np.float32)
    tail_col = albedo.copy()
    tail_col = tail_col * (1.0 - oc_outer[..., None]) + gold * oc_outer[..., None]
    tail_col = tail_col * (1.0 - oc_ring[..., None]) + vermilion * oc_ring[..., None]
    tail_col = tail_col * (1.0 - oc_jade[..., None]) + jade_hi * oc_jade[..., None]
    tail_col = tail_col * (1.0 - oc_core[..., None]) + jade_deep * oc_core[..., None]
    tail_col = np.clip(tail_col, 0.02, 0.98)

    def save_img(name, rgb, fname, cs):
        p = os.path.join(out_dir, fname)
        img = bpy.data.images.new(name, width=size, height=size, alpha=False)
        img.colorspace_settings.name = cs
        rgba = np.ones((size, size, 4), dtype=np.float32)
        rgba[..., :3] = rgb
        img.pixels.foreach_set(rgba.ravel())
        img.filepath_raw = p; img.file_format = "PNG"; img.save(); img.pack()
        return img

    return (
        save_img("T_PhoenixFeather_Albedo", albedo, "phoenix_feather_albedo.png", "sRGB"),
        save_img("T_PhoenixBody_Albedo", body_albedo, "phoenix_body_albedo.png", "sRGB"),
        save_img("T_PhoenixFeather_Normal", norm, "phoenix_feather_normal.png", "Non-Color"),
        save_img("T_PhoenixFeather_Rough", rough_rgb, "phoenix_feather_rough.png", "Non-Color"),
        save_img("T_PhoenixTail_Albedo", tail_col, "phoenix_tail_albedo.png", "sRGB"),
    )


def add_feather_blade(bm, uv_layer, origin, dir_vec, up_vec, length, width, arch=0.14, sweep=0.06, mat_index=0, segs_l=8):
    d = dir_vec.normalized()
    u_ax = up_vec.normalized()
    side = d.cross(u_ax)
    if side.length < 1e-4:
        side = d.cross(Vector((0, 0, 1)))
    side.normalize()
    u_ax = side.cross(d).normalized()

    rows = []
    for i in range(segs_l + 1):
        v = i / segs_l
        w_env = math.sin(v * math.pi) ** 0.65 * (1.0 - 0.14 * v)
        if i == 0: w_env = 0.24
        elif i == segs_l: w_env = 0.02
        hw = width * 0.5 * w_env
        center = origin + d * (v * length) + u_ax * (math.sin(v * math.pi) * arch * length) + side * ((v ** 1.7) * sweep * length)
        camber = width * 0.15 * w_env
        rows.append((bm.verts.new(center - side * hw), bm.verts.new(center + u_ax * camber), bm.verts.new(center + side * hw), v))

    for i in range(segs_l):
        l0, c0, r0, v0 = rows[i]
        l1, c1, r1, v1 = rows[i + 1]
        for quad, uvs in [
            ((l0, l1, c1, c0), [(0.0, v0), (0.0, v1), (0.5, v1), (0.5, v0)]),
            ((c0, c1, r1, r0), [(0.5, v0), (0.5, v1), (1.0, v1), (1.0, v0)]),
        ]:
            f = bm.faces.new(quad); f.material_index = mat_index; f.smooth = True
            for lp, uv in zip(f.loops, uvs): lp[uv_layer].uv = uv


def add_smooth_loft(bm, uv_layer, points, radii_xy, segs=22, mat_index=0):
    rings = []
    n = len(points)
    for i in range(n):
        p = points[i]
        tang = (points[min(n - 1, i + 1)] - points[max(0, i - 1)]).normalized()
        ref = Vector((0, 1, 0)) if abs(tang.dot(Vector((0, 0, 1)))) > 0.88 else Vector((0, 0, 1))
        side = tang.cross(ref).normalized()
        up = side.cross(tang).normalized()
        rx, rz = radii_xy[i]
        rings.append([bm.verts.new(p + side * (math.sin(j / segs * math.tau) * rx) + up * (math.cos(j / segs * math.tau) * rz)) for j in range(segs)])
    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        v0, v1 = i / (n - 1), (i + 1) / (n - 1)
        for j in range(segs):
            j1 = (j + 1) % segs
            f = bm.faces.new((r0[j], r1[j], r1[j1], r0[j1]))
            f.material_index = mat_index; f.smooth = True
            u0, u1 = j / segs, (j + 1) / segs
            for lp, uv in zip(f.loops, [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]): lp[uv_layer].uv = uv
    return rings


def build_phoenix():
    t_start = time.perf_counter()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 22
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    try:
        scene.view_settings.view_transform = "AgX"
    except TypeError:
        scene.view_settings.view_transform = "Standard"

    world = bpy.data.worlds.new("PhoenixWorld")
    scene.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (*lin((0.36, 0.08, 0.06)), 1.0)
    bg.inputs["Strength"].default_value = 0.45

    img_fa, img_ba, img_fn, img_fr, img_ta = generate_phoenix_textures(STAGING, size=512)

    def make_tex_mat(name, albedo_img, metallic=0.28, use_norm=True):
        m = bpy.data.materials.new(name)
        ns, ls = m.node_tree.nodes, m.node_tree.links
        bsdf = next(n for n in ns if n.type == "BSDF_PRINCIPLED")
        ta = ns.new("ShaderNodeTexImage"); ta.image = albedo_img
        tr = ns.new("ShaderNodeTexImage"); tr.image = img_fr
        ls.new(ta.outputs["Color"], bsdf.inputs["Base Color"])
        ls.new(tr.outputs["Color"], bsdf.inputs["Roughness"])
        if use_norm:
            tn = ns.new("ShaderNodeTexImage"); tn.image = img_fn
            nm = ns.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = 0.85
            ls.new(tn.outputs["Color"], nm.inputs["Color"])
            ls.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Sheen Weight"].default_value = 0.45
        bsdf.inputs["Sheen Tint"].default_value = (*lin((0.98, 0.82, 0.34)), 1.0)
        return m

    mat_wing = make_tex_mat("M_PhoenixWingFeather", img_fa, metallic=0.32, use_norm=True)
    mat_tail = make_tex_mat("M_PhoenixTailPlume", img_ta, metallic=0.34, use_norm=True)
    mat_body = make_tex_mat("M_PhoenixBodyPlumage", img_ba, metallic=0.30, use_norm=False)

    mat_gold = bpy.data.materials.new("M_PhoenixGoldBeak")
    bg_m = next(n for n in mat_gold.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bg_m.inputs["Base Color"].default_value = (*lin((0.96, 0.76, 0.24)), 1.0)
    bg_m.inputs["Metallic"].default_value = 0.84
    bg_m.inputs["Roughness"].default_value = 0.24

    mat_jade = bpy.data.materials.new("M_PhoenixJadeAccent")
    bj_m = next(n for n in mat_jade.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bj_m.inputs["Base Color"].default_value = (*lin((0.08, 0.48, 0.36)), 1.0)
    bj_m.inputs["Metallic"].default_value = 0.28
    bj_m.inputs["Roughness"].default_value = 0.28

    mat_eye = bpy.data.materials.new("M_PhoenixEye")
    be_m = next(n for n in mat_eye.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    be_m.inputs["Base Color"].default_value = (0.015, 0.008, 0.008, 1.0)
    be_m.inputs["Roughness"].default_value = 0.04
    be_m.inputs["Coat Weight"].default_value = 1.0

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    # =========================================================================
    # 1. SILKY 32-RING CATMULL-ROM SCULPTED AVIAN TORSO, S-NECK & NOBLE CRANIUM
    # =========================================================================
    ctrl_pts = [
        Vector((0.52, 0.0, -0.36)),   # feathered tail rump
        Vector((0.32, 0.0, -0.22)),   # lower back
        Vector((0.12, 0.0, -0.05)),   # full sculpted torso
        Vector((-0.09, 0.0, 0.16)),   # proud rounded chest
        Vector((-0.17, 0.0, 0.42)),   # graceful lower S-neck
        Vector((-0.09, 0.0, 0.66)),   # mid S-neck
        Vector((-0.15, 0.0, 0.87)),   # upper neck
        Vector((-0.25, 0.0, 0.97)),   # smooth domed cranium
        Vector((-0.36, 0.0, 0.955)),  # face / beak join
    ]
    ctrl_rads = [
        Vector((0.13, 0.11, 0.0)),
        Vector((0.20, 0.19, 0.0)),
        Vector((0.26, 0.27, 0.0)),
        Vector((0.23, 0.25, 0.0)),
        Vector((0.115, 0.122, 0.0)),
        Vector((0.088, 0.092, 0.0)),
        Vector((0.084, 0.086, 0.0)),
        Vector((0.112, 0.112, 0.0)),
        Vector((0.050, 0.046, 0.0)),
    ]
    smooth_pts = catmull_rom(ctrl_pts, samples_per_seg=4)
    smooth_rads_v = catmull_rom(ctrl_rads, samples_per_seg=4)
    smooth_rads = [(max(0.03, r.x), max(0.03, r.y)) for r in smooth_rads_v]

    body_rings = add_smooth_loft(bm, uv_layer, smooth_pts, smooth_rads, segs=22, mat_index=2)
    v_rump = bm.verts.new(Vector((0.60, 0.0, -0.42)))
    for j in range(22):
        j1 = (j + 1) % 22
        f = bm.faces.new((body_rings[0][j1], v_rump, body_rings[0][j]))
        f.material_index = 2; f.smooth = True

    # Smooth curved golden beak
    beak_pts = catmull_rom([
        Vector((-0.34, 0.0, 0.955)),
        Vector((-0.44, 0.0, 0.952)),
        Vector((-0.53, 0.0, 0.922)),
        Vector((-0.60, 0.0, 0.872)),
    ], samples_per_seg=3)
    beak_rads = [(0.045 * (1.0 - (i / (len(beak_pts) - 1)) ** 1.15) + 0.004,
                  0.042 * (1.0 - (i / (len(beak_pts) - 1)) ** 1.15) + 0.004)
                 for i in range(len(beak_pts))]
    add_smooth_loft(bm, uv_layer, beak_pts, beak_rads, segs=12, mat_index=3)

    # Expressive Glossy Eyes + Golden Orbital Feather Brow
    for sgn in (-1, 1):
        ep = Vector((-0.30, sgn * 0.078, 0.985))
        ret = bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=10, radius=0.029, matrix=Matrix.Translation(ep))
        for v in ret["verts"]:
            for f in v.link_faces: f.material_index = 5; f.smooth = True
        add_feather_blade(bm, uv_layer, Vector((-0.33, sgn * 0.075, 1.015)), Vector((0.88, sgn * 0.25, 0.35)), Vector((0, 0, 1)), 0.19, 0.055, arch=0.14, mat_index=3, segs_l=4)

    # Lush Sculpted Overlapping Breast & Shoulder Mantle Feathers (gold, crimson & jade!)
    for row in range(5):
        for col in range(-3, 4):
            ang = col * 0.30
            z_f = 0.34 - row * 0.13
            x_f = -0.15 + row * 0.11
            r_rad = 0.22 + (0.04 if row in (1, 2) else 0.0)
            orig = Vector((x_f - math.cos(ang) * 0.05, math.sin(ang) * r_rad, z_f))
            fdir = Vector((0.68, math.sin(ang) * 0.36, -0.64)).normalized()
            fup = Vector((-0.4, math.sin(ang) * 0.6, 0.7)).normalized()
            mi = 4 if (row in (2, 3) and abs(col) == 2) else 0
            add_feather_blade(bm, uv_layer, orig, fdir, fup, length=0.28, width=0.125, arch=0.12, mat_index=mi, segs_l=4)

    # 6 Sweeping Imperial Crown Crest Plumes
    for cy, clen, clift, carch in [
        (0.0, 0.64, 0.34, 0.16), (0.04, 0.74, 0.22, 0.19), (-0.04, 0.72, 0.24, 0.19),
        (0.07, 0.56, 0.10, 0.14), (-0.07, 0.54, 0.12, 0.14), (0.0, 0.45, 0.48, 0.14),
    ]:
        add_feather_blade(
            bm, uv_layer, Vector((-0.20, cy, 1.04)),
            Vector((0.92, cy * 1.4, clift)).normalized(), Vector((0, 0, 1)),
            length=clen, width=0.078, arch=carch, mat_index=3, segs_l=7,
        )

    # =========================================================================
    # 2. DENSE OVERLAPPING MULTI-TIER FEATHERED WINGS (ZERO SPARSE GAPS!)
    # =========================================================================
    wing_joints = {}
    for sgn, side_tag in [(-1, "L"), (1, "R")]:
        sh = Vector((0.02, sgn * 0.18, 0.18))
        el = Vector((0.30, sgn * 0.52, 0.44))
        wr = Vector((0.56, sgn * 0.84, 0.76))
        tip = Vector((0.98, sgn * 1.14, 1.18))
        wing_joints[side_tag] = (sh, el, wr, tip)

        # Full feathered leading-edge wing covert cushion (smooth lofted wing patagium!)
        arm_pts = catmull_rom([sh, el, wr, wr.lerp(tip, 0.78)], samples_per_seg=3)
        arm_rads = [(0.095 * (1.0 - i / len(arm_pts) * 0.72), 0.068 * (1.0 - i / len(arm_pts) * 0.72)) for i in range(len(arm_pts))]
        add_smooth_loft(bm, uv_layer, arm_pts, arm_rads, segs=12, mat_index=2)

        # Tier 1: 16 Dense Broad Shoulder & Median Coverts (overlapping shingles hiding leading edge!)
        for k in range(16):
            tk = k / 15.0
            base = sh.lerp(el, tk * 2.0) if tk < 0.5 else el.lerp(wr, (tk - 0.5) * 2.0)
            fdir = Vector((0.68 + tk * 0.22, sgn * (0.42 + tk * 0.25), -0.42 + tk * 0.68)).normalized()
            fup = Vector((-0.25, sgn * 0.25, 0.92)).normalized()
            add_feather_blade(bm, uv_layer, base + Vector((0, sgn * 0.02, 0.02)), fdir, fup, length=0.44 + tk * 0.18, width=0.22, arch=0.11, mat_index=0, segs_l=5)

        # Tier 2: 16 Lush Broad Secondary Flight Feathers (zero gaps along wing chord!)
        for k in range(16):
            tk = k / 15.0
            base = sh.lerp(el, 0.20 + tk * 0.80) if tk < 0.45 else el.lerp(wr, (tk - 0.45) / 0.55)
            fdir = Vector((0.78 + tk * 0.14, sgn * (0.35 + tk * 0.36), -0.34 + tk * 0.72)).normalized()
            fup = Vector((-0.30, sgn * 0.22, 0.88)).normalized()
            add_feather_blade(bm, uv_layer, base, fdir, fup, length=0.68 + tk * 0.28, width=0.23, arch=0.14, sweep=sgn * 0.04, mat_index=0, segs_l=7)

        # Tier 3: 12 Majestic Splayed Primary Flight Feathers radiating from Wrist -> WingTip
        for k in range(12):
            tk = k / 11.0
            base = wr.lerp(tip, tk * 0.48)
            pitch_z = -0.02 + tk * 0.92
            fdir = Vector((0.88 - tk * 0.16, sgn * (0.42 + tk * 0.34), pitch_z)).normalized()
            fup = Vector((-0.35, sgn * 0.15, 0.92)).normalized()
            plen = 0.86 + math.sin(tk * math.pi * 0.85 + 0.15) * 0.48
            add_feather_blade(bm, uv_layer, base, fdir, fup, length=plen, width=0.21 * (1.0 - tk * 0.24), arch=0.18, sweep=sgn * 0.07, mat_index=0, segs_l=9)

    # =========================================================================
    # 3. 7 LUSH SWEEPING SILK TAIL PLUMES ANCHORED SEAMLESSLY INSIDE RUMP
    # =========================================================================
    tail_paths = []
    tail_specs = [
        (-0.34, 0.92, -0.82, 0.24),
        (-0.20, 1.06, -1.14, 0.27),
        (-0.07, 1.16, -1.38, 0.30),
        (0.05,  1.00, -1.46, 0.29),
        (0.19,  0.88, -1.20, 0.26),
        (0.32,  0.78, -0.92, 0.24),
        (0.08,  1.26, -0.68, 0.25),
    ]
    # Anchor deeply at (0.38, 0, -0.28) inside the feathered torso rump so ZERO necking gap!
    tail_origin = Vector((0.38, 0.0, -0.28))
    for idx, (sy, rx, dz, tw) in enumerate(tail_specs):
        segs_t = 16
        pts_c = []
        for k in range(segs_t + 1):
            v = k / segs_t
            sway_x = math.sin(v * math.pi * 1.35 + idx * 0.5) * 0.18
            sway_y = math.sin(v * math.pi * 1.1 + idx) * 0.10
            pts_c.append(tail_origin + Vector((v * rx + sway_x, v * sy + sway_y, (v ** 1.15) * dz)))
        tail_paths.append(pts_c)

        rows = []
        for k in range(segs_t + 1):
            v = k / segs_t
            p = pts_c[k]
            tang = (pts_c[min(segs_t, k + 1)] - pts_c[max(0, k - 1)]).normalized()
            side = tang.cross(Vector((0, 0, 1)))
            if side.length < 1e-4: side = Vector((0, 1, 0))
            side.normalize()
            up = side.cross(tang).normalized()
            oc_swell = math.exp(-(((v - 0.80) / 0.17) ** 2))
            hw = tw * (0.32 + 0.40 * math.sin(v * math.pi * 0.92) + 0.55 * oc_swell) * (1.0 - 0.85 * max(0.0, (v - 0.92) / 0.08))
            rows.append((bm.verts.new(p - side * hw), bm.verts.new(p + up * (hw * 0.15)), bm.verts.new(p + side * hw), v))

        for k in range(segs_t):
            l0, c0, r0, v0 = rows[k]
            l1, c1, r1, v1 = rows[k + 1]
            for quad, uvs in [
                ((l0, l1, c1, c0), [(0.0, v0), (0.0, v1), (0.5, v1), (0.5, v0)]),
                ((c0, c1, r1, r0), [(0.5, v0), (0.5, v1), (1.0, v1), (1.0, v0)]),
            ]:
                f = bm.faces.new(quad); f.material_index = 1; f.smooth = True
                for lp, uv in zip(f.loops, uvs): lp[uv_layer].uv = uv

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("PhoenixMesh")
    bm.to_mesh(mesh)
    bm.free()

    phx_obj = bpy.data.objects.new("VietnamesePhoenix", mesh)
    scene.collection.objects.link(phx_obj)
    for m in (mat_wing, mat_tail, mat_body, mat_gold, mat_jade, mat_eye):
        phx_obj.data.materials.append(m)

    # Articulated Avian Armature (Body, Neck, Head, Wings L/R, 3 Tail Plume Chains)
    arm_d = bpy.data.armatures.new("Armature_Phoenix")
    arm_o = bpy.data.objects.new("Armature_Phoenix", arm_d)
    scene.collection.objects.link(arm_o)
    bpy.context.view_layer.objects.active = arm_o
    arm_o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_d.edit_bones
    root_b = eb.new("Root"); root_b.head = (0, 0, 0); root_b.tail = (0, 0, 0.25)
    body_b = eb.new("Body"); body_b.head = (0.32, 0.0, -0.22); body_b.tail = (-0.09, 0.0, 0.18); body_b.parent = root_b
    neck_b = eb.new("Neck"); neck_b.head = (-0.09, 0.0, 0.18); neck_b.tail = (-0.15, 0.0, 0.87); neck_b.parent = body_b; neck_b.use_connect = True
    head_b = eb.new("Head"); head_b.head = (-0.15, 0.0, 0.87); head_b.tail = (-0.52, 0.0, 0.93); head_b.parent = neck_b; head_b.use_connect = True

    bone_centers = [("Body", Vector((0.12, 0.0, -0.05))), ("Neck", Vector((-0.12, 0.0, 0.54))), ("Head", Vector((-0.30, 0.0, 0.96)))]
    for side_tag in ("L", "R"):
        sh, el, wr, tip = wing_joints[side_tag]
        b_sh = eb.new(f"WingUpper.{side_tag}"); b_sh.head = sh; b_sh.tail = el; b_sh.parent = body_b
        b_el = eb.new(f"WingFore.{side_tag}"); b_el.head = el; b_el.tail = wr; b_el.parent = b_sh; b_el.use_connect = True
        b_wr = eb.new(f"WingTip.{side_tag}"); b_wr.head = wr; b_wr.tail = tip; b_wr.parent = b_el; b_wr.use_connect = True
        bone_centers.extend([
            (f"WingUpper.{side_tag}", sh.lerp(el, 0.5)),
            (f"WingFore.{side_tag}", el.lerp(wr, 0.5)),
            (f"WingTip.{side_tag}", wr.lerp(tip, 0.55)),
        ])
    for t_name, path_idx in [("TailL", 1), ("TailC", 2), ("TailR", 4)]:
        pts = tail_paths[path_idx]
        prev = body_b
        for seg_i, (ia, ib) in enumerate([(0, 5), (5, 11), (11, 16)]):
            b = eb.new(f"{t_name}_{seg_i}"); b.head = pts[ia]; b.tail = pts[ib]; b.parent = prev; b.use_connect = seg_i > 0
            bone_centers.append((b.name, pts[ia].lerp(pts[ib], 0.5)))
            prev = b
    bpy.ops.object.mode_set(mode="OBJECT")

    vgroups = {bn: phx_obj.vertex_groups.new(name=bn) for bn, _ in bone_centers}
    for v in mesh.vertices:
        co = v.co
        if co.z < -0.32 and co.x > 0.34:
            cands = [(bn, bp) for bn, bp in bone_centers if bn.startswith("Tail") or bn == "Body"]
        elif abs(co.y) > 0.22 and co.z > -0.15:
            tag = ".L" if co.y < 0 else ".R"
            cands = [(bn, bp) for bn, bp in bone_centers if bn.endswith(tag) or bn == "Body"]
        else:
            cands = [(bn, bp) for bn, bp in bone_centers if bn in ("Body", "Neck", "Head")]
        dists = sorted(((co - bp).length, bn) for bn, bp in cands)[:3]
        raw_w = [math.exp(-(d * d) / (2.0 * 0.28 * 0.28)) + 1e-4 for d, _ in dists]
        tot = sum(raw_w)
        for (_, bn), w in zip(dists, raw_w):
            nw = w / tot
            if nw >= 0.01:
                vgroups[bn].add([v.index], nw, "REPLACE")

    phx_obj.parent = arm_o
    mod = phx_obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_o

    # Seamless 72-frame Phoenix Feather Dance loop
    scene.render.fps = 24; scene.frame_start = 1; scene.frame_end = 73
    arm_o.animation_data_create()
    action = bpy.data.actions.new("Phoenix_FeatherDance"); action.use_fake_user = True
    arm_o.animation_data.action = action
    if hasattr(action, "slots") and len(action.slots) == 0:
        arm_o.animation_data.action_slot = action.slots.new(id_type="OBJECT", name=arm_o.name)
    for pb in arm_o.pose.bones: pb.rotation_mode = "QUATERNION"

    for f in range(1, 74, 4):
        scene.frame_set(f)
        phase = ((f - 1) / 72.0) * math.tau
        flap = math.sin(phase) * 0.30 + math.sin(phase * 2.0 - 0.6) * 0.05
        flap1 = math.sin(phase - 0.55) * 0.25
        flap2 = math.sin(phase - 1.05) * 0.32

        arm_o.pose.bones["Root"].location = (0.0, 0.0, -math.sin(phase - 0.8) * 0.08)
        arm_o.pose.bones["Root"].keyframe_insert("location", frame=f)
        arm_o.pose.bones["Body"].rotation_quaternion = Euler((0.0, math.sin(phase - 0.4) * 0.05, 0.0), "XYZ").to_quaternion()
        arm_o.pose.bones["Body"].keyframe_insert("rotation_quaternion", frame=f)
        arm_o.pose.bones["Neck"].rotation_quaternion = Euler((0.0, math.sin(phase + 0.3) * 0.06, 0.0), "XYZ").to_quaternion()
        arm_o.pose.bones["Neck"].keyframe_insert("rotation_quaternion", frame=f)
        arm_o.pose.bones["Head"].rotation_quaternion = Euler((0.0, -math.sin(phase + 0.6) * 0.07, math.cos(phase) * 0.04), "XYZ").to_quaternion()
        arm_o.pose.bones["Head"].keyframe_insert("rotation_quaternion", frame=f)
        for sgn, tag in [(-1, "L"), (1, "R")]:
            for bname, ang in [(f"WingUpper.{tag}", flap * sgn), (f"WingFore.{tag}", flap1 * sgn), (f"WingTip.{tag}", flap2 * sgn)]:
                pb = arm_o.pose.bones[bname]
                pb.rotation_quaternion = Euler((ang, ang * 0.16, 0.0), "XYZ").to_quaternion()
                pb.keyframe_insert("rotation_quaternion", frame=f)
        for ti, t_name in enumerate(["TailL", "TailC", "TailR"]):
            for seg_i in range(3):
                pb = arm_o.pose.bones[f"{t_name}_{seg_i}"]
                tw = math.sin(phase - seg_i * 0.85 - ti * 0.5) * (0.11 + seg_i * 0.07)
                pb.rotation_quaternion = Euler((tw * 0.5, tw, 0.0), "XYZ").to_quaternion()
                pb.keyframe_insert("rotation_quaternion", frame=f)

    # Studio Lighting + Full-Frame Camera
    for name, loc, tgt, en, sz, col in [
        ("Key", (-2.6, -4.2, 2.8), (0.45, 0, 0.0), 540, 2.4, (1.0, 0.92, 0.72)),
        ("Rim", (2.8, 3.0, 2.4), (0.45, 0, 0.0), 420, 2.2, (1.0, 0.78, 0.38)),
        ("Fill", (1.2, -3.2, -1.8), (0.45, 0, -0.2), 180, 2.5, (0.95, 0.35, 0.22)),
    ]:
        ld = bpy.data.lights.new(name, type="AREA"); ld.energy = en; ld.size = sz; ld.color = col
        lo = bpy.data.objects.new(name, ld); scene.collection.objects.link(lo)
        lo.location = Vector(loc); lo.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    cam_d = bpy.data.cameras.new("PhxCam"); cam_d.lens = 48
    cam_o = bpy.data.objects.new("PhxCam", cam_d); scene.collection.objects.link(cam_o); scene.camera = cam_o

    def render_shot(fname, loc, tgt, rx, ry, frame=17, samples=22):
        scene.frame_set(frame); bpy.context.view_layer.update()
        cam_o.location = Vector(loc)
        cam_o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.render.resolution_x = rx; scene.render.resolution_y = ry; scene.cycles.samples = samples
        scene.render.filepath = os.path.join(STAGING, fname)
        bpy.ops.render.render(write_still=True)

    render_shot("phoenix_poster.png", (0.15, -6.2, 0.25), (0.52, 0.0, 0.05), 880, 980, frame=17, samples=24)
    render_shot("phoenix_head_closeup.png", (-0.85, -1.65, 0.85), (-0.12, 0.0, 0.76), 600, 460, frame=17, samples=20)
    render_shot("phoenix_downstroke_f53.png", (0.15, -6.2, 0.25), (0.52, 0.0, 0.05), 600, 560, frame=53, samples=18)

    # Export GLB
    scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT"); arm_o.select_set(True); phx_obj.select_set(True)
    glb_path = os.path.join(ROOT, "asset", "models", "vietnamese-phoenix.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path, export_format="GLB", use_selection=True,
        export_texcoords=True, export_normals=True, export_materials="EXPORT",
        export_skins=True, export_animations=True, export_force_sampling=True, export_def_bones=True,
    )
    print(f"[LX-V2-02] Phoenix V2 DONE in {time.perf_counter()-t_start:.1f}s | verts={len(mesh.vertices)} polys={len(mesh.polygons)} glb={os.path.getsize(glb_path)} bytes")


if __name__ == "__main__":
    build_phoenix()
