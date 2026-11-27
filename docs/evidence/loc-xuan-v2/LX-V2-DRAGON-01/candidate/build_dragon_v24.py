"""
LX-V2-DRAGON-01 (v2.4.2 — Iteration 2 Final Candidate) — Reference-Driven Sculpted Vietnamese Heritage Dragon.
Built purely locally via Blender 5.3.0 CLI + bpy from direct inspection of:
  - docs/art-references/loc-xuan-v2/04-dragon-design.webp
  - docs/art-references/loc-xuan-v2/13-dragon-feather-textures.webp
  - docs/art-references/loc-xuan-v2/01-art-direction-board.webp & 03-original-hero-concept.webp

Iteration 2 final refinements (after visual inspection of Proof #0 and Iteration #1):
  1. Tighter, sleeker shingled 3D facial scale armor (eliminates gaps/pebble bumps across snout, brows,
     cheeks & jawline) + crisp upper/lower lip rim scales + sculpted dark nostril scrolls.
  2. Clean elliptical vertical reptilian pupil in orthogonal eye-plane coordinates (fixes UV-pole hourglass
     pinch) framed by vivid luminous amber-gold iris fibers, sleek dark-bronze lid rims & wet cornea glint.
  3. Tapered, organically tucked edges on all ~100 pale-ivory ventral belly scutes (eliminates rectangular
     paper-cut side corners where belly plates tuck beneath flank scales).
  4. Softer biological keratin edge contrast & flatter, finer limb/toe armor scales (eliminates dark
     stripey limb banding; smooth transition down to palms & curved dark talons).
  5. Cohesive swept pointed chin beard tuft, varied fine-over-broad painterly silk mane strands tucked
     naturally beneath cheek crest plates, continuous hugging dorsal flame crest, and compact calligraphic
     S-curled tail plume (eliminates rigid broom tail & spaghetti beard gaps).
  6. Rich imperial burgundy studio backdrop (matching Ref 04/13) + full uncropped head & silhouette framing.
"""
import argparse
import json
import math
import os
import random
import sys
import time
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--stage", choices=["proof", "final", "glb-only"], default="final")
    p.add_argument("--out", default=".staging/lx-v2/dragon-01")
    p.add_argument("--samples", type=int, default=0)
    return p.parse_args(argv)


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def col_lin(r, g, b, a=1.0):
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), a)


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def smoothstep(e0, e1, x):
    t = clamp((x - e0) / (e1 - e0 + 1e-9), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def catmull_rom(pts, t):
    n = len(pts) - 1
    u = clamp(t, 0.0, 1.0) * n
    i = min(int(math.floor(u)), n - 1)
    f = u - i
    p0 = pts[max(0, i - 1)]
    p1 = pts[i]
    p2 = pts[min(n, i + 1)]
    p3 = pts[min(n, i + 2)]
    f2 = f * f
    f3 = f2 * f
    return 0.5 * (
        (2.0 * p1)
        + (-p0 + p2) * f
        + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * f2
        + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * f3
    )


# =============================================================================
# 1. GRACEFUL DOUBLE-S SERPENTINE SPINE + TWIST-FREE BISHOP FRAME TABLE
# =============================================================================
SPINE_CTRL = [
    Vector((1.22, -0.06, 0.72)),   # 0.00: Skull-neck junction
    Vector((0.80, 0.04, 0.90)),    # 0.125: Graceful swan-neck arch
    Vector((0.46, -0.10, 0.36)),   # 0.25: Sweeping descending neck
    Vector((0.60, -0.22, -0.34)),  # 0.375: Proud chest coil (forelimb zone)
    Vector((-0.02, -0.10, -0.46)), # 0.50: Low graceful belly arch (ivory scutes clearly visible)
    Vector((-0.62, 0.14, 0.30)),   # 0.625: High athletic mid-back wave
    Vector((-1.32, -0.12, -0.34)), # 0.75: Rear hip haunch coil (hindlimb zone)
    Vector((-2.02, 0.02, -0.14)),  # 0.875: Sweeping tail transition
    Vector((-2.36, 0.14, 0.40)),   # 0.94: Rising tail arc
    Vector((-2.06, 0.12, 0.86)),   # 1.00: Expressive upturned tail tip
]


def eval_spine(t):
    return catmull_rom(SPINE_CTRL, t)


def build_spine_frame_table(n=256):
    frames = []
    p0 = eval_spine(0.0)
    p1 = eval_spine(1.0 / n)
    t_prev = (p1 - p0).normalized()
    u_prev = Vector((-0.18, 0.32, 0.93)).normalized()
    u_prev = (u_prev - t_prev * u_prev.dot(t_prev)).normalized()
    r_prev = t_prev.cross(u_prev).normalized()
    frames.append((p0, t_prev, r_prev, u_prev))

    for i in range(1, n + 1):
        tf = i / n
        p = eval_spine(tf)
        p_a = eval_spine(max(0.0, tf - 0.002))
        p_b = eval_spine(min(1.0, tf + 0.002))
        t_cur = (p_b - p_a).normalized()

        rot_q = t_prev.rotation_difference(t_cur)
        u_cur = (rot_q @ u_prev).normalized()

        desired_up = Vector((0.0, 0.44, 0.90)).normalized()
        proj_up = desired_up - t_cur * desired_up.dot(t_cur)
        if proj_up.length > 0.25:
            proj_up.normalize()
            if proj_up.dot(u_cur) > 0.15:
                u_cur = u_cur.lerp(proj_up, 0.14).normalized()

        u_cur = (u_cur - t_cur * u_cur.dot(t_cur)).normalized()
        r_cur = t_cur.cross(u_cur).normalized()
        u_cur = r_cur.cross(t_cur).normalized()
        frames.append((p, t_cur, r_cur, u_cur))
        t_prev, u_prev = t_cur, u_cur
    return frames


SPINE_FRAMES = build_spine_frame_table(256)


def eval_spine_frame(t):
    n = len(SPINE_FRAMES) - 1
    u = clamp(t, 0.0, 1.0) * n
    i = min(int(math.floor(u)), n - 1)
    f = u - i
    p0, t0, r0, u0 = SPINE_FRAMES[i]
    p1, t1, r1, u1 = SPINE_FRAMES[i + 1]
    p = p0.lerp(p1, f)
    tang = t0.lerp(t1, f).normalized()
    up = u0.lerp(u1, f).normalized()
    right = tang.cross(up).normalized()
    up = right.cross(tang).normalized()
    return p, tang, right, up


def eval_body_radius(t):
    if t < 0.14:
        k = t / 0.14
        return 0.140 + 0.032 * smoothstep(0.0, 1.0, k)
    if t < 0.45:
        k = (t - 0.14) / 0.31
        return 0.172 + 0.044 * math.sin(k * math.pi * 0.88)
    if t < 0.72:
        k = (t - 0.45) / 0.27
        base = 0.200 * (1.0 - 0.18 * k)
        hip = 0.018 * math.exp(-((t - 0.69) / 0.07) ** 2)
        return base + hip
    k = (t - 0.72) / 0.28
    return 0.165 * ((1.0 - k) ** 1.25) + 0.022


def head_world_matrix():
    p0 = eval_spine(0.0)
    fwd = Vector((0.91, -0.39, -0.06)).normalized()
    up_hint = Vector((-0.05, -0.10, 0.99)).normalized()
    left = up_hint.cross(fwd).normalized()
    up = fwd.cross(left).normalized()
    return Matrix((
        (fwd.x, left.x, up.x, p0.x),
        (fwd.y, left.y, up.y, p0.y),
        (fwd.z, left.z, up.z, p0.z),
        (0.0, 0.0, 0.0, 1.0),
    ))


# =============================================================================
# 2. SCULPTING, SILK-RIBBON & SHIELD-SCALE GEOMETRY HELPERS
# =============================================================================
def add_ellipsoid(bm, center, radii, rot_euler=(0.0, 0.0, 0.0), u_seg=16, v_seg=10):
    mat = Matrix.Translation(center) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    mat = mat @ Matrix.Diagonal((radii[0], radii[1], radii[2], 1.0))
    bmesh.ops.create_uvsphere(bm, u_segments=u_seg, v_segments=v_seg, radius=1.0, matrix=mat)


def add_sculpt_tube(bm, points, radii, rings=12, aspect_z=1.0, flat_bottom=0.0, cap_start=True, cap_end=True):
    n = len(points)
    ring_verts = []
    prev_up = Vector((0.0, 0.0, 1.0))
    for i in range(n):
        p = points[i]
        if i == 0:
            t = (points[1] - points[0]).normalized()
        elif i == n - 1:
            t = (points[-1] - points[-2]).normalized()
        else:
            t = (points[i + 1] - points[i - 1]).normalized()
        if abs(t.dot(prev_up)) > 0.95:
            prev_up = Vector((0.0, 1.0, 0.0))
        right = t.cross(prev_up).normalized()
        up = right.cross(t).normalized()
        prev_up = up

        r = radii[i]
        row = []
        for j in range(rings):
            ang = (j / rings) * math.tau
            ca, sa = math.cos(ang), math.sin(ang)
            sa_mod = sa * (1.0 - flat_bottom * 0.35) if (sa < 0.0 and flat_bottom > 0.0) else sa
            pos = p + right * (ca * r) + up * (sa_mod * r * aspect_z)
            row.append(bm.verts.new(pos))
        ring_verts.append(row)

    for i in range(n - 1):
        r0, r1 = ring_verts[i], ring_verts[i + 1]
        for j in range(rings):
            jn = (j + 1) % rings
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
    if cap_start:
        c0 = bm.verts.new(points[0])
        for j in range(rings):
            jn = (j + 1) % rings
            bm.faces.new((c0, ring_verts[0][jn], ring_verts[0][j]))
    if cap_end:
        c1 = bm.verts.new(points[-1])
        for j in range(rings):
            jn = (j + 1) % rings
            bm.faces.new((c1, ring_verts[-1][j], ring_verts[-1][jn]))


def add_silk_ribbon_lock(bm, ctrl_pts, w_root, w_mid, thick_ratio=0.24, twist=0.0, segs=18, col_layer=None, c_root=None, c_mid=None, c_tip=None):
    """Tapered silky 6-sided wave ribbon (gently pinched root -> lush mid-wave -> feather tip)."""
    pts = [catmull_rom(ctrl_pts, k / segs) for k in range(segs + 1)]
    n = len(pts)
    prev_up = Vector((0.0, 0.0, 1.0))
    rings = []
    for i in range(n):
        f = i / (n - 1)
        p = pts[i]
        if i == 0:
            t = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            t = (pts[-1] - pts[-2]).normalized()
        else:
            t = (pts[i + 1] - pts[i - 1]).normalized()
        if abs(t.dot(prev_up)) > 0.94:
            prev_up = Vector((1.0, 0.0, 0.0))
        right = t.cross(prev_up).normalized()
        up = right.cross(t).normalized()
        prev_up = up

        tw = twist * f
        ct, st = math.cos(tw), math.sin(tw)
        r_tw = right * ct + up * st
        u_tw = -right * st + up * ct

        if f < 0.26:
            # Smoothly tapered root emerges cleanly out of skin/cheek crest!
            w = w_root * (0.55 + 0.45 * (f / 0.26)) * (1.0 - f / 0.26) + w_mid * (f / 0.26)
        else:
            k = (f - 0.26) / 0.74
            w = w_mid * ((1.0 - k) ** 1.42)
        h = w * thick_ratio

        if i == n - 1:
            rings.append([bm.verts.new(p)])
        else:
            v0 = bm.verts.new(p + r_tw * w)
            v1 = bm.verts.new(p + r_tw * (w * 0.45) + u_tw * h)
            v2 = bm.verts.new(p - r_tw * (w * 0.45) + u_tw * h)
            v3 = bm.verts.new(p - r_tw * w)
            v4 = bm.verts.new(p - r_tw * (w * 0.45) - u_tw * h)
            v5 = bm.verts.new(p + r_tw * (w * 0.45) - u_tw * h)
            rings.append([v0, v1, v2, v3, v4, v5])

    def eval_col(f):
        if f < 0.55:
            k = f / 0.55
            a, b = c_root, c_mid
        else:
            k = (f - 0.55) / 0.45
            a, b = c_mid, c_tip
        return (a[0] * (1 - k) + b[0] * k, a[1] * (1 - k) + b[1] * k, a[2] * (1 - k) + b[2] * k, 1.0)

    for i in range(n - 1):
        f0 = i / (n - 1)
        f1 = (i + 1) / (n - 1)
        r0, r1 = rings[i], rings[i + 1]
        c0 = eval_col(f0)
        c1 = eval_col(f1)
        if len(r1) == 1:
            tip = r1[0]
            for j in range(6):
                jn = (j + 1) % 6
                f = bm.faces.new((r0[j], r0[jn], tip))
                f.smooth = True
                if col_layer:
                    f.loops[0][col_layer] = c0
                    f.loops[1][col_layer] = c0
                    f.loops[2][col_layer] = c1
        else:
            for j in range(6):
                jn = (j + 1) % 6
                f = bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
                f.smooth = True
                if col_layer:
                    f.loops[0][col_layer] = c0
                    f.loops[1][col_layer] = c0
                    f.loops[2][col_layer] = c1
                    f.loops[3][col_layer] = c1


def add_3d_scale_plate(bm, pos, tang_back, right_vec, norm_out, length, width, thick, tilt_rad, col_layer, col_base, col_crown, col_edge):
    """Smoothly rounded hexagonal-shield keratin scale matching Reference 13 closeup."""
    ct, st = math.cos(tilt_rad), math.sin(tilt_rad)
    dir_b = (tang_back * ct + norm_out * st).normalized()
    dir_n = (norm_out * ct - tang_back * st).normalized()
    dir_r = right_vec.normalized()

    p_root = pos - dir_b * (length * 0.25) - dir_n * (thick * 0.45)
    p_fl = pos - dir_r * (width * 0.54) + dir_b * (length * 0.22) + dir_n * (thick * 0.14)
    p_fr = pos + dir_r * (width * 0.54) + dir_b * (length * 0.22) + dir_n * (thick * 0.14)
    p_ml = pos - dir_r * (width * 0.44) + dir_b * (length * 0.72) + dir_n * (thick * 0.20)
    p_mr = pos + dir_r * (width * 0.44) + dir_b * (length * 0.72) + dir_n * (thick * 0.20)
    p_tip = pos + dir_b * (length * 1.00) + dir_n * (thick * 0.08)
    p_k1 = pos + dir_b * (length * 0.24) + dir_n * (thick * 1.00)
    p_k2 = pos + dir_b * (length * 0.66) + dir_n * (thick * 0.88)
    p_tip_u = pos + dir_b * (length * 0.93) - dir_n * (thick * 0.22)

    vr = bm.verts.new(p_root)
    vfl = bm.verts.new(p_fl)
    vfr = bm.verts.new(p_fr)
    vml = bm.verts.new(p_ml)
    vmr = bm.verts.new(p_mr)
    vt = bm.verts.new(p_tip)
    vk1 = bm.verts.new(p_k1)
    vk2 = bm.verts.new(p_k2)
    vtu = bm.verts.new(p_tip_u)

    for verts, cols in [
        ((vr, vfl, vk1), (col_edge, col_base, col_crown)),
        ((vr, vk1, vfr), (col_edge, col_crown, col_base)),
        ((vfl, vml, vk2, vk1), (col_base, col_edge, col_crown, col_crown)),
        ((vk1, vk2, vmr, vfr), (col_crown, col_crown, col_edge, col_base)),
        ((vml, vt, vk2), (col_edge, col_edge, col_crown)),
        ((vk2, vt, vmr), (col_crown, col_edge, col_edge)),
        ((vml, vtu, vt), (col_edge, col_edge, col_edge)),
        ((vt, vtu, vmr), (col_edge, col_edge, col_edge)),
    ]:
        f = bm.faces.new(verts)
        f.smooth = True
        if col_layer:
            for lp, c in zip(f.loops, cols):
                lp[col_layer] = c


# =============================================================================
# 3. SCULPTED VOXEL-REMESHED HEAD + TORSO + 4 MUSCULAR LIMBS
# =============================================================================
def build_sculpted_head_clay():
    bm = bmesh.new()

    add_ellipsoid(bm, Vector((0.02, 0.0, 0.04)), (0.24, 0.165, 0.150), (0.0, 0.12, 0.0))
    add_ellipsoid(bm, Vector((-0.14, 0.0, 0.01)), (0.19, 0.148, 0.140), (0.0, 0.18, 0.0))
    add_ellipsoid(bm, Vector((0.12, 0.0, 0.122)), (0.17, 0.122, 0.088), (0.0, -0.14, 0.0))

    # Tapered, subtly sculpted upturned reptilian muzzle
    snout_pts = [
        Vector((0.14, 0.0, 0.072)),
        Vector((0.29, 0.0, 0.052)),
        Vector((0.46, 0.0, 0.042)),
        Vector((0.61, 0.0, 0.050)),
        Vector((0.72, 0.0, 0.070)),
        Vector((0.79, 0.0, 0.056)),
    ]
    add_sculpt_tube(bm, snout_pts, [0.112, 0.090, 0.074, 0.070, 0.064, 0.036], rings=14, aspect_z=0.76, flat_bottom=0.82)

    for bx, bz, br in [(0.26, 0.130, 0.046), (0.39, 0.106, 0.040), (0.52, 0.096, 0.038), (0.64, 0.104, 0.040)]:
        add_ellipsoid(bm, Vector((bx, 0.0, bz)), (br * 1.35, br * 0.85, br * 0.62))

    for s in (-1.0, 1.0):
        brow_pts = [
            Vector((0.35, s * 0.058, 0.118)),
            Vector((0.24, s * 0.116, 0.168)),
            Vector((0.09, s * 0.155, 0.178)),
            Vector((-0.07, s * 0.170, 0.148)),
        ]
        add_sculpt_tube(bm, brow_pts, [0.034, 0.046, 0.044, 0.032], rings=10, aspect_z=0.76)

        cheek_pts = [
            Vector((0.37, s * 0.074, 0.045)),
            Vector((0.22, s * 0.130, 0.025)),
            Vector((0.05, s * 0.162, 0.004)),
            Vector((-0.09, s * 0.162, -0.024)),
        ]
        add_sculpt_tube(bm, cheek_pts, [0.036, 0.050, 0.056, 0.046], rings=10, aspect_z=0.80)

        lip_pts = [
            Vector((0.77, s * 0.020, 0.024)),
            Vector((0.64, s * 0.068, 0.008)),
            Vector((0.46, s * 0.084, 0.018)),
            Vector((0.28, s * 0.102, -0.004)),
            Vector((0.12, s * 0.118, -0.036)),
        ]
        add_sculpt_tube(bm, lip_pts, [0.024, 0.033, 0.031, 0.035, 0.038], rings=10, aspect_z=0.74)

        nost_scroll = [
            Vector((0.74, s * 0.026, 0.076)),
            Vector((0.69, s * 0.074, 0.092)),
            Vector((0.61, s * 0.082, 0.074)),
            Vector((0.57, s * 0.072, 0.050)),
        ]
        add_sculpt_tube(bm, nost_scroll, [0.022, 0.028, 0.026, 0.024], rings=8)
        add_ellipsoid(bm, Vector((0.02, s * 0.095, 0.172)), (0.064, 0.048, 0.052), (s * 0.22, -0.42, 0.0))

    jaw_pts = [
        Vector((0.02, 0.0, -0.062)),
        Vector((0.18, 0.0, -0.092)),
        Vector((0.36, 0.0, -0.124)),
        Vector((0.52, 0.0, -0.150)),
        Vector((0.64, 0.0, -0.148)),
        Vector((0.70, 0.0, -0.126)),
    ]
    add_sculpt_tube(bm, jaw_pts, [0.094, 0.078, 0.064, 0.052, 0.044, 0.028], rings=12, aspect_z=0.66, flat_bottom=0.5)

    for s in (-1.0, 1.0):
        add_sculpt_tube(
            bm,
            [Vector((0.00, s * 0.106, -0.040)), Vector((0.18, s * 0.092, -0.076)), Vector((0.40, s * 0.066, -0.114)), Vector((0.58, s * 0.040, -0.134))],
            [0.046, 0.040, 0.034, 0.028],
            rings=10,
            aspect_z=0.78,
        )

    add_sculpt_tube(
        bm,
        [Vector((0.28, 0.0, -0.112)), Vector((0.08, 0.0, -0.102)), Vector((-0.15, 0.0, -0.072))],
        [0.058, 0.088, 0.112],
        rings=12,
        aspect_z=0.82,
    )

    m = bpy.data.meshes.new("DragonHeadClay")
    bm.to_mesh(m)
    bm.free()
    o = bpy.data.objects.new("DragonHeadClay", m)
    bpy.context.collection.objects.link(o)
    return o


def build_body_and_limbs_clay():
    bm = bmesh.new()

    steps = 96
    rings = 18
    ring_verts = []
    for i in range(steps + 1):
        t = i / steps
        p, tang, right, up = eval_spine_frame(t)
        r = eval_body_radius(t)
        row = []
        for j in range(rings):
            ang = (j / rings) * math.tau
            ca, sa = math.cos(ang), math.sin(ang)
            rx = r * 0.96
            rz = r * 1.05
            if sa > 0.45:
                rz *= 1.0 + 0.10 * ((sa - 0.45) / 0.55) ** 2
            elif sa < -0.35:
                rz *= 0.84
            pos = p + right * (ca * rx) + up * (sa * rz)
            row.append(bm.verts.new(pos))
        ring_verts.append(row)

    for i in range(steps):
        r0, r1 = ring_verts[i], ring_verts[i + 1]
        for j in range(rings):
            jn = (j + 1) % rings
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
    c0 = bm.verts.new(eval_spine(0.0))
    for j in range(rings):
        jn = (j + 1) % rings
        bm.faces.new((c0, ring_verts[0][jn], ring_verts[0][j]))
    c1 = bm.verts.new(eval_spine(1.0))
    for j in range(rings):
        jn = (j + 1) % rings
        bm.faces.new((c1, ring_verts[-1][j], ring_verts[-1][jn]))

    claw_mounts = []
    limb_scale_paths = []
    toe_scale_paths = []
    elbow_tuft_mounts = []

    limb_configs = [
        (0.35, -1.0, True, Vector((0.08, -0.13, -0.04)), Vector((-0.06, -0.32, -0.25)), Vector((0.26, -0.40, -0.44)), Vector((0.86, -0.30, -0.36))),
        (0.37, +1.0, True, Vector((0.04, 0.13, -0.05)), Vector((0.22, 0.28, -0.22)), Vector((0.46, 0.22, -0.36)), Vector((0.88, 0.26, -0.38))),
        (0.71, -1.0, False, Vector((-0.02, -0.12, -0.02)), Vector((0.14, -0.28, -0.22)), Vector((-0.02, -0.34, -0.46)), Vector((0.76, -0.28, -0.56))),
        (0.73, +1.0, False, Vector((-0.06, 0.12, -0.04)), Vector((-0.24, 0.25, -0.24)), Vector((-0.04, 0.22, -0.44)), Vector((0.78, 0.20, -0.58))),
    ]

    for t_att, side, is_front, sh_off, el_off, wr_off, f_dir in limb_configs:
        p_att, _, _, _ = eval_spine_frame(t_att)
        p_sh = p_att + sh_off
        p_el = p_att + el_off
        p_wr = p_att + wr_off

        add_ellipsoid(bm, p_att + sh_off * 0.62, (0.145 if is_front else 0.160, 0.120, 0.135))
        mid_up = p_sh.lerp(p_el, 0.45) + Vector((0.0, side * 0.02, 0.03))
        mid_lo = p_el.lerp(p_wr, 0.50) + Vector((0.03, side * 0.015, 0.01))
        arm_pts = [p_att, p_sh, mid_up, p_el, mid_lo, p_wr]
        arm_r = (
            [0.128, 0.112, 0.096, 0.072, 0.064, 0.052]
            if is_front
            else [0.144, 0.128, 0.110, 0.078, 0.064, 0.048]
        )
        add_sculpt_tube(bm, arm_pts, arm_r, rings=12)
        limb_scale_paths.append((arm_pts, arm_r))
        elbow_tuft_mounts.append((p_el, (p_el - p_wr).normalized() * 0.45 + Vector((-0.85, side * 0.15, 0.25)), side))

        fwd_f = f_dir.normalized()
        up_f = Vector((0.0, 0.0, 1.0))
        side_f = fwd_f.cross(up_f).normalized()
        up_f = side_f.cross(fwd_f).normalized()
        p_palm = p_wr + fwd_f * 0.054 - up_f * 0.016
        add_ellipsoid(bm, p_palm, (0.055, 0.048, 0.035))

        for yaw, d_len, d_r in [(-0.52, 0.165, 0.024), (0.00, 0.195, 0.026), (0.52, 0.165, 0.024), (2.55, 0.115, 0.021)]:
            d_dir = (fwd_f * math.cos(yaw) + side_f * math.sin(yaw)).normalized()
            k1 = p_palm + d_dir * (d_len * 0.45) + up_f * 0.022
            k2 = p_palm + d_dir * (d_len * 0.85) - up_f * 0.014
            tip = p_palm + d_dir * d_len - up_f * 0.046
            d_pts = [p_palm, k1, k2, tip]
            d_rad = [d_r * 1.15, d_r, d_r * 0.84, d_r * 0.62]
            add_sculpt_tube(bm, d_pts, d_rad, rings=8)
            toe_scale_paths.append((d_pts, d_rad, up_f))
            claw_mounts.append((tip, (tip - k2).normalized(), up_f, d_r * 0.65))

    m = bpy.data.meshes.new("DragonBodyClay")
    bm.to_mesh(m)
    bm.free()
    o = bpy.data.objects.new("DragonBodyClay", m)
    bpy.context.collection.objects.link(o)
    return o, claw_mounts, limb_scale_paths, toe_scale_paths, elbow_tuft_mounts


def fuse_head_and_body_voxel_remesh(head_clay, body_clay, head_mat, voxel_size=0.016):
    head_clay.matrix_world = head_mat
    bpy.context.view_layer.update()

    bpy.ops.object.select_all(action="DESELECT")
    body_clay.select_set(True)
    head_clay.select_set(True)
    bpy.context.view_layer.objects.active = body_clay
    bpy.ops.object.join()
    sculpt = body_clay
    sculpt.name = "Dragon_Body_Sculpt"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    rem = sculpt.modifiers.new("VoxelRemesh", "REMESH")
    rem.mode = "VOXEL"
    rem.voxel_size = voxel_size
    rem.use_smooth_shade = True

    sm = sculpt.modifiers.new("ClaySmooth", "SMOOTH")
    sm.factor = 0.52
    sm.iterations = 4

    dec = sculpt.modifiers.new("CleanRetopo", "DECIMATE")
    dec.ratio = 0.24

    bpy.ops.object.convert(target="MESH")
    sculpt.data.polygons.foreach_set("use_smooth", [True] * len(sculpt.data.polygons))

    mesh = sculpt.data
    col_attr = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    head_inv = head_mat.inverted()
    spine_samples = [(eval_spine(i / 64.0), eval_spine_frame(i / 64.0)[3]) for i in range(65)]

    for poly in mesh.polygons:
        for li in poly.loop_indices:
            co = mesh.vertices[mesh.loops[li].vertex_index].co
            lh = head_inv @ co
            if lh.x > -0.15 and lh.length < 1.05:
                nost_d = min((lh - Vector((0.68, 0.056, 0.072))).length, (lh - Vector((0.68, -0.056, 0.072))).length)
                eye_d = min((lh - Vector((0.205, 0.114, 0.098))).length, (lh - Vector((0.205, -0.114, 0.098))).length)
                if -0.078 < lh.z < 0.015 and lh.x > 0.10 and abs(lh.y) < 0.078:
                    c = col_lin(0.28, 0.05, 0.05)
                elif nost_d < 0.036:
                    c = col_lin(0.06, 0.02, 0.02)
                elif eye_d < 0.066:
                    c = col_lin(0.20, 0.09, 0.04)
                elif lh.z < -0.075:
                    c = col_lin(0.76, 0.58, 0.30)
                else:
                    c = col_lin(0.66, 0.44, 0.15)
            else:
                best_sp, best_up = spine_samples[0]
                best_d2 = 1e9
                for sp, sup in spine_samples:
                    d2 = (co - sp).length_squared
                    if d2 < best_d2:
                        best_d2 = d2
                        best_sp, best_up = sp, sup
                du = (co - best_sp).dot(best_up)
                if du < -0.06:
                    c = col_lin(0.74, 0.58, 0.34)
                elif du > 0.06:
                    c = col_lin(0.46, 0.14, 0.06)
                else:
                    c = col_lin(0.62, 0.40, 0.14)
            col_attr.data[li].color = c

    return sculpt


# =============================================================================
# 4. REFINED 3D SHINGLED KERATIN SCALES (BODY + LIMBS + TOES + TIGHT FACIAL ARMOR + TAPERED BELLY SCUTES!)
# =============================================================================
def build_3d_scales_and_belly(head_mat, body_obj, limb_scale_paths, toe_scale_paths):
    rng = random.Random(202708)
    bm_scales = bmesh.new()
    col_sc = bm_scales.loops.layers.color.new("Col")

    def make_scale_colors(dorsal_f, warm_boost=0.0, edge_softness=0.46):
        """Biological non-metallic burnished imperial ochre-gold keratin with subtle crimson dorsal flush (Ref 04/13!)."""
        j = rng.uniform(-0.038, 0.038)
        r_gold = clamp(0.89 + warm_boost + j, 0.05, 0.98)
        g_gold = clamp(0.68 + warm_boost * 0.72 + j * 0.85, 0.04, 0.93)
        b_gold = clamp(0.24 + j * 0.40, 0.02, 0.72)

        r_red = clamp(0.74 + j, 0.05, 0.92)
        g_red = clamp(0.18 + j * 0.5, 0.03, 0.65)
        b_red = clamp(0.09 + j * 0.3, 0.02, 0.45)

        rb = r_gold * (1.0 - dorsal_f) + r_red * dorsal_f
        gb = g_gold * (1.0 - dorsal_f) + g_red * dorsal_f
        bb = b_gold * (1.0 - dorsal_f) + b_red * dorsal_f

        cb = col_lin(rb, gb, bb)
        cc = col_lin(clamp(rb * 1.12 + 0.03, 0.0, 0.99), clamp(gb * 1.14 + 0.03, 0.0, 0.95), clamp(bb * 1.24 + 0.06, 0.0, 0.85))
        ce = col_lin(rb * edge_softness, gb * (edge_softness * 0.84), bb * (edge_softness * 0.70))
        return cb, cc, ce

    # 1. Body & Tail 3D Shingled Scales (gentler biological tilt + softer crevice edge!)
    n_rows = 88
    for i in range(n_rows):
        t = 0.015 + (i / (n_rows - 1)) * 0.945
        p, tang, right, up = eval_spine_frame(t)
        rad = eval_body_radius(t)

        circum_scales = max(8, int(round(10 + rad * 44)))
        row_step = 0.072 * (0.45 + 0.85 * (rad / 0.205))
        scale_len = row_step * 1.56
        scale_wid = (math.tau * rad / circum_scales) * 1.24
        scale_thk = rad * 0.064

        phase = 0.5 if (i % 2 == 1) else 0.0
        for j in range(circum_scales):
            ang = ((j + phase) / circum_scales) * math.tau
            ca, sa = math.cos(ang), math.sin(ang)
            if sa < -0.62:
                continue

            rx = rad * 0.96
            rz = rad * 1.05
            if sa > 0.45:
                rz *= 1.0 + 0.10 * ((sa - 0.45) / 0.55) ** 2
            pos = p + right * (ca * rx) + up * (sa * rz)
            norm = (right * ca + up * sa).normalized()
            tang_r = norm.cross(tang).normalized()

            dorsal_f = smoothstep(0.45, 0.94, sa) * 0.72
            cb, cc, ce = make_scale_colors(dorsal_f, edge_softness=0.47)

            add_3d_scale_plate(
                bm_scales,
                pos - norm * (scale_thk * 0.22),
                tang,
                tang_r,
                norm,
                scale_len,
                scale_wid,
                scale_thk,
                tilt_rad=0.095,
                col_layer=col_sc,
                col_base=cb,
                col_crown=cc,
                col_edge=ce,
            )

    # 2. Sleek Muscular Limb & Dorsal Toe Scales (softer edge contrast -> NO dark tiger striping!)
    for arm_pts, arm_r in limb_scale_paths:
        n_lrows = 18
        for ir in range(n_lrows):
            u = 0.05 + (ir / (n_lrows - 1)) * 0.92
            pt = catmull_rom(arm_pts, u)
            pt_a = catmull_rom(arm_pts, max(0.0, u - 0.02))
            pt_b = catmull_rom(arm_pts, min(1.0, u + 0.02))
            ltang = (pt_b - pt_a).normalized()
            idx_f = u * (len(arm_r) - 1)
            i0 = min(int(math.floor(idx_f)), len(arm_r) - 2)
            rf = idx_f - i0
            lrad = arm_r[i0] * (1.0 - rf) + arm_r[i0 + 1] * rf

            ref_up = Vector((0.0, 0.0, 1.0)) if abs(ltang.z) < 0.9 else Vector((1.0, 0.0, 0.0))
            lr = ltang.cross(ref_up).normalized()
            lu = lr.cross(ltang).normalized()

            circ = max(8, int(round(7 + lrad * 60)))
            sl = lrad * 0.72
            sw = (math.tau * lrad / circ) * 1.28
            st = lrad * 0.072
            phase = 0.5 if (ir % 2 == 1) else 0.0
            for j in range(circ):
                ang = ((j + phase) / circ) * math.tau
                norm = (lr * math.cos(ang) + lu * math.sin(ang)).normalized()
                pos = pt + norm * (lrad * 0.95)
                tr = norm.cross(ltang).normalized()
                df = 0.14 * (1.0 - u)
                cb, cc, ce = make_scale_colors(df, warm_boost=0.03, edge_softness=0.58)
                add_3d_scale_plate(bm_scales, pos - norm * (st * 0.25), ltang, tr, norm, sl, sw, st, 0.065, col_sc, cb, cc, ce)

    # Fine overlapping dorsal scales wrapping down tops of all 16 toes!
    for d_pts, d_rad, up_f in toe_scale_paths:
        for k in range(5):
            u = 0.12 + k * 0.18
            pt = catmull_rom(d_pts, u)
            pt_a = catmull_rom(d_pts, max(0.0, u - 0.03))
            pt_b = catmull_rom(d_pts, min(1.0, u + 0.03))
            dtang = (pt_b - pt_a).normalized()
            rad = d_rad[0] * (1.0 - u * 0.45)
            dside = dtang.cross(up_f).normalized()
            dup = dside.cross(dtang).normalized()
            cb, cc, ce = make_scale_colors(0.0, warm_boost=0.04, edge_softness=0.60)
            add_3d_scale_plate(bm_scales, pt + dup * (rad * 0.85), dtang, dside, dup, rad * 1.55, rad * 1.95, rad * 0.22, 0.05, col_sc, cb, cc, ce)

    # 3. TIGHT, SLEEK SHINGLED FACIAL SCALE ARMOR (dense overlapping tiles hugging skull, snout, cheeks & lips!)
    bpy.context.view_layer.update()
    head_inv = head_mat.inverted()
    head_rot = head_mat.to_3x3()

    def project_and_add_facial_scale(local_seed, tang_local, sl, sw, st, dorsal_f=0.0, warm_boost=0.04, tilt=0.045):
        w_seed = head_mat @ local_seed
        ok, hit_loc, hit_norm, _ = body_obj.closest_point_on_mesh(w_seed)
        if not ok or (hit_loc - w_seed).length > 0.10:
            return
        lh = head_inv @ hit_loc
        if min((lh - Vector((0.208, 0.114, 0.098))).length, (lh - Vector((0.208, -0.114, 0.098))).length) < 0.055:
            return
        if min((lh - Vector((0.68, 0.056, 0.072))).length, (lh - Vector((0.68, -0.056, 0.072))).length) < 0.028:
            return
        if -0.078 < lh.z < 0.008 and lh.x > 0.15 and abs(lh.y) < 0.066:
            return

        t_w = (head_rot @ tang_local).normalized()
        t_proj = t_w - hit_norm * t_w.dot(hit_norm)
        if t_proj.length < 1e-4:
            return
        t_proj.normalize()
        r_w = hit_norm.cross(t_proj).normalized()
        cb, cc, ce = make_scale_colors(dorsal_f, warm_boost=warm_boost, edge_softness=0.56)
        add_3d_scale_plate(bm_scales, hit_loc - hit_norm * (st * 0.30), t_proj, r_w, hit_norm, sl, sw, st, tilt, col_sc, cb, cc, ce)

    # Dense tight shingle wrap across snout tip, bridge, cheeks, brow & temples (eliminates bare orange Play-Doh gaps!)
    for ix in range(22):
        lx = 0.77 - ix * 0.037
        rad_est = 0.074 + 0.096 * smoothstep(0.76, 0.00, lx)
        n_ang = 15 if lx > 0.42 else 19
        phase = 0.5 if (ix % 2 == 1) else 0.0
        for ia in range(n_ang):
            ang = math.radians(-16.0 + ((ia + phase) / n_ang) * 212.0)
            ly = math.cos(ang) * rad_est
            lz = 0.044 + math.sin(ang) * rad_est * 0.92
            sl = 0.048 + 0.022 * smoothstep(0.74, -0.02, lx)
            sw = sl * 0.84
            st = 0.0075 + 0.003 * smoothstep(0.74, -0.02, lx)
            df = 0.14 * smoothstep(0.32, -0.05, lx) * smoothstep(0.45, 0.95, math.sin(ang))
            project_and_add_facial_scale(Vector((lx, ly, lz)), Vector((-1.0, 0.0, 0.06)), sl, sw, st, dorsal_f=df, warm_boost=0.05)

    # Tight shingled upper lip rim & lower jawline armor (covers lower cheek & lip cleanly!)
    for ix in range(17):
        lx = 0.72 - ix * 0.044
        for s in (-1.0, 1.0):
            # Upper lip border
            project_and_add_facial_scale(
                Vector((lx, s * (0.064 + (0.72 - lx) * 0.08), 0.014 - (0.72 - lx) * 0.04)),
                Vector((-1.0, 0.0, 0.04)), 0.046, 0.038, 0.0075, dorsal_f=0.0, warm_boost=0.06,
            )
            # Lower jaw side & chin scales
            if lx <= 0.68:
                for z_off, y_mul in [(-0.114, 0.056), (-0.138, 0.044)]:
                    ly = s * (y_mul + (0.68 - lx) * 0.085)
                    lz = z_off + (0.68 - lx) * 0.085
                    project_and_add_facial_scale(
                        Vector((lx, ly, lz)), Vector((-1.0, 0.0, 0.12)), 0.046, 0.038, 0.0075, dorsal_f=0.0, warm_boost=0.06,
                    )

    # Armored sculpted brow crest & flared golden cheek fin plates (Ref 04!)
    for s in (-1.0, 1.0):
        for ib in range(7):
            fb = ib / 6.0
            pb = Vector((0.34 - fb * 0.38, s * (0.082 + fb * 0.085), 0.144 + math.sin(fb * math.pi) * 0.036))
            project_and_add_facial_scale(pb, Vector((-0.95, s * 0.20, 0.12)), 0.066, 0.044, 0.011, dorsal_f=0.04, warm_boost=0.08, tilt=0.08)

        cheek_plates = [
            (Vector((0.20, s * 0.140, 0.052)), Vector((-0.94, s * 0.28, 0.16)), 0.17, 0.062, 0.015),
            (Vector((0.14, s * 0.152, 0.014)), Vector((-0.96, s * 0.26, 0.02)), 0.20, 0.070, 0.016),
            (Vector((0.08, s * 0.150, -0.026)), Vector((-0.95, s * 0.24, -0.12)), 0.18, 0.064, 0.015),
            (Vector((0.02, s * 0.138, -0.060)), Vector((-0.93, s * 0.20, -0.22)), 0.15, 0.054, 0.013),
        ]
        for pl, tl, sl, sw, st in cheek_plates:
            p_w = head_mat @ pl
            t_w = (head_rot @ tl.normalized()).normalized()
            n_w = (head_rot @ Vector((0.0, s * 0.92, 0.30)).normalized()).normalized()
            r_w = n_w.cross(t_w).normalized()
            cb, cc, ce = make_scale_colors(0.08, warm_boost=0.08, edge_softness=0.52)
            add_3d_scale_plate(bm_scales, p_w, t_w, r_w, n_w, sl, sw, st, 0.14, col_sc, cb, cc, ce)

    sc_mesh = bpy.data.meshes.new("Dragon_Scales_3D")
    bm_scales.to_mesh(sc_mesh)
    bm_scales.free()
    sc_obj = bpy.data.objects.new("Dragon_Scales_3D", sc_mesh)
    bpy.context.collection.objects.link(sc_obj)

    # 4. ORGANICALLY TAPERED STEPPED PALE-IVORY VENTRAL BELLY SCUTES (edges curve & tuck seamlessly under flank scales!)
    bm_belly = bmesh.new()
    col_bl = bm_belly.loops.layers.color.new("Col")
    n_scutes = 100
    for i in range(n_scutes):
        t = 0.015 + (i / (n_scutes - 1)) * 0.935
        p, tang, right, up = eval_spine_frame(t)
        rad = eval_body_radius(t)
        base_len = (0.068 * (0.45 + 0.85 * (rad / 0.205))) * 1.40
        base_thk = rad * 0.084

        u_segs = 10
        row_front, row_back, row_back_in = [], [], []
        for k in range(u_segs + 1):
            frac = k / u_segs
            # Smooth lateral taper envelope -> 0 lift & tucked inward at far left/right corners!
            arch_env = math.sin(frac * math.pi)
            taper_lift = arch_env ** 0.55
            taper_len = 0.58 + 0.42 * (arch_env ** 0.40)

            ang = math.radians(-136.0 + frac * 92.0)
            ca, sa = math.cos(ang), math.sin(ang)
            rx = rad * (0.94 + 0.05 * taper_lift)
            rz = rad * (0.88 + 0.04 * taper_lift)
            base_pt = p + right * (ca * rx) + up * (sa * rz)
            norm = (right * ca + up * sa).normalized()

            plen = base_len * taper_len
            pthk = base_thk * (0.15 + 0.85 * taper_lift)
            row_front.append(bm_belly.verts.new(base_pt - tang * (plen * 0.18) - norm * (base_thk * 0.35)))
            row_back.append(bm_belly.verts.new(base_pt + tang * (plen * 0.86) + norm * (pthk * 0.92 - (1.0 - taper_lift) * base_thk * 0.45)))
            row_back_in.append(bm_belly.verts.new(base_pt + tang * (plen * 0.82) - norm * (base_thk * 0.32)))

        j = rng.uniform(-0.022, 0.022)
        c_groove = col_lin(0.66 + j, 0.50 + j, 0.28)
        c_plate = col_lin(0.95 + j * 0.4, 0.89 + j * 0.4, 0.72)
        c_lip = col_lin(0.50, 0.34, 0.16)
        for k in range(u_segs):
            f1 = bm_belly.faces.new((row_front[k], row_front[k + 1], row_back[k + 1], row_back[k]))
            f1.smooth = True
            f1.loops[0][col_bl] = c_groove
            f1.loops[1][col_bl] = c_groove
            f1.loops[2][col_bl] = c_plate
            f1.loops[3][col_bl] = c_plate
            f2 = bm_belly.faces.new((row_back[k], row_back[k + 1], row_back_in[k + 1], row_back_in[k]))
            f2.smooth = True
            for lp in f2.loops:
                lp[col_bl] = c_lip

    bl_mesh = bpy.data.meshes.new("Dragon_Belly_Scutes")
    bm_belly.to_mesh(bl_mesh)
    bm_belly.free()
    bl_obj = bpy.data.objects.new("Dragon_Belly_Scutes", bl_mesh)
    bpy.context.collection.objects.link(bl_obj)

    return sc_obj, bl_obj


# =============================================================================
# 5. CRISP VERTICAL-PUPIL LUMINOUS EYES, SLEEK LIDS, FANGS, RINGED ANTLERS, WHISKERS & CLAWS
# =============================================================================
def build_head_and_keratin_features(head_mat, claw_mounts):
    objs = []

    bm_iris = bmesh.new()
    col_ir = bm_iris.loops.layers.color.new("Col")
    bm_cornea = bmesh.new()
    bm_lids = bmesh.new()
    col_lid = bm_lids.loops.layers.color.new("Col")

    for s in (-1.0, 1.0):
        eye_center_w = head_mat @ Vector((0.208, s * 0.114, 0.098))
        gaze_w = (head_mat.to_3x3() @ Vector((0.36, s * 0.90, 0.06)).normalized()).normalized()
        up_w = (head_mat.to_3x3() @ Vector((0.0, 0.0, 1.0))).normalized()
        side_w = up_w.cross(gaze_w).normalized()
        up_w = gaze_w.cross(side_w).normalized()

        eye_r = 0.043
        u_s, v_s = 24, 16
        verts_grid = []
        for iv in range(v_s + 1):
            phi = (iv / v_s) * math.pi
            row = []
            for iu in range(u_s):
                th = (iu / u_s) * math.tau
                sp, cp = math.sin(phi), math.cos(phi)
                local_dir = (gaze_w * cp + side_w * (sp * math.cos(th)) + up_w * (sp * math.sin(th))).normalized()
                row.append((bm_iris.verts.new(eye_center_w + local_dir * eye_r), local_dir))
            verts_grid.append(row)

        def iris_color(ldir):
            # Clean orthogonal eye-plane coordinates (ZERO UV-pole hourglass distortion!)
            cz = ldir.dot(gaze_w)
            px = ldir.dot(side_w)
            py = ldir.dot(up_w)
            rad = math.sqrt(px * px + py * py)
            if cz > 0.25:
                # Crisp noble vertical-ovoid dark pupil
                if (px / 0.17) ** 2 + (py / 0.33) ** 2 < 1.0:
                    return col_lin(0.012, 0.010, 0.010)
                if rad < 0.72:
                    ang = math.atan2(py, px)
                    fib = 0.06 * math.sin(ang * 20.0) + 0.04 * math.cos(ang * 11.0)
                    if rad > 0.62:
                        return col_lin(0.32, 0.09, 0.02)  # Rich dark amber-brown limbal ring
                    # Inner luminous gold fading smoothly to warm fiery amber near limbus
                    t_r = clamp((rad - 0.22) / 0.42, 0.0, 1.0)
                    return col_lin(
                        1.0,
                        clamp(0.84 - 0.34 * t_r + fib, 0.0, 0.98),
                        clamp(0.24 - 0.18 * t_r + fib * 0.3, 0.0, 0.60),
                    )
            return col_lin(0.92, 0.80, 0.56)

        for iv in range(v_s):
            for iu in range(u_s):
                iun = (iu + 1) % u_s
                v00, d00 = verts_grid[iv][iu]
                v01, d01 = verts_grid[iv][iun]
                v11, d11 = verts_grid[iv + 1][iun]
                v10, d10 = verts_grid[iv + 1][iu]
                f = bm_iris.faces.new((v00, v01, v11, v10))
                f.smooth = True
                f.loops[0][col_ir] = iris_color(d00)
                f.loops[1][col_ir] = iris_color(d01)
                f.loops[2][col_ir] = iris_color(d11)
                f.loops[3][col_ir] = iris_color(d10)

        add_ellipsoid(bm_cornea, eye_center_w + gaze_w * 0.004, (eye_r * 1.04, eye_r * 1.04, eye_r * 1.04), u_seg=14, v_seg=10)

        for is_upper in (True, False):
            lid_pts, lid_r = [], []
            for k in range(11):
                u = (k / 10.0) * 2.0 - 1.0
                ang_h = u * 0.98
                elev = (0.64 * (1.0 - 0.68 * u * u) + 0.08 * u) if is_upper else (-0.56 * (1.0 - 0.70 * u * u) - 0.04 * u)
                pt = eye_center_w + gaze_w * (eye_r * 0.94 * math.cos(ang_h)) + side_w * (eye_r * 1.06 * math.sin(ang_h)) + up_w * (eye_r * 1.06 * elev)
                lid_pts.append(pt)
                lid_r.append(0.0068 * (1.0 - 0.42 * u * u))
            add_sculpt_tube(bm_lids, lid_pts, lid_r, rings=8)

    for f in bm_lids.faces:
        f.smooth = True
        for lp in f.loops:
            lp[col_lid] = col_lin(0.32, 0.16, 0.05)

    for name, bm_cur in [("Dragon_Eyes_Iris", bm_iris), ("Dragon_Eyes_Cornea", bm_cornea), ("Dragon_Eyelids", bm_lids)]:
        m = bpy.data.meshes.new(name)
        bm_cur.to_mesh(m)
        bm_cur.free()
        o = bpy.data.objects.new(name, m)
        bpy.context.collection.objects.link(o)
        objs.append(o)

    # Fangs, restrained teeth & inner tongue
    bm_teeth = bmesh.new()
    col_th = bm_teeth.loops.layers.color.new("Col")
    for s in (-1.0, 1.0):
        add_sculpt_tube(
            bm_teeth,
            [head_mat @ Vector((0.62, s * 0.048, 0.016)), head_mat @ Vector((0.626, s * 0.050, -0.022)), head_mat @ Vector((0.614, s * 0.047, -0.062)), head_mat @ Vector((0.598, s * 0.044, -0.088))],
            [0.014, 0.011, 0.006, 0.0014],
            rings=8,
        )
        add_sculpt_tube(
            bm_teeth,
            [head_mat @ Vector((0.555, s * 0.036, -0.128)), head_mat @ Vector((0.562, s * 0.038, -0.100)), head_mat @ Vector((0.556, s * 0.036, -0.074)), head_mat @ Vector((0.546, s * 0.034, -0.056))],
            [0.012, 0.009, 0.005, 0.0014],
            rings=8,
        )
        for idx, (tx, tz_u, tz_l, th) in enumerate([(0.70, 0.018, -0.122, 0.026), (0.52, 0.008, -0.116, 0.028), (0.43, 0.004, -0.106, 0.024), (0.34, -0.002, -0.094, 0.020)]):
            pu0 = head_mat @ Vector((tx, s * (0.044 + idx * 0.006), tz_u))
            pu1 = head_mat @ Vector((tx - 0.008, s * (0.042 + idx * 0.006), tz_u - th))
            add_sculpt_tube(bm_teeth, [pu0, pu0.lerp(pu1, 0.55), pu1], [0.008, 0.0055, 0.0012], rings=6)
            pl0 = head_mat @ Vector((tx - 0.03, s * (0.034 + idx * 0.005), tz_l))
            pl1 = head_mat @ Vector((tx - 0.034, s * (0.032 + idx * 0.005), tz_l + th * 0.85))
            add_sculpt_tube(bm_teeth, [pl0, pl0.lerp(pl1, 0.55), pl1], [0.007, 0.0048, 0.0012], rings=6)

    for f in bm_teeth.faces:
        f.smooth = True
        for lp in f.loops:
            lp[col_th] = col_lin(0.96, 0.92, 0.82)
    m_th = bpy.data.meshes.new("Dragon_Fangs_Teeth")
    bm_teeth.to_mesh(m_th)
    bm_teeth.free()
    o_th = bpy.data.objects.new("Dragon_Fangs_Teeth", m_th)
    bpy.context.collection.objects.link(o_th)
    objs.append(o_th)

    bm_tng = bmesh.new()
    add_sculpt_tube(
        bm_tng,
        [head_mat @ Vector((0.18, 0.0, -0.068)), head_mat @ Vector((0.35, 0.0, -0.088)), head_mat @ Vector((0.50, 0.0, -0.102)), head_mat @ Vector((0.60, 0.0, -0.104))],
        [0.042, 0.034, 0.026, 0.012],
        rings=10,
        aspect_z=0.45,
    )
    m_tng = bpy.data.meshes.new("Dragon_Tongue")
    bm_tng.to_mesh(m_tng)
    bm_tng.free()
    m_tng.polygons.foreach_set("use_smooth", [True] * len(m_tng.polygons))
    o_tng = bpy.data.objects.new("Dragon_Tongue", m_tng)
    bpy.context.collection.objects.link(o_tng)
    objs.append(o_tng)

    # Ringed forked keratin antlers + talons
    bm_horn = bmesh.new()
    col_hn = bm_horn.loops.layers.color.new("Col")

    def add_ringed_antler(ctrl_pts, r_base, r_tip, n_samples=26, col_root=None, col_tip=None):
        pts = [catmull_rom(ctrl_pts, k / (n_samples - 1)) for k in range(n_samples)]
        radii = [
            (r_base * ((1.0 - k / (n_samples - 1)) ** 0.76) + r_tip * (k / (n_samples - 1)))
            * (1.0 + 0.075 * math.sin((k / (n_samples - 1)) * math.pi * 18.0) * (1.0 - 0.72 * k / (n_samples - 1)))
            for k in range(n_samples)
        ]
        before_faces = set(bm_horn.faces)
        add_sculpt_tube(bm_horn, pts, radii, rings=10)
        for f in bm_horn.faces:
            if f in before_faces:
                continue
            f.smooth = True
            for lp in f.loops:
                g = clamp((lp.vert.co - pts[0]).length / max(0.05, (pts[-1] - pts[0]).length), 0.0, 1.0)
                lp[col_hn] = (
                    col_root[0] * (1 - g) + col_tip[0] * g,
                    col_root[1] * (1 - g) + col_tip[1] * g,
                    col_root[2] * (1 - g) + col_tip[2] * g,
                    1.0,
                )

    c_horn_r = col_lin(0.76, 0.14, 0.10)
    c_horn_t = col_lin(0.92, 0.76, 0.46)
    for s in (-1.0, 1.0):
        main_ant = [
            head_mat @ Vector((0.04, s * 0.090, 0.168)),
            head_mat @ Vector((-0.14, s * 0.145, 0.305)),
            head_mat @ Vector((-0.40, s * 0.195, 0.435)),
            head_mat @ Vector((-0.72, s * 0.215, 0.555)),
            head_mat @ Vector((-1.00, s * 0.175, 0.675)),
        ]
        add_ringed_antler(main_ant, 0.042, 0.006, 30, c_horn_r, c_horn_t)
        tine1 = [
            head_mat @ Vector((-0.24, s * 0.165, 0.352)),
            head_mat @ Vector((-0.20, s * 0.220, 0.495)),
            head_mat @ Vector((-0.12, s * 0.235, 0.615)),
        ]
        add_ringed_antler(tine1, 0.025, 0.005, 16, c_horn_r, c_horn_t)
        tine2 = [
            head_mat @ Vector((-0.58, s * 0.205, 0.502)),
            head_mat @ Vector((-0.66, s * 0.250, 0.625)),
            head_mat @ Vector((-0.72, s * 0.245, 0.735)),
        ]
        add_ringed_antler(tine2, 0.021, 0.0045, 16, c_horn_r, c_horn_t)

    c_claw_r = col_lin(0.86, 0.74, 0.48)
    c_claw_t = col_lin(0.16, 0.10, 0.06)
    for tip_pos, d_dir, up_f, r_c in claw_mounts:
        c_pts = [
            tip_pos - d_dir * 0.015,
            tip_pos + d_dir * 0.028 + up_f * 0.005,
            tip_pos + d_dir * 0.064 - up_f * 0.018,
            tip_pos + d_dir * 0.088 - up_f * 0.056,
        ]
        add_ringed_antler(c_pts, r_c * 0.98, 0.0018, 10, c_claw_r, c_claw_t)

    m_hn = bpy.data.meshes.new("Dragon_Antlers_Claws")
    bm_horn.to_mesh(m_hn)
    bm_horn.free()
    o_hn = bpy.data.objects.new("Dragon_Antlers_Claws", m_hn)
    bpy.context.collection.objects.link(o_hn)
    objs.append(o_hn)

    # Calligraphic whiskers
    bm_wh = bmesh.new()
    col_wh = bm_wh.loops.layers.color.new("Col")
    c_wr, c_wm, c_wt = col_lin(0.90, 0.72, 0.34), col_lin(0.96, 0.84, 0.52), col_lin(0.99, 0.94, 0.80)
    for s in (-1.0, 1.0):
        w_ctrl = [
            head_mat @ Vector((0.63, s * 0.072, 0.048)),
            head_mat @ Vector((0.80, s * 0.175, 0.010)),
            head_mat @ Vector((0.94, s * 0.255, 0.135)),
            head_mat @ Vector((0.76, s * 0.320, 0.310)),
            head_mat @ Vector((0.46, s * 0.355, 0.415)),
        ]
        add_silk_ribbon_lock(bm_wh, w_ctrl, 0.012, 0.0085, thick_ratio=0.88, segs=30, col_layer=col_wh, c_root=c_wr, c_mid=c_wm, c_tip=c_wt)

        w2_ctrl = [
            head_mat @ Vector((0.57, s * 0.070, 0.024)),
            head_mat @ Vector((0.66, s * 0.145, -0.080)),
            head_mat @ Vector((0.50, s * 0.225, -0.170)),
            head_mat @ Vector((0.24, s * 0.260, -0.135)),
        ]
        add_silk_ribbon_lock(bm_wh, w2_ctrl, 0.008, 0.0055, thick_ratio=0.88, segs=22, col_layer=col_wh, c_root=c_wr, c_mid=c_wm, c_tip=c_wt)

    m_wh = bpy.data.meshes.new("Dragon_Whiskers")
    bm_wh.to_mesh(m_wh)
    bm_wh.free()
    o_wh = bpy.data.objects.new("Dragon_Whiskers", m_wh)
    bpy.context.collection.objects.link(o_wh)
    objs.append(o_wh)

    return objs


# =============================================================================
# 6. REFINED PAINTERLY SILK MANE, COHESIVE SWEPT CHIN BEARD, FULL DORSAL CREST & CALLIGRAPHIC TAIL PLUME!
# =============================================================================
def build_lush_groomed_mane_and_plume(head_mat, elbow_tuft_mounts):
    rng = random.Random(202709)
    bm = bmesh.new()
    col_l = bm.loops.layers.color.new("Col")

    c_iv_r, c_iv_m, c_iv_t = col_lin(0.88, 0.80, 0.66), col_lin(0.97, 0.94, 0.86), col_lin(1.00, 0.98, 0.93)
    c_cr_r, c_cr_m, c_cr_t = col_lin(0.60, 0.07, 0.06), col_lin(0.86, 0.22, 0.10), col_lin(0.98, 0.56, 0.18)
    c_gd_r, c_gd_m, c_gd_t = col_lin(0.78, 0.36, 0.08), col_lin(0.94, 0.68, 0.22), col_lin(0.99, 0.88, 0.52)

    def spawn_clump(master_pts, sub_count, w_root, w_mid, spread, c_r, c_m, c_t, segs=18):
        """Spawns varied fine-over-broad painterly silk strands sharing one fluid S-wave curve!"""
        for si in range(sub_count):
            off_dir = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized()
            # Vary lock length organically (0.68..1.08) so silhouette ends in natural feathered wisps!
            len_mul = 0.70 + 0.38 * (si / max(1, sub_count - 1)) * rng.uniform(0.88, 1.08)
            pts = []
            for idx, mp in enumerate(master_pts):
                f = idx / (len(master_pts) - 1)
                scaled_mp = master_pts[0].lerp(mp, len_mul) if idx > 0 else mp
                splay = spread * (0.14 + 0.86 * (f ** 1.30))
                curl = Vector((0.0, math.sin(f * 3.6 + si * 1.1) * spread * 0.36, math.cos(f * 3.1 + si) * spread * 0.24))
                pts.append(scaled_mp + off_dir * splay + curl)
            # Mix broad inner wave locks with ultra-fine wispy outer silk highlights!
            is_wisp = (si % 2 == 1)
            w_scale = rng.uniform(0.45, 0.72) if is_wisp else rng.uniform(0.85, 1.25)
            add_silk_ribbon_lock(
                bm, pts, w_root * w_scale, w_mid * w_scale, thick_ratio=0.22,
                twist=rng.uniform(-1.0, 1.0), segs=segs, col_layer=col_l, c_root=c_r, c_mid=c_m, c_tip=c_t,
            )

    # 1. ROYAL SWEPT-BACK MANE (roots tucked naturally BEHIND cheek crest plates & brow crest!)
    ivory_seeds = [
        (Vector((0.02, 0.130, 0.132)), 1.0, 0.18, 1.05),
        (Vector((0.02, -0.130, 0.132)), -1.0, 0.18, 1.05),
        (Vector((-0.02, 0.148, 0.082)), 1.0, 0.05, 1.16),
        (Vector((-0.02, -0.148, 0.082)), -1.0, 0.05, 1.16),
        (Vector((-0.05, 0.152, 0.018)), 1.0, -0.10, 1.10),
        (Vector((-0.05, -0.152, 0.018)), -1.0, -0.10, 1.10),
        (Vector((-0.08, 0.142, -0.042)), 1.0, -0.22, 0.96),
        (Vector((-0.08, -0.142, -0.042)), -1.0, -0.22, 0.96),
        (Vector((0.00, 0.062, 0.165)), 0.4, 0.25, 1.02),
        (Vector((0.00, -0.062, 0.165)), -0.4, 0.25, 1.02),
        (Vector((-0.10, 0.115, 0.138)), 0.8, 0.10, 1.12),
        (Vector((-0.10, -0.115, 0.138)), -0.8, 0.10, 1.12),
    ]
    for lroot, sb, lb, ls in ivory_seeds:
        p0 = head_mat @ lroot
        p1 = p0 + Vector((-0.26, sb * 0.08, 0.09 + lb * 0.15)) * ls
        p2 = p0 + Vector((-0.58, sb * 0.14, 0.15 + lb * 0.22)) * ls
        p3 = p0 + Vector((-0.88, sb * 0.10, 0.03 + lb * 0.16)) * ls
        p4 = p0 + Vector((-1.12, sb * 0.04, 0.14 + lb * 0.20)) * ls
        spawn_clump([p0, p1, p2, p3, p4], sub_count=7, w_root=0.024, w_mid=0.030, spread=0.052, c_r=c_iv_r, c_m=c_iv_m, c_t=c_iv_t, segs=18)

    crimson_seeds = [
        (Vector((-0.02, 0.0, 0.170)), 0.0, 0.28, 1.24),
        (Vector((-0.09, 0.07, 0.162)), 0.5, 0.22, 1.20),
        (Vector((-0.09, -0.07, 0.162)), -0.5, 0.22, 1.20),
        (Vector((-0.15, 0.11, 0.138)), 0.7, 0.12, 1.14),
        (Vector((-0.15, -0.11, 0.138)), -0.7, 0.12, 1.14),
        (Vector((-0.13, 0.0, 0.164)), 0.0, 0.34, 1.28),
        (Vector((-0.19, 0.05, 0.152)), 0.3, 0.24, 1.18),
        (Vector((-0.19, -0.05, 0.152)), -0.3, 0.24, 1.18),
    ]
    for lroot, sb, lb, ls in crimson_seeds:
        p0 = head_mat @ lroot
        p1 = p0 + Vector((-0.28, sb * 0.07, 0.15 + lb * 0.14)) * ls
        p2 = p0 + Vector((-0.64, sb * 0.12, 0.21 + lb * 0.18)) * ls
        p3 = p0 + Vector((-0.96, sb * 0.08, 0.09 + lb * 0.13)) * ls
        p4 = p0 + Vector((-1.20, sb * 0.02, 0.19 + lb * 0.17)) * ls
        spawn_clump([p0, p1, p2, p3, p4], sub_count=7, w_root=0.026, w_mid=0.034, spread=0.058, c_r=c_cr_r, c_m=c_cr_m, c_t=c_cr_t, segs=18)

    # 2. COHESIVE SWEPT POINTED CHIN BEARD (Unified curving ivory-gold tuft, ZERO spaghetti gaps! Ref 04!)
    beard_tip_target = head_mat @ Vector((0.46, 0.0, -0.44))
    beard_anchors = [
        (Vector((0.66, 0.0, -0.146)), 1.05),
        (Vector((0.61, 0.024, -0.146)), 0.98),
        (Vector((0.61, -0.024, -0.146)), 0.98),
        (Vector((0.54, 0.032, -0.144)), 0.92),
        (Vector((0.54, -0.032, -0.144)), 0.92),
        (Vector((0.46, 0.036, -0.138)), 0.84),
        (Vector((0.46, -0.036, -0.138)), 0.84),
        (Vector((0.38, 0.038, -0.130)), 0.74),
        (Vector((0.38, -0.038, -0.130)), 0.74),
    ]
    for lb_pt, ls in beard_anchors:
        p0 = head_mat @ lb_pt
        # All beard strands converge smoothly together toward a graceful backward-swept pointed beard tip!
        p1 = p0.lerp(beard_tip_target, 0.34) + Vector((0.03, 0.0, -0.02))
        p2 = p0.lerp(beard_tip_target, 0.70) + Vector((-0.02, 0.0, -0.02))
        p3 = p0.lerp(beard_tip_target, ls) + Vector((-0.07, 0.0, 0.01))
        spawn_clump([p0, p1, p2, p3], sub_count=4, w_root=0.016, w_mid=0.020, spread=0.014, c_r=c_iv_r, c_m=c_iv_m, c_t=c_gd_t, segs=12)

    # 3. CONTINUOUS HUGGING DORSAL FLAME CREST along entire arched spine (48 layered flame-wave tufts!)
    n_crest = 48
    for i in range(n_crest):
        t = 0.04 + (i / (n_crest - 1)) * 0.87
        p, tang, right, up = eval_spine_frame(t)
        rad = eval_body_radius(t)
        size_env = 1.12 * math.exp(-t * 1.35) + 0.38
        p0 = p + up * (rad * 0.96)
        L = 0.36 * size_env
        p1 = p0 + tang * (L * 0.34) + up * (L * 0.30)
        p2 = p0 + tang * (L * 0.76) + up * (L * 0.40)
        p3 = p0 + tang * (L * 1.12) + up * (L * 0.62)
        pick = i % 4
        cr, cm, ct = (c_iv_r, c_iv_m, c_iv_t) if pick == 0 else ((c_cr_r, c_cr_m, c_cr_t) if pick in (1, 2) else (c_gd_r, c_gd_m, c_gd_t))
        spawn_clump([p0, p1, p2, p3], sub_count=3, w_root=0.022 * size_env, w_mid=0.025 * size_env, spread=0.022 * size_env, c_r=cr, c_m=cm, c_t=ct, segs=12)

    # 4. Elbow & Hock Flame Tufts
    for p_el, dir_t, side in elbow_tuft_mounts:
        d = dir_t.normalized()
        p1 = p_el + d * 0.13 + Vector((0.0, 0.0, 0.03))
        p2 = p_el + d * 0.25 + Vector((0.0, 0.0, 0.08))
        p3 = p_el + d * 0.34 + Vector((0.0, 0.0, 0.16))
        spawn_clump([p_el, p1, p2, p3], sub_count=4, w_root=0.017, w_mid=0.019, spread=0.024, c_r=c_cr_r, c_m=c_cr_m, c_t=c_gd_t, segs=12)

    # 5. GRACEFUL CALLIGRAPHIC S-CURLED TAIL FLAME PLUME (compact, sculpted flame curve — Ref 04!)
    for ic in range(15):
        frac = ic / 14.0
        t_att = 0.90 + frac * 0.095
        pt, tt, rt, ut = eval_spine_frame(t_att)
        ang = (ic * 2.39996) % math.tau
        rad_t = eval_body_radius(t_att)
        p0 = pt + (rt * math.cos(ang) + ut * math.sin(ang)) * (rad_t * 0.70)
        splay_v = (rt * math.cos(ang) + ut * math.sin(ang)) * 0.08
        # Compact expressive S-flame plume (28% shorter, curling back-left then licking upward like calligraphy!)
        L = 0.26 + 0.32 * frac
        p1 = p0 + tt * (L * 0.35) + Vector((0.12, 0.0, 0.16)) * L + splay_v * 0.5
        p2 = p0 + tt * (L * 0.62) + Vector((-0.08, 0.0, 0.42)) * L + splay_v * 1.0
        p3 = p0 + tt * (L * 0.85) + Vector((0.16, 0.0, 0.68)) * L + splay_v * 0.7
        pick = ic % 4
        cr, cm, ct = (c_cr_r, c_cr_m, c_cr_t) if pick in (0, 1) else ((c_gd_r, c_gd_m, c_gd_t) if pick == 2 else (c_iv_r, c_iv_m, c_iv_t))
        spawn_clump([p0, p1, p2, p3], sub_count=4, w_root=0.022, w_mid=0.028, spread=0.036, c_r=cr, c_m=cm, c_t=ct, segs=16)

    m_mane = bpy.data.meshes.new("Dragon_Mane_Plume")
    bm.to_mesh(m_mane)
    bm.free()
    o_mane = bpy.data.objects.new("Dragon_Mane_Plume", m_mane)
    bpy.context.collection.objects.link(o_mane)
    return o_mane


# =============================================================================
# 7. BIOLOGICAL NON-METALLIC KERATIN PBR MATERIALS (Metallic = 0.0!)
# =============================================================================
def make_organic_material(name, roughness=0.46, coat=0.0, coat_rough=0.30, sss=0.0, bump_scale=28.0, bump_str=0.14, ao_dark=0.48, emit_str=0.0, use_vcol=True, base_rgba=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if "Subsurface Weight" in bsdf.inputs and sss > 0.0:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        bsdf.inputs["Subsurface Scale"].default_value = 0.024
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if use_vcol:
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Col"
        base_out = vcol.outputs["Color"]
    else:
        rgb = nt.nodes.new("ShaderNodeRGB")
        rgb.outputs[0].default_value = base_rgba or col_lin(0.75, 0.50, 0.18)
        base_out = rgb.outputs[0]

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 0.14
    nt.links.new(base_out, ao.inputs["Color"])

    ao_pow = nt.nodes.new("ShaderNodeMath")
    ao_pow.operation = "POWER"
    ao_pow.inputs[1].default_value = 1.60
    nt.links.new(ao.outputs["AO"], ao_pow.inputs[0])

    cavity_tint = nt.nodes.new("ShaderNodeMix")
    cavity_tint.data_type = "RGBA"
    cavity_tint.blend_type = "MULTIPLY"
    cavity_tint.inputs["Factor"].default_value = ao_dark
    cavity_tint.inputs[7].default_value = col_lin(0.28, 0.12, 0.05)
    nt.links.new(base_out, cavity_tint.inputs[6])

    final_col = nt.nodes.new("ShaderNodeMix")
    final_col.data_type = "RGBA"
    nt.links.new(ao_pow.outputs["Value"], final_col.inputs["Factor"])
    nt.links.new(cavity_tint.outputs[2], final_col.inputs[6])
    nt.links.new(base_out, final_col.inputs[7])
    nt.links.new(final_col.outputs[2], bsdf.inputs["Base Color"])

    if emit_str > 0.0 and "Emission Color" in bsdf.inputs:
        nt.links.new(base_out, bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emit_str

    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = bump_scale
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Roughness"].default_value = 0.62
    nt.links.new(texcoord.outputs["Object"], noise.inputs["Vector"])

    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["From Min"].default_value = 0.25
    rmap.inputs["From Max"].default_value = 0.75
    rmap.inputs["To Min"].default_value = clamp(roughness - 0.10, 0.18, 0.85)
    rmap.inputs["To Max"].default_value = clamp(roughness + 0.12, 0.25, 0.92)
    nt.links.new(noise.outputs["Fac"], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])

    if bump_str > 0.0:
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_str
        bump.inputs["Distance"].default_value = 0.008
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_cornea_material():
    mat = bpy.data.materials.new("Mat_Dragon_Cornea")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.03
    bsdf.inputs["IOR"].default_value = 1.45
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = 0.96
    bsdf.inputs["Alpha"].default_value = 0.18
    return mat


def assign_materials(parts):
    m_hide = make_organic_material("Mat_Dragon_Hide", roughness=0.62, coat=0.05, bump_scale=42.0, bump_str=0.22, ao_dark=0.54)
    m_scales = make_organic_material("Mat_Dragon_Scale_Keratin", roughness=0.40, coat=0.20, coat_rough=0.28, bump_scale=44.0, bump_str=0.14, ao_dark=0.52)
    m_belly = make_organic_material("Mat_Dragon_Belly_Scutes", roughness=0.50, coat=0.08, bump_scale=24.0, bump_str=0.12, ao_dark=0.50)
    m_horn = make_organic_material("Mat_Dragon_Horn_Keratin", roughness=0.38, coat=0.16, bump_scale=30.0, bump_str=0.18, ao_dark=0.44)
    m_mane = make_organic_material("Mat_Dragon_Mane_Silk", roughness=0.46, coat=0.06, sss=0.22, bump_scale=52.0, bump_str=0.09, ao_dark=0.40)
    m_teeth = make_organic_material("Mat_Dragon_Ivory_Teeth", roughness=0.28, coat=0.24, bump_scale=20.0, bump_str=0.04, ao_dark=0.35)
    m_tongue = make_organic_material("Mat_Dragon_Tongue", roughness=0.32, coat=0.35, sss=0.25, bump_scale=30.0, bump_str=0.10, ao_dark=0.40, use_vcol=False, base_rgba=col_lin(0.64, 0.14, 0.16))
    m_iris = make_organic_material("Mat_Dragon_Eye_Iris", roughness=0.14, coat=0.40, bump_scale=60.0, bump_str=0.04, ao_dark=0.12, emit_str=0.26)
    m_cornea = make_cornea_material()

    mapping = {
        "Dragon_Body_Sculpt": m_hide,
        "Dragon_Scales_3D": m_scales,
        "Dragon_Belly_Scutes": m_belly,
        "Dragon_Antlers_Claws": m_horn,
        "Dragon_Mane_Plume": m_mane,
        "Dragon_Whiskers": m_mane,
        "Dragon_Fangs_Teeth": m_teeth,
        "Dragon_Tongue": m_tongue,
        "Dragon_Eyes_Iris": m_iris,
        "Dragon_Eyes_Cornea": m_cornea,
        "Dragon_Eyelids": m_hide,
    }
    for obj in parts:
        mat = mapping.get(obj.name, m_scales)
        obj.data.materials.clear()
        obj.data.materials.append(mat)


# =============================================================================
# 8. STUDIO LIGHTING & CYCLES RENDERING (Rich Imperial Burgundy & Neutral Gray Studio)
# =============================================================================
def setup_cycles_scene(samples=28, bg_mode="burgundy"):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 4

    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.08

    world = bpy.data.worlds.new("DragonStudioWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    if bg_mode == "neutral":
        bg.inputs["Color"].default_value = col_lin(0.24, 0.24, 0.25)
        bg.inputs["Strength"].default_value = 0.65
        scene.render.film_transparent = False
    elif bg_mode == "transparent":
        bg.inputs["Color"].default_value = col_lin(0.24, 0.036, 0.040)
        bg.inputs["Strength"].default_value = 0.45
        scene.render.film_transparent = True
    else:
        # Rich imperial burgundy studio lacquer (readable crimson warmth matching Ref 04/13, zero bloom!)
        bg.inputs["Color"].default_value = col_lin(0.32, 0.044, 0.050)
        bg.inputs["Strength"].default_value = 0.62
        scene.render.film_transparent = False
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    for obj in list(bpy.data.objects):
        if obj.type == "LIGHT":
            bpy.data.objects.remove(obj, do_unlink=True)

    def add_area_light(name, loc, target, energy, size, color_srgb):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy
        ld.size = size
        ld.color = col_lin(*color_srgb)[:3]
        lo = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).normalized().to_track_quat("-Z", "Y").to_euler()
        return lo

    add_area_light("KeyLight", (3.8, -4.5, 4.0), (0.0, 0.0, 0.20), energy=550.0, size=2.5, color_srgb=(1.0, 0.94, 0.82))
    add_area_light("FillLight", (-4.4, -3.8, 1.5), (0.0, 0.0, 0.10), energy=160.0, size=3.8, color_srgb=(0.98, 0.86, 0.72))
    add_area_light("RimLight", (-0.8, 4.4, 3.4), (0.0, 0.0, 0.25), energy=430.0, size=3.0, color_srgb=(1.0, 0.90, 0.68))
    add_area_light("BounceLight", (0.5, -2.8, -2.6), (0.0, 0.0, -0.1), energy=115.0, size=3.4, color_srgb=(0.98, 0.86, 0.66))


def render_camera(name, loc, target, lens, res_x, res_y, out_path):
    cam_data = bpy.data.cameras.new(name)
    cam_data.lens = lens
    cam_data.clip_start = 0.05
    cam_data.clip_end = 100.0
    cam_obj = bpy.data.objects.new(name, cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = Vector(loc)
    cam_obj.rotation_euler = (Vector(target) - Vector(loc)).normalized().to_track_quat("-Z", "Y").to_euler()

    scene = bpy.context.scene
    scene.camera = cam_obj
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if scene.render.film_transparent else "RGB"
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam_obj, do_unlink=True)


def main():
    t0 = time.time()
    args = parse_args()
    out_dir = os.path.abspath(args.out)
    os.makedirs(out_dir, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    root = bpy.data.objects.new("VietnameseDragon_V24_Root", None)
    bpy.context.collection.objects.link(root)

    head_mat = head_world_matrix()
    print("[DRAGON-01] Building refined anatomical head + double-S body + 4 muscular limbs...")
    head_clay = build_sculpted_head_clay()
    body_clay, claw_mounts, limb_scale_paths, toe_scale_paths, elbow_tuft_mounts = build_body_and_limbs_clay()

    voxel_sz = 0.016 if args.stage == "final" else 0.019
    body_sculpt = fuse_head_and_body_voxel_remesh(head_clay, body_clay, head_mat, voxel_size=voxel_sz)

    print("[DRAGON-01] Wrapping tight facial scale armor, body/limb/toe 3D scales & tapered ivory belly scutes...")
    scales_obj, belly_obj = build_3d_scales_and_belly(head_mat, body_sculpt, limb_scale_paths, toe_scale_paths)

    print("[DRAGON-01] Building crisp vertical-pupil eyes, sleek eyelids, fangs, ringed antlers, talons & whiskers...")
    feat_objs = build_head_and_keratin_features(head_mat, claw_mounts)

    print("[DRAGON-01] Grooming painterly silk-wave ivory/crimson mane, cohesive chin beard & calligraphic tail plume...")
    mane_obj = build_lush_groomed_mane_and_plume(head_mat, elbow_tuft_mounts)

    all_parts = [body_sculpt, scales_obj, belly_obj, mane_obj] + feat_objs
    for o in all_parts:
        o.parent = root

    assign_materials(all_parts)

    total_verts = sum(len(o.data.vertices) for o in all_parts)
    total_polys = sum(len(o.data.polygons) for o in all_parts)
    total_tris = sum(sum(max(1, len(p.vertices) - 2) for p in o.data.polygons) for o in all_parts)
    print(f"[DRAGON-01] Geometry built in {time.time() - t0:.2f}s: {len(all_parts)} meshes, {total_verts} verts, {total_polys} polys, {total_tris} tris")

    # Generous uncropped framing for head portrait & full Hero silhouette!
    head_center = head_mat @ Vector((0.30, 0.0, 0.06))
    head_cam_loc = head_center + Vector((0.38, -2.28, 0.16))
    head_cam_tgt = head_center + Vector((-0.02, 0.0, 0.06))

    full_cam_loc = (-0.06, -7.40, 0.40)
    full_cam_tgt = (-0.12, 0.0, 0.24)

    if args.stage == "proof":
        samples = args.samples or 16
        setup_cycles_scene(samples=samples, bg_mode="burgundy")
        render_camera("CamFull", full_cam_loc, full_cam_tgt, 46.0, 960, 600, os.path.join(out_dir, "proof_full_burgundy.png"))
        render_camera("CamHead", head_cam_loc, head_cam_tgt, 60.0, 800, 600, os.path.join(out_dir, "proof_head.png"))
        render_camera("CamDetail", Vector((0.34, -2.55, -0.24)), Vector((0.20, -0.18, -0.32)), 58.0, 800, 600, os.path.join(out_dir, "proof_material_leg.png"))
        setup_cycles_scene(samples=samples, bg_mode="neutral")
        render_camera("CamNeutralSide", full_cam_loc, full_cam_tgt, 46.0, 800, 500, os.path.join(out_dir, "proof_neutral_side.png"))
    else:
        samples = args.samples or 28
        cand_dir = os.path.join(out_dir, "candidate")
        os.makedirs(cand_dir, exist_ok=True)

        if args.stage == "final":
            # 1. Burgundy Hero full-body (1600x1000), Head closeup (1280x960), Material/Belly/Leg closeup (1280x960)
            setup_cycles_scene(samples=samples, bg_mode="burgundy")
            render_camera("CamFullHero", full_cam_loc, full_cam_tgt, 46.0, 1600, 1000, os.path.join(out_dir, "_raw_full_hero.png"))
            render_camera("CamHeadClose", head_cam_loc, head_cam_tgt, 60.0, 1280, 960, os.path.join(out_dir, "_raw_head_detail.png"))
            render_camera("CamMatClose", Vector((0.34, -2.60, -0.24)), Vector((0.18, -0.18, -0.32)), 58.0, 1280, 960, os.path.join(out_dir, "_raw_material_detail.png"))

            # 2. Neutral studio multi-angle turnaround (Front 3/4, Side Profile, Back 3/4 from SAME 3D model!)
            setup_cycles_scene(samples=max(20, samples - 6), bg_mode="neutral")
            render_camera("CamNeuFront", (4.10, -5.20, 0.72), (0.05, 0.0, 0.24), 46.0, 800, 640, os.path.join(out_dir, "_raw_neu_front34.png"))
            render_camera("CamNeuSide", full_cam_loc, full_cam_tgt, 46.0, 960, 640, os.path.join(out_dir, "_raw_neu_side.png"))
            render_camera("CamNeuBack", (-3.90, 5.20, 0.85), (-0.18, 0.0, 0.24), 46.0, 800, 640, os.path.join(out_dir, "_raw_neu_back34.png"))

            # 3. Clean full-res transparent alpha candidate render (1600x1000)
            setup_cycles_scene(samples=samples, bg_mode="transparent")
            render_camera("CamAlpha", full_cam_loc, full_cam_tgt, 46.0, 1600, 1000, os.path.join(cand_dir, "_raw_transparent.png"))

        # 4. Prepare glTF-portable PBR materials (direct VertexColor 'Col' -> Base Color so COLOR_0 exports cleanly!)
        for o in all_parts:
            o.data.validate(verbose=False)
            for mat in o.data.materials:
                if not mat or not mat.use_nodes or mat.name in ("Mat_Dragon_Cornea", "Mat_Dragon_Tongue"):
                    continue
                nt = mat.node_tree
                bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
                vcol = next((n for n in nt.nodes if n.type == "VERTEX_COLOR"), None)
                if bsdf and vcol:
                    for lnk in list(bsdf.inputs["Base Color"].links):
                        nt.links.remove(lnk)
                    nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
                    for lnk in list(bsdf.inputs["Roughness"].links):
                        nt.links.remove(lnk)
                    bsdf.inputs["Roughness"].default_value = 0.44 if "Scale" in mat.name else (0.50 if "Belly" in mat.name else 0.48)
                    for lnk in list(bsdf.inputs["Normal"].links):
                        nt.links.remove(lnk)

        # Export standalone candidate GLB + strict Blender round-trip validation!
        glb_path = os.path.join(cand_dir, "vietnamese-dragon-candidate.glb")
        bpy.ops.object.select_all(action="DESELECT")
        root.select_set(True)
        for o in all_parts:
            o.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=glb_path,
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_normals=True,
            export_attributes=True,
            export_materials="EXPORT",
            export_draco_mesh_compression_enable=False,
        )
        glb_bytes = os.path.getsize(glb_path)

        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=glb_path)
        imp_meshes = [o for o in bpy.data.objects if o.type == "MESH"]
        imp_verts = sum(len(o.data.vertices) for o in imp_meshes)
        imp_tris = sum(sum(max(1, len(p.vertices) - 2) for p in o.data.polygons) for o in imp_meshes)
        imp_mats = len(bpy.data.materials)
        imp_vcol_meshes = sum(1 for o in imp_meshes if len(o.data.color_attributes) > 0)

        meta = {
            "stage": args.stage,
            "build_seconds": round(time.time() - t0, 2),
            "mesh_count": len(all_parts),
            "vertices": total_verts,
            "polygons": total_polys,
            "triangles": total_tris,
            "glb_path": glb_path,
            "glb_bytes": glb_bytes,
            "roundtrip": {
                "ok": len(imp_meshes) > 0 and imp_tris > 0 and imp_vcol_meshes >= 8,
                "meshes": len(imp_meshes),
                "meshesWithVertexColors": imp_vcol_meshes,
                "vertices": imp_verts,
                "triangles": imp_tris,
                "materials": imp_mats,
            },
        }
        with open(os.path.join(out_dir, "_build_meta.json"), "w", encoding="utf-8") as fp:
            json.dump(meta, fp, indent=2)
        print("[DRAGON-01] META:", json.dumps(meta))

    print(f"[DRAGON-01] Complete in {time.time() - t0:.2f}s")


if __name__ == "__main__":
    main()
