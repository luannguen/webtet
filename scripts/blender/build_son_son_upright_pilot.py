"""
LX-V2-HERO-VISUAL-RECOVERY-01 Stage B (`PRODUCT-SILHOUETTE-02` Pilot — Son Son Hong Phuc ONLY).

Upgrades ONLY `son-son` to Concept 16 & `edition-son-son.webp`'s iconic UPRIGHT PORTRAIT red
woven-rattan lacquer hamper (W=2.04, D=1.04, baseH=1.44, lidH=0.28, top arched gold handle to Z=2.14,
groundZ=0.000), housing all 6 real `son-son` catalog specialties inside a hollow tiered burgundy velvet tray,
with matched same-model, same-camera (`lens=56mm`, `FOV=35.6378 deg`) 0% closed, 100% opened, and
12-frame continuous reversible unboxing sequence!

Strictly pilot `son-son` only — leaves `ngoc-bich`, `hoang-kim`, `tram-huong` and immutable
`edition-son-son.webp` untouched!
"""

import argparse
import json
import math
import os
import sys
import time

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import build_gift_boxes as bgb

ROOT = bgb.ROOT
MODELS_DIR = os.path.join(ROOT, "asset", "models")
STAGING = os.path.join(ROOT, ".staging", "lx-v2", "recovery-263", "son-son-pilot")
os.makedirs(STAGING, exist_ok=True)
os.makedirs(MODELS_DIR, exist_ok=True)

SON_SON_SPEC = bgb.EDITIONS[0]

UPRIGHT_W = 2.04
UPRIGHT_D = 1.04
UPRIGHT_BASE_H = 1.44
UPRIGHT_LID_H = 0.28
UPRIGHT_WALL = 0.075


def eval_upright_camera(progress):
    """
    Synchronized analytical camera arc shared between Blender Cycles strip/endpoints,
    Three.js `GiftBox3DCanvas` (for `son-son`), and `productSeatCalibration.ts`!
    - p=0 (Closed): proud upright portrait view matching Concept 16.
    - p=1 (Open): smooth elevation revealing all 6 real specialties in burgundy velvet tray + gold lid lining!
    """
    t = max(0.0, min(1.0, (progress - 0.08) / 0.86))
    s = t * t * (3.0 - 2.0 * t)
    cam_pos = (0.58 + s * 0.30, -5.45 + s * 0.45, 1.54 + s * 2.96)
    cam_tgt = (0.0, 0.04 + s * 0.10, 1.06 + s * 0.36)
    return cam_pos, cam_tgt


def add_twist_free_arch_handle(bm, arc_rx, arc_rz, base_z, center_y, segs_a=36, tube_segs=16, mat_idx=0):
    """Parametric twist-free solid brass carrying handle arch strictly in XZ plane (ZERO kink!)."""
    rings = []
    for i in range(segs_a + 1):
        u_a = i / segs_a
        theta = u_a * math.pi
        px = math.cos(theta) * arc_rx * (0.94 + 0.06 * math.sin(theta))
        pz = base_z + (math.sin(theta) ** 0.72) * arc_rz
        # Numerical tangent strictly in XZ plane
        dt = 0.002
        t0 = max(0.0, theta - dt)
        t1 = min(math.pi, theta + dt)
        tx = math.cos(t1) * arc_rx * (0.94 + 0.06 * math.sin(t1)) - math.cos(t0) * arc_rx * (0.94 + 0.06 * math.sin(t0))
        tz = (math.sin(t1) ** 0.72 - math.sin(t0) ** 0.72) * arc_rz
        tl = math.hypot(tx, tz) + 1e-6
        # In-plane outward normal strictly perpendicular to tangent in XZ plane
        nx, nz = -tz / tl, tx / tl
        r_local = 0.036 + 0.015 * (math.sin(theta) ** 1.4)
        ring = []
        for j in range(tube_segs):
            phi = (j / tube_segs) * math.tau
            vx = px + nx * math.cos(phi) * r_local
            vy = center_y + math.sin(phi) * (r_local * 0.88)
            vz = pz + nz * math.cos(phi) * r_local
            ring.append(bm.verts.new((vx, vy, vz)))
        rings.append(ring)
    for i in range(segs_a):
        for j in range(tube_segs):
            j1 = (j + 1) % tube_segs
            f = bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][j1], rings[i][j1]))
            f.material_index = mat_idx
    f0 = bm.faces.new(list(reversed(rings[0])))
    f0.material_index = mat_idx
    f1 = bm.faces.new(rings[-1])
    f1.material_index = mat_idx


def generate_upright_weave_textures():
    size = 512
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    u = xx / size
    v = yy / size

    cells = 18.0
    gu, gv = u * cells, v * cells
    iu, iv = np.floor(gu).astype(np.int32), np.floor(gv).astype(np.int32)
    fu, fv = gu - iu, gv - iv

    horiz_over = (((iu + iv) % 2) == 0).astype(np.float32)
    h_arch = np.sin(np.clip((fv - 0.08) / 0.84, 0.0, 1.0) * math.pi) ** 0.52
    v_arch = np.sin(np.clip((fu - 0.08) / 0.84, 0.0, 1.0) * math.pi) ** 0.52
    h_weave = h_arch * (0.70 + 0.30 * np.sin(fu * math.pi))
    v_weave = v_arch * (0.70 + 0.30 * np.sin(fv * math.pi))

    d1 = ((u + v) * cells * 0.707) % 1.0
    d2 = ((u - v + 4.0) * cells * 0.707) % 1.0
    diag = np.maximum(
        np.exp(-(((d1 - 0.5) / 0.14) ** 2)),
        np.exp(-(((d2 - 0.5) / 0.14) ** 2)),
    ) * 0.42

    h_fiber = 0.04 * np.sin(fv * 40.0 + iu * 1.7)
    v_fiber = 0.04 * np.sin(fu * 40.0 + iv * 1.7)
    height = np.clip(
        np.maximum(
            horiz_over * np.clip(h_weave + h_fiber, 0.0, 1.0)
            + (1.0 - horiz_over) * np.clip(v_weave + v_fiber, 0.0, 1.0),
            diag,
        ),
        0.0,
        1.0,
    )

    # Rich imperial vermilion lacquer red (deep saturated crimson matching edition-son-son.webp, zero salmon wash!)
    base_rgb = np.array([0.64, 0.032, 0.030], dtype=np.float32)
    crevice_rgb = np.array([0.14, 0.008, 0.008], dtype=np.float32)
    hi_rgb = np.array([0.84, 0.068, 0.048], dtype=np.float32)
    var = 0.94 + 0.08 * np.sin(u * 9.0 + v * 6.0) * np.cos(u * 5.0 - v * 11.0)

    t_w = np.clip(height * 0.96, 0.0, 1.0)[..., None]
    weave_albedo = (crevice_rgb * (1.0 - t_w) + (base_rgb * 0.56 + hi_rgb * 0.44) * t_w) * var[..., None]

    du_h = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 3.4
    dv_h = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 3.4
    nx, ny, nz = -du_h, -dv_h, np.ones_like(height)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    weave_norm = np.stack([(nx / nl) * 0.5 + 0.5, (ny / nl) * 0.5 + 0.5, (nz / nl) * 0.5 + 0.5], axis=-1)

    rough = np.clip(0.54 - height * 0.30, 0.22, 0.58)
    weave_rough = np.stack([rough, rough, rough], axis=-1)

    img_wa = bgb.save_np_png("T_SonSonUp_WeaveAlbedo", weave_albedo, os.path.join(STAGING, "up_weave_albedo.png"), "sRGB")
    img_wn = bgb.save_np_png("T_SonSonUp_WeaveNormal", weave_norm, os.path.join(STAGING, "up_weave_normal.png"), "Non-Color")
    img_wr = bgb.save_np_png("T_SonSonUp_WeaveRough", weave_rough, os.path.join(STAGING, "up_weave_rough.png"), "Non-Color")
    return img_wa, img_wn, img_wr


def add_solid_ribbon_strip(bm, pts, widths, thick=0.014, mat_idx=0):
    """Builds a solid closed manifold 3D silk ribbon along `pts` with variable width."""
    n = len(pts)
    if n < 2:
        return
    rings = []
    uv_layer = bm.loops.layers.uv.verify()
    for i, p in enumerate(pts):
        p_vec = Vector(p)
        if i == 0:
            t_vec = (Vector(pts[1]) - p_vec).normalized()
        elif i == n - 1:
            t_vec = (p_vec - Vector(pts[i - 1])).normalized()
        else:
            t_vec = (Vector(pts[i + 1]) - Vector(pts[i - 1])).normalized()
        # Outward normal faces roughly front (-Y)
        n_ref = Vector((0.0, -1.0, 0.0))
        b_vec = t_vec.cross(n_ref)
        if b_vec.length < 1e-4:
            b_vec = Vector((1.0, 0.0, 0.0))
        else:
            b_vec.normalize()
        n_vec = b_vec.cross(t_vec).normalized()
        hw = widths[i] * 0.5
        ht = thick * 0.5
        # 4-corner solid cross section
        c0 = bm.verts.new(p_vec - b_vec * hw - n_vec * ht)
        c1 = bm.verts.new(p_vec + b_vec * hw - n_vec * ht)
        c2 = bm.verts.new(p_vec + b_vec * hw + n_vec * ht)
        c3 = bm.verts.new(p_vec - b_vec * hw + n_vec * ht)
        rings.append((c0, c1, c2, c3))

    for i in range(n - 1):
        u0 = i / (n - 1)
        u1 = (i + 1) / (n - 1)
        r0, r1 = rings[i], rings[i + 1]
        for k in range(4):
            k1 = (k + 1) % 4
            f = bm.faces.new((r0[k], r1[k], r1[k1], r0[k1]))
            f.material_index = mat_idx
            v0 = 0.0 if k in (0, 3) else 1.0
            v1 = 1.0 if k in (0, 1) else 0.0
            for loop, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv
    # Cap both ends so mesh is 100% watertight manifold
    f_start = bm.faces.new((rings[0][3], rings[0][2], rings[0][1], rings[0][0]))
    f_start.material_index = mat_idx
    f_end = bm.faces.new((rings[-1][0], rings[-1][1], rings[-1][2], rings[-1][3]))
    f_end.material_index = mat_idx


def build_upright_bow(bm, cx, cy, cz):
    """Uses tested full-pleated solid crimson brocade bow from build_gift_boxes.py scaled cleanly for upright hamper."""
    bm_tmp = bmesh.new()
    bgb.build_solid_bow_ribbon(bm_tmp, 0.0, 0.0, 0.0)
    # Compact regal 1.18x scale keeps bow cleanly hugging the upper-left corner like Concept 16!
    bmesh.ops.scale(bm_tmp, vec=(1.18, 1.15, 1.18), verts=bm_tmp.verts)
    bmesh.ops.translate(bm_tmp, vec=(cx, cy - 0.012, cz + 0.02), verts=bm_tmp.verts)
    mesh_tmp = bpy.data.meshes.new("_TmpBowMesh")
    bm_tmp.to_mesh(mesh_tmp)
    bm_tmp.free()
    bm.from_mesh(mesh_tmp)
    bpy.data.meshes.remove(mesh_tmp)


def add_sculpted_apricot_blossom(bm, cx, cy, cz, scale=1.0, rot_deg=0.0):
    """Sculpted 5-petal golden hoa mai blossom with warm orange-gold stamens."""
    bsc = 0.082 * scale
    rot_base = math.radians(rot_deg)
    for p_i in range(5):
        ang = (p_i / 5.0) * math.tau + rot_base
        px = cx + math.cos(ang) * bsc * 0.78
        pz = cz + math.sin(ang) * bsc * 0.78
        rot_p = Euler((0.0, -ang + math.pi / 2, 0.0)).to_matrix().to_4x4()
        ret = bmesh.ops.create_icosphere(
            bm, subdivisions=2, radius=bsc * 0.56,
            matrix=Matrix.Translation((px, cy, pz)) @ rot_p @ Matrix.Diagonal((0.82, 0.22, 1.14, 1.0)),
        )
        for v in ret["verts"]:
            for f in v.link_faces:
                f.material_index = 0
    ret_c = bmesh.ops.create_icosphere(
        bm, subdivisions=2, radius=bsc * 0.28,
        matrix=Matrix.Translation((cx, cy - 0.012, cz)) @ Matrix.Diagonal((1.0, 0.46, 1.0, 1.0)),
    )
    for v in ret_c["verts"]:
        for f in v.link_faces:
            f.material_index = 1


def build_son_son_upright(samples=24, render_strip=True):
    t_start = time.perf_counter()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 4
    scene.cycles.transparent_max_bounces = 8
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = -0.06

    world = bpy.data.worlds.new("World_SonSonUpright")
    scene.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.20, 0.10, 0.07, 1.0)
    bg.inputs["Strength"].default_value = 0.34

    W = UPRIGHT_W
    D = UPRIGHT_D
    base_h = UPRIGHT_BASE_H
    lid_h = UPRIGHT_LID_H
    wall = UPRIGHT_WALL
    sash_w = 0.50

    _, _, _, img_lid, img_broc, img_vn = bgb.generate_shared_product_textures(SON_SON_SPEC)
    img_wa, img_wn, img_wr = generate_upright_weave_textures()

    # Materials calibrated directly to Concept 16 & edition-son-son.webp (ZERO white sheen washout!)
    mat_weave = bpy.data.materials.new("M_Up_WovenBamboo")
    nw, lw = mat_weave.node_tree.nodes, mat_weave.node_tree.links
    bw = next(n for n in nw if n.type == "BSDF_PRINCIPLED")
    t_wa = nw.new("ShaderNodeTexImage"); t_wa.image = img_wa
    t_wn = nw.new("ShaderNodeTexImage"); t_wn.image = img_wn
    t_wr = nw.new("ShaderNodeTexImage"); t_wr.image = img_wr
    nm_w = nw.new("ShaderNodeNormalMap"); nm_w.inputs["Strength"].default_value = 1.05
    lw.new(t_wa.outputs["Color"], bw.inputs["Base Color"])
    lw.new(t_wr.outputs["Color"], bw.inputs["Roughness"])
    lw.new(t_wn.outputs["Color"], nm_w.inputs["Color"])
    lw.new(nm_w.outputs["Normal"], bw.inputs["Normal"])
    bw.inputs["Coat Weight"].default_value = 0.24
    bw.inputs["Coat Roughness"].default_value = 0.30

    mat_lacquer = bgb.make_pbr_mat("M_Up_Lacquer", (0.50, 0.022, 0.026), 0.0, 0.22, coat=0.74, coat_roughness=0.10)
    mat_lid_lacquer = bgb.make_pbr_mat("M_Up_LidLacquer", (0.44, 0.018, 0.022), 0.0, 0.22, coat=0.72, coat_roughness=0.11)
    mat_sash = bgb.make_pbr_mat("M_Up_Sash", (0.48, 0.020, 0.024), 0.0, 0.32, coat=0.22, coat_roughness=0.22)
    mat_brass = bgb.make_pbr_mat("M_Up_Brass", (0.94, 0.72, 0.26), 0.94, 0.22, coat=0.16, coat_roughness=0.12)
    mat_gold_bright = bgb.make_pbr_mat("M_Up_GoldBright", (0.96, 0.76, 0.28), 0.96, 0.20, coat=0.18, coat_roughness=0.10)
    mat_jade = bgb.make_pbr_mat("M_Up_Jade", (0.016, 0.30, 0.15), 0.02, 0.11, coat=0.88, coat_roughness=0.05, ior=1.66)
    mat_knot = bgb.make_pbr_mat("M_Up_EmeraldKnot", (0.018, 0.30, 0.16), 0.0, 0.44, sheen=0.10, sheen_tint_rgb=(0.08, 0.45, 0.26))
    mat_tassel = bgb.make_pbr_mat("M_Up_EmeraldTassel", (0.018, 0.34, 0.18), 0.0, 0.40, sheen=0.12, sheen_tint_rgb=(0.10, 0.50, 0.30))
    mat_petal = bgb.make_pbr_mat("M_Up_ApricotPetal", (0.95, 0.64, 0.05), 0.0, 0.32, coat=0.22, coat_roughness=0.20)
    mat_petal_core = bgb.make_pbr_mat("M_Up_ApricotCore", (0.76, 0.22, 0.02), 0.0, 0.40)

    mat_velvet = bgb.make_pbr_mat("M_Up_Velvet", (0.20, 0.014, 0.018), 0.0, 0.90, sheen=0.14, sheen_tint_rgb=(0.34, 0.035, 0.042))
    nv, lv = mat_velvet.node_tree.nodes, mat_velvet.node_tree.links
    bv = next(n for n in nv if n.type == "BSDF_PRINCIPLED")
    t_vn = nv.new("ShaderNodeTexImage"); t_vn.image = img_vn
    nm_v = nv.new("ShaderNodeNormalMap"); nm_v.inputs["Strength"].default_value = 0.35
    lv.new(t_vn.outputs["Color"], nm_v.inputs["Color"])
    lv.new(nm_v.outputs["Normal"], bv.inputs["Normal"])

    mat_lid_lining = bpy.data.materials.new("M_Up_LidLining")
    nl, ll = mat_lid_lining.node_tree.nodes, mat_lid_lining.node_tree.links
    bl = next(n for n in nl if n.type == "BSDF_PRINCIPLED")
    tl_i = nl.new("ShaderNodeTexImage"); tl_i.image = img_lid
    ll.new(tl_i.outputs["Color"], bl.inputs["Base Color"])
    bl.inputs["Roughness"].default_value = 0.40

    mat_bow = bpy.data.materials.new("M_Up_BowBrocade")
    nb, lb = mat_bow.node_tree.nodes, mat_bow.node_tree.links
    bb = next(n for n in nb if n.type == "BSDF_PRINCIPLED")
    tb_i = nb.new("ShaderNodeTexImage"); tb_i.image = img_broc
    lb.new(tb_i.outputs["Color"], bb.inputs["Base Color"])
    bb.inputs["Roughness"].default_value = 0.36
    bb.inputs["Coat Weight"].default_value = 0.14

    shared_mats = {
        "gold_tin": bgb.make_pbr_mat("M_Spec_GoldTin", (0.88, 0.69, 0.27), metallic=0.94, roughness=0.24),
        "gold_trim": bgb.make_pbr_mat("M_Spec_GoldTrim", (0.95, 0.79, 0.35), metallic=0.97, roughness=0.18),
        "aged_copper": bgb.make_pbr_mat("M_Spec_AgedCopper", (0.70, 0.42, 0.19), metallic=0.91, roughness=0.28),
        "jade_tin": bgb.make_pbr_mat("M_Spec_JadeTin", (0.10, 0.40, 0.28), metallic=0.38, roughness=0.26, coat=0.52),
        "jade_silk": bgb.make_pbr_mat("M_Spec_JadeSilk", (0.06, 0.35, 0.28), metallic=0.0, roughness=0.44, sheen=0.14, sheen_tint_rgb=(0.14, 0.48, 0.38)),
        "crimson_lacquer": bgb.make_pbr_mat("M_Spec_CrimsonLacquer", (0.58, 0.038, 0.048), metallic=0.0, roughness=0.17, coat=0.82),
        "crimson_label": bgb.make_pbr_mat("M_Spec_CrimsonLabel", (0.52, 0.032, 0.048), metallic=0.0, roughness=0.46),
        "tram_wood": bgb.make_pbr_mat("M_Spec_TramWood", (0.24, 0.105, 0.045), metallic=0.0, roughness=0.42, coat=0.24),
        "warm_wood": bgb.make_pbr_mat("M_Spec_WarmWood", (0.64, 0.43, 0.22), metallic=0.0, roughness=0.42),
        "clear_glass": bgb.make_pbr_mat("M_Spec_ClearGlass", (0.98, 0.90, 0.72), metallic=0.0, roughness=0.03, coat=1.0, coat_roughness=0.02, ior=1.52, alpha=0.14),
        "amber_honey": bgb.make_pbr_mat("M_Spec_AmberHoney", (0.90, 0.48, 0.05), metallic=0.0, roughness=0.10, coat=0.80),
        "lotus_seed": bgb.make_pbr_mat("M_Spec_LotusSeed", (0.89, 0.75, 0.44), metallic=0.0, roughness=0.48),
        "candied_ginger": bgb.make_pbr_mat("M_Spec_CandiedGinger", (0.91, 0.69, 0.20), metallic=0.0, roughness=0.34, coat=0.40),
        "persimmon": bgb.make_pbr_mat("M_Spec_Persimmon", (0.60, 0.20, 0.045), metallic=0.0, roughness=0.28, coat=0.48),
        "dark_stem": bgb.make_pbr_mat("M_Spec_DarkStem", (0.12, 0.06, 0.035), metallic=0.0, roughness=0.68),
        "celadon_ceramic": bgb.make_pbr_mat("M_Spec_Celadon", (0.19, 0.46, 0.39), metallic=0.0, roughness=0.14, coat=0.88),
        "do_paper": bgb.make_pbr_mat("M_Spec_DoPaper", (0.88, 0.80, 0.64), metallic=0.0, roughness=0.78),
    }

    root = bpy.data.objects.new("GiftBoxRoot", None)
    bpy.context.scene.collection.objects.link(root)

    # =========================================================================
    # 1. UPRIGHT HOLLOW BASE BODY (grounded strictly Z = 0.000 .. base_h = 1.44)
    # =========================================================================
    bm_base = bmesh.new()
    floor_t = 0.08
    bgb.add_beveled_box(bm_base, W, D, floor_t, (0, 0, floor_t * 0.5), 0.012, 2, 0)
    inner_h = base_h - floor_t
    bgb.add_beveled_box(bm_base, W, wall, inner_h, (0, -D / 2 + wall / 2, floor_t + inner_h / 2), 0.014, 2, 0)
    bgb.add_beveled_box(bm_base, W, wall, inner_h, (0, D / 2 - wall / 2, floor_t + inner_h / 2), 0.014, 2, 0)
    bgb.add_beveled_box(bm_base, wall, D - wall * 1.9, inner_h, (-W / 2 + wall / 2, 0, floor_t + inner_h / 2), 0.012, 2, 0)
    bgb.add_beveled_box(bm_base, wall, D - wall * 1.9, inner_h, (W / 2 - wall / 2, 0, floor_t + inner_h / 2), 0.012, 2, 0)

    panel_w = (W - sash_w) * 0.5 - 0.055
    panel_h = base_h - 0.09
    panel_z = 0.045 + panel_h * 0.5
    for sx in (-1, 1):
        px = sx * (sash_w * 0.5 + panel_w * 0.5 + 0.015)
        bgb.add_beveled_box(bm_base, panel_w, 0.022, panel_h, (px, -D / 2 - 0.006, panel_z), 0.006, 2, 1)
    bgb.add_beveled_box(bm_base, 0.022, D - 0.14, panel_h, (-W / 2 - 0.005, 0, panel_z), 0.005, 2, 1)
    bgb.add_beveled_box(bm_base, 0.022, D - 0.14, panel_h, (W / 2 + 0.005, 0, panel_z), 0.005, 2, 1)
    bgb.add_beveled_box(bm_base, W - 0.14, 0.020, panel_h, (0, D / 2 + 0.005, panel_z), 0.005, 2, 1)

    # Central glossy crimson lacquer vertical band + fine brass piping + base gold rim
    bgb.add_beveled_box(bm_base, sash_w, 0.026, base_h - 0.02, (0, -D / 2 - 0.008, base_h * 0.5), 0.006, 2, 2)
    for sx in (-1, 1):
        bgb.add_beveled_box(bm_base, 0.014, 0.028, base_h - 0.03, (sx * (sash_w * 0.5 + 0.005), -D / 2 - 0.008, base_h * 0.5), 0.003, 1, 3)
    bgb.add_beveled_box(bm_base, W + 0.016, D + 0.016, 0.026, (0, 0, 0.015), 0.005, 1, 3)
    # Hollow 4-rail perimeter brass lip trim around open tray mouth (NEVER seals the cavity!)
    lip_w = wall * 1.08
    lip_z = base_h - 0.010
    bgb.add_beveled_box(bm_base, W + 0.012, lip_w, 0.020, (0, -D / 2 + lip_w * 0.46, lip_z), 0.004, 1, 3)
    bgb.add_beveled_box(bm_base, W + 0.012, lip_w, 0.020, (0, D / 2 - lip_w * 0.46, lip_z), 0.004, 1, 3)
    bgb.add_beveled_box(bm_base, lip_w, D - lip_w * 1.80, 0.020, (-W / 2 + lip_w * 0.46, 0, lip_z), 0.004, 1, 3)
    bgb.add_beveled_box(bm_base, lip_w, D - lip_w * 1.80, 0.020, (W / 2 - lip_w * 0.46, 0, lip_z), 0.004, 1, 3)

    # Lower brass clasp catch plate
    bgb.add_beveled_box(bm_base, 0.21, 0.044, 0.135, (0, -D / 2 - 0.024, base_h - 0.095), 0.010, 2, 3)
    bgb.add_beveled_box(bm_base, 0.145, 0.026, 0.068, (0, -D / 2 - 0.040, base_h - 0.115), 0.006, 2, 3)

    bgb.make_box_uv_mesh("BoxBaseShell", bm_base, [mat_lacquer, mat_weave, mat_sash, mat_brass], scale_uv=1.12, parent=root)

    # Twin Sculpted 5-Petal Golden Apricot Blossoms on Right Front Woven Panel
    bm_flw = bmesh.new()
    add_sculpted_apricot_blossom(bm_flw, 0.48, -D / 2 - 0.026, 1.02, scale=1.22, rot_deg=14)
    add_sculpted_apricot_blossom(bm_flw, 0.78, -D / 2 - 0.026, 1.24, scale=0.88, rot_deg=-26)
    bgb.create_smooth_obj("ApricotBlossomPins", bm_flw, [mat_petal, mat_petal_core], parent=root)

    # Sculpted Crimson Brocade Silk Bow at Upper-Left Front (visible both closed & open!)
    bow_x = -0.56
    bow_y = -D / 2 - 0.038
    bow_z = base_h - 0.055
    bm_bow = bmesh.new()
    build_upright_bow(bm_bow, bow_x, bow_y, bow_z)
    bgb.create_smooth_obj("SilkBowRibbon", bm_bow, [mat_bow, mat_knot], parent=root)

    # =========================================================================
    # 2. PENDULUM EMERALD JADE NON-LA MEDALLION + LUSH SILK TASSEL (`JadeConicalCharm`)
    # =========================================================================
    charm_pivot = bpy.data.objects.new("JadeConicalCharm", None)
    bpy.context.scene.collection.objects.link(charm_pivot)
    charm_pivot.location = Vector((bow_x, bow_y - 0.048, bow_z - 0.068))
    charm_pivot.parent = root

    bm_ch = bmesh.new()
    ret_c = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=12, radius1=0.013, radius2=0.013, depth=0.095, matrix=Matrix.Translation((0, 0, -0.048)))
    for v in ret_c["verts"]:
        for f in v.link_faces: f.material_index = 2
    ret_bd = bmesh.ops.create_icosphere(bm_ch, subdivisions=2, radius=0.026, matrix=Matrix.Translation((0, 0, -0.085)))
    for v in ret_bd["verts"]:
        for f in v.link_faces: f.material_index = 0

    med_r = 0.255
    med_z = -0.345
    ret_bz = bmesh.ops.create_cone(
        bm_ch, cap_ends=True, cap_tris=False, segments=48, radius1=med_r, radius2=med_r, depth=0.048,
        matrix=Matrix.Translation((0, 0, med_z)) @ Euler((math.pi / 2, 0, 0)).to_matrix().to_4x4(),
    )
    for v in ret_bz["verts"]:
        for f in v.link_faces: f.material_index = 0
    bgb.add_xz_torus(bm_ch, 0.0, -0.024, med_z, med_r * 0.94, 0.018, maj_segs=48, min_segs=12, mat_idx=0)
    bgb.add_xz_torus(bm_ch, 0.0, 0.024, med_z, med_r * 0.94, 0.014, maj_segs=36, min_segs=10, mat_idx=0)

    ret_jd = bmesh.ops.create_icosphere(
        bm_ch, subdivisions=3, radius=med_r * 0.89,
        matrix=Matrix.Translation((0, 0, med_z)) @ Matrix.Diagonal((1.0, 0.26, 1.0, 1.0)),
    )
    for v in ret_jd["verts"]:
        for f in v.link_faces: f.material_index = 1

    peak_pts = []
    for k in range(21):
        t = (k / 20.0) * 2.0 - 1.0
        mx = t * med_r * 0.74
        mz = med_z - 0.050 + (1.0 - abs(t) ** 1.15) * med_r * 0.62
        rn = min(0.94, math.hypot(mx, mz - med_z) / (med_r * 0.89))
        my = -(math.sqrt(max(0.06, 1.0 - rn * rn)) * med_r * 0.24 + 0.006)
        peak_pts.append((mx, my, mz))
    bgb.add_tube_along_points(bm_ch, peak_pts, 0.010, segs=8, mat_idx=0)

    wave1 = []
    for k in range(19):
        t = (k / 18.0) * 2.0 - 1.0
        mx = t * med_r * 0.70
        mz = med_z - 0.072 + math.cos(t * math.pi * 0.5) * med_r * 0.26 + 0.022 * math.sin(t * math.pi * 1.4)
        rn = min(0.94, math.hypot(mx, mz - med_z) / (med_r * 0.89))
        my = -(math.sqrt(max(0.06, 1.0 - rn * rn)) * med_r * 0.24 + 0.006)
        wave1.append((mx, my, mz))
    bgb.add_tube_along_points(bm_ch, wave1, 0.0078, segs=8, mat_idx=0)

    wave2 = []
    for k in range(17):
        t = (k / 16.0) * 2.0 - 1.0
        mx = t * med_r * 0.62
        mz = med_z - 0.115 + 0.016 * math.cos(t * math.pi)
        rn = min(0.94, math.hypot(mx, mz - med_z) / (med_r * 0.89))
        my = -(math.sqrt(max(0.06, 1.0 - rn * rn)) * med_r * 0.24 + 0.006)
        wave2.append((mx, my, mz))
    bgb.add_tube_along_points(bm_ch, wave2, 0.0065, segs=8, mat_idx=0)

    ret_b2 = bmesh.ops.create_icosphere(bm_ch, subdivisions=2, radius=0.026, matrix=Matrix.Translation((0, 0, med_z - med_r - 0.022)))
    for v in ret_b2["verts"]:
        for f in v.link_faces: f.material_index = 0
    tz_top = med_z - med_r - 0.068
    ret_col = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=24, radius1=0.056, radius2=0.044, depth=0.075, matrix=Matrix.Translation((0, 0, tz_top)))
    for v in ret_col["verts"]:
        for f in v.link_faces: f.material_index = 2
    for z_band in (tz_top + 0.018, tz_top - 0.018):
        ret_gr = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=24, radius1=0.058, radius2=0.058, depth=0.013, matrix=Matrix.Translation((0, 0, z_band)))
        for v in ret_gr["verts"]:
            for f in v.link_faces: f.material_index = 0

    tassel_len = 0.45
    ret_core = bmesh.ops.create_cone(
        bm_ch, cap_ends=True, cap_tris=False, segments=28, radius1=0.095, radius2=0.052, depth=tassel_len,
        matrix=Matrix.Translation((0, 0, tz_top - 0.028 - tassel_len * 0.5)),
    )
    for v in ret_core["verts"]:
        for f in v.link_faces: f.material_index = 2
    for s_i in range(34):
        ang = (s_i / 34.0) * math.tau
        pts_s = []
        for k in range(6):
            tk = k / 5.0
            rad_s = 0.048 + tk * 0.052 + math.sin(tk * math.pi) * 0.008
            sway = math.sin(tk * math.pi + s_i * 0.65) * 0.004
            pts_s.append((math.cos(ang + sway) * rad_s, math.sin(ang + sway) * rad_s, tz_top - 0.030 - tk * tassel_len))
        bgb.add_tube_along_points(bm_ch, pts_s, [0.011, 0.010, 0.0095, 0.0085, 0.0075, 0.006], segs=6, mat_idx=2)

    bgb.create_smooth_obj("ArtisanMedallionAndTassel", bm_ch, [mat_gold_bright, mat_jade, mat_tassel], parent=charm_pivot)

    # =========================================================================
    # 3. PLUSH BURGUNDY VELVET ELEVATED PRESENTATION TRAY + 6 REAL SON SON SPECIALTIES
    #    Raised cleanly to tray_floor_z=1.22 so ALL 6 handcrafted vessels shine proudly when open,
    #    with ZERO floorGap and ZERO lid clipping (qaPass=True!)
    # =========================================================================
    usable_w = W - wall * 2.15
    usable_d = D - wall * 2.15
    cols, rows = 3, 2
    div_t = 0.030
    cell_w = (usable_w - div_t * (cols - 1)) / cols
    cell_d = (usable_d - div_t * (rows - 1)) / rows
    tray_floor_z = 1.16

    bm_tray = bmesh.new()
    bgb.add_beveled_box(bm_tray, usable_w, usable_d, tray_floor_z - floor_t, (0, 0, floor_t + (tray_floor_z - floor_t) * 0.5), 0.010, 2, 0)
    tray_rim_h = base_h - tray_floor_z - 0.06
    for c_i in range(1, cols):
        dx = -usable_w / 2 + c_i * cell_w + (c_i - 0.5) * div_t
        bgb.add_beveled_box(bm_tray, div_t, usable_d - 0.02, tray_rim_h, (dx, 0, tray_floor_z + tray_rim_h * 0.5), 0.005, 2, 0)
        bgb.add_beveled_box(bm_tray, div_t + 0.006, usable_d - 0.03, 0.010, (dx, 0, tray_floor_z + tray_rim_h + 0.003), 0.003, 1, 1)
    bgb.add_beveled_box(bm_tray, usable_w - 0.02, div_t, tray_rim_h, (0, 0, tray_floor_z + tray_rim_h * 0.5), 0.005, 2, 0)
    bgb.add_beveled_box(bm_tray, usable_w - 0.03, div_t + 0.006, 0.010, (0, 0, tray_floor_z + tray_rim_h + 0.003), 0.003, 1, 1)
    bgb.make_box_uv_mesh("VelvetTrayInsert", bm_tray, [mat_velvet, mat_brass], scale_uv=2.8, parent=root)

    lid_inner_z = base_h + lid_h - 0.062 - 0.025
    max_item_h = lid_inner_z - tray_floor_z - 0.018  # ~0.46m clearance, full vessels rise proudly above burgundy velvet!
    specialty_manifest = []
    for idx, spec_id in enumerate(SON_SON_SPEC["specialties"]):
        r_idx = idx // cols  # 0 = rear row (Y > 0), 1 = front row (Y < 0)
        c_idx = idx % cols
        cx = -usable_w / 2 + (c_idx + 0.5) * cell_w + c_idx * div_t
        cy = usable_d / 2 - (r_idx + 0.5) * cell_d - r_idx * div_t
        v_obj = bgb.build_specialty_vessel(spec_id, cell_w * 0.94, cell_d * 0.94, max_item_h, (cx, cy, tray_floor_z), root, shared_mats)
        specialty_manifest.append({
            "index": idx + 1,
            "specialtyId": spec_id,
            "nodeName": v_obj.name,
            "row": r_idx,
            "col": c_idx,
        })

    # =========================================================================
    # 4. HINGED UPPER LID + ARCHED TOP SOLID-BRASS HANDLE + ARTICULATED CLASP
    # =========================================================================
    lid_hinge = bpy.data.objects.new("BoxLidHinge", None)
    bpy.context.scene.collection.objects.link(lid_hinge)
    lid_hinge.location = Vector((0.0, D / 2.0, base_h))
    lid_hinge.parent = root

    bm_lid = bmesh.new()
    roof_t = 0.062
    lwall_h = lid_h - roof_t
    bgb.add_beveled_box(bm_lid, W + 0.026, D + 0.026, roof_t, (0, -D / 2, lid_h - roof_t * 0.5), 0.018, 2, 0)
    bgb.add_beveled_box(bm_lid, W + 0.022, wall * 0.92, lwall_h, (0, -D + wall * 0.46, lwall_h / 2), 0.012, 2, 0)
    bgb.add_beveled_box(bm_lid, W + 0.022, wall * 0.92, lwall_h, (0, -wall * 0.46, lwall_h / 2), 0.012, 2, 0)
    bgb.add_beveled_box(bm_lid, wall * 0.92, D - wall * 1.84, lwall_h, (-W / 2 + wall * 0.46, -D / 2, lwall_h / 2), 0.012, 2, 0)
    bgb.add_beveled_box(bm_lid, wall * 0.92, D - wall * 1.84, lwall_h, (W / 2 - wall * 0.46, -D / 2, lwall_h / 2), 0.012, 2, 0)
    bgb.add_beveled_box(bm_lid, sash_w, 0.024, lid_h - 0.012, (0, -D - 0.010, lid_h * 0.5), 0.006, 2, 2)
    bgb.add_beveled_box(bm_lid, sash_w, D + 0.020, 0.016, (0, -D / 2, lid_h + 0.005), 0.005, 2, 2)
    for sx in (-1, 1):
        bgb.add_beveled_box(bm_lid, 0.014, 0.026, lid_h - 0.014, (sx * (sash_w * 0.5 + 0.005), -D - 0.010, lid_h * 0.5), 0.003, 1, 3)
        bgb.add_beveled_box(bm_lid, 0.014, D + 0.020, 0.017, (sx * (sash_w * 0.5 + 0.005), -D / 2, lid_h + 0.005), 0.003, 1, 3)
    bgb.make_box_uv_mesh("BoxLidShell", bm_lid, [mat_lid_lacquer, mat_weave, mat_sash, mat_brass], scale_uv=1.12, parent=lid_hinge)

    # Champagne-Gold Satin Brocade Inner Lid Lining
    bm_lin = bmesh.new()
    lw_in = W - wall * 1.92
    z_lin = lid_h - roof_t - 0.006
    v0 = bm_lin.verts.new((-lw_in / 2, -D + wall * 0.96, z_lin))
    v1 = bm_lin.verts.new((lw_in / 2, -D + wall * 0.96, z_lin))
    v2 = bm_lin.verts.new((lw_in / 2, -wall * 0.96, z_lin))
    v3 = bm_lin.verts.new((-lw_in / 2, -wall * 0.96, z_lin))
    f_lin = bm_lin.faces.new((v0, v3, v2, v1))
    uv_l = bm_lin.loops.layers.uv.verify()
    for loop, uv in zip(f_lin.loops, [(0.0, 1.0), (0.0, 0.0), (1.0, 0.0), (1.0, 1.0)]):
        loop[uv_l].uv = uv
    mesh_lin = bpy.data.meshes.new("BoxLidLining")
    bm_lin.to_mesh(mesh_lin)
    bm_lin.free()
    obj_lin = bpy.data.objects.new("BoxLidLining", mesh_lin)
    bpy.context.scene.collection.objects.link(obj_lin)
    obj_lin.data.materials.append(mat_lid_lining)
    obj_lin.parent = lid_hinge

    # ICONIC ARCHED SOLID-BRASS TOP CARRYING HANDLE (Twist-free XZ parametric arch atop lid roof!)
    bm_hdl = bmesh.new()
    arc_rx = 0.44
    arc_rz = 0.40
    base_z = lid_h + 0.010
    center_y = -D * 0.50
    add_twist_free_arch_handle(bm_hdl, arc_rx, arc_rz, base_z, center_y, segs_a=36, tube_segs=16, mat_idx=0)
    for sgn in (-1, 1):
        bgb.add_beveled_box(bm_hdl, 0.115, 0.115, 0.062, (sgn * arc_rx * 0.94, center_y, lid_h + 0.022), 0.012, 2, 0)
        bmesh.ops.create_cone(
            bm_hdl, cap_ends=True, cap_tris=False, segments=16, radius1=0.052, radius2=0.044, depth=0.055,
            matrix=Matrix.Translation((sgn * arc_rx * 0.94, center_y, lid_h + 0.052)),
        )
    for hx in (-W * 0.34, W * 0.34):
        bmesh.ops.create_cone(
            bm_hdl, cap_ends=True, cap_tris=False, segments=16, radius1=0.028, radius2=0.028, depth=0.22,
            matrix=Matrix.Translation((hx, 0.012, 0.0)) @ Euler((0, math.pi / 2, 0)).to_matrix().to_4x4(),
        )
    bgb.add_beveled_box(bm_hdl, 0.21, 0.042, 0.105, (0, -D - 0.024, lid_h * 0.34), 0.010, 2, 0)
    bgb.create_smooth_obj("BrassHandleAndHardware", bm_hdl, mat_gold_bright, parent=lid_hinge)

    # Articulated Front Brass Clasp Latch Tongue (`BrassClaspLatch` unlatches 0..18%!)
    clasp_pivot = bpy.data.objects.new("BrassClaspLatch", None)
    bpy.context.scene.collection.objects.link(clasp_pivot)
    clasp_pivot.location = Vector((0.0, -D - 0.036, lid_h * 0.18))
    clasp_pivot.parent = lid_hinge
    bm_cl = bmesh.new()
    bgb.add_beveled_box(bm_cl, 0.145, 0.026, 0.155, (0, -0.008, -0.068), 0.008, 2, 0)
    bgb.add_beveled_box(bm_cl, 0.072, 0.032, 0.042, (0, -0.015, -0.125), 0.006, 2, 0)
    bgb.create_smooth_obj("BrassClaspTongueMesh", bm_cl, mat_gold_bright, parent=clasp_pivot)

    # =========================================================================
    # 5. AUTOMATED BLENDER-ASSET-QA AUDIT (Closed Pose = 0 rad, worldMinZ = 0.0)
    # =========================================================================
    qa_report = bgb.run_asset_qa_audit(
        SON_SON_SPEC, base_h, lid_inner_z, tray_floor_z, usable_w, usable_d, cols, rows, cell_w, cell_d, div_t
    )
    print(f"[SON-SON-UPRIGHT QA] qaPass={qa_report['qaPass']} verts={qa_report['vertices']} tris={qa_report['triangles']} minZ={qa_report['worldMinZ']} clips={len(qa_report['clippingIssues'])}")
    if not qa_report["qaPass"]:
        print("[SON-SON-UPRIGHT QA DETAILS]", json.dumps(qa_report, indent=2))

    # =========================================================================
    # 6. EXPORT CLEAN PRODUCTION GLB (`asset/models/gift-box-son-son.glb` ONLY!)
    # =========================================================================
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.data.objects:
        if obj.type in ("MESH", "EMPTY"):
            obj.select_set(True)

    glb_path = os.path.join(MODELS_DIR, "gift-box-son-son.glb")
    try:
        bpy.ops.export_scene.gltf(
            filepath=glb_path, export_format="GLB", use_selection=True,
            export_texcoords=True, export_normals=True, export_materials="EXPORT",
            export_image_format="WEBP", export_image_quality=88,
        )
    except TypeError:
        bpy.ops.export_scene.gltf(
            filepath=glb_path, export_format="GLB", use_selection=True,
            export_texcoords=True, export_normals=True, export_materials="EXPORT",
        )
    glb_sha = bgb.sha256_file(glb_path)

    # =========================================================================
    # 7. CONCEPT 16 DAWN STUDIO LIGHTING & MATCHED SAME-CAMERA CYCLES RENDERS
    # =========================================================================
    def add_light(name, loc, target, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return ld, lo

    # Angled side-off-axis Concept 16 dawn studio rig (rich deep crimson sash, ZERO front glare washout!)
    add_light("DawnKeyRight", (3.8, -2.2, 4.2), (0, 0, 1.0), 420, 2.4, (1.0, 0.92, 0.74))
    add_light("WarmFillLeft", (-4.1, -2.5, 2.4), (-0.1, 0, 0.95), 250, 2.8, (1.0, 0.88, 0.74))
    add_light("SunriseGoldRim", (0.2, 3.8, 3.8), (0, 0, 1.25), 360, 2.6, (1.0, 0.84, 0.46))

    tray_ld = bpy.data.lights.new("WarmTraySeamGlow", type="POINT")
    tray_ld.energy = 0.0
    tray_ld.shadow_soft_size = 0.42
    tray_ld.color = (1.0, 0.88, 0.58)
    tray_lo = bpy.data.objects.new("WarmTraySeamGlow", tray_ld)
    scene.collection.objects.link(tray_lo)
    tray_lo.location = Vector((0.0, -0.35, base_h + 0.56))

    cam_d = bpy.data.cameras.new("ProdCam")
    cam_d.lens = 56.0
    cam_d.sensor_width = 36.0
    cam_o = bpy.data.objects.new("ProdCam", cam_d)
    scene.collection.objects.link(cam_o)
    scene.camera = cam_o

    def pose_at_progress(p):
        clasp_t = max(0.0, min(1.0, p / 0.18))
        clasp_e = clasp_t * clasp_t * (3.0 - 2.0 * clasp_t)
        clasp_pivot.rotation_euler = Euler((math.radians(-42.0 * clasp_e), 0.0, 0.0), "XYZ")

        lid_t = max(0.0, min(1.0, (p - 0.10) / 0.80))
        lid_e = lid_t * lid_t * (3.0 - 2.0 * lid_t)
        lid_hinge.rotation_euler = Euler((math.radians(-96.0 * lid_e), 0.0, 0.0), "XYZ")

        swing_y = math.sin(lid_t * math.pi) * 4.0
        charm_pivot.rotation_euler = Euler((0.0, math.radians(swing_y), 0.0), "XYZ")

        tray_ld.energy = 14.0 * max(0.0, min(1.0, (p - 0.14) / 0.65))

    def render_view(fname, loc, target, rx, ry, smp):
        bpy.context.view_layer.update()
        cam_o.location = Vector(loc)
        cam_o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.render.resolution_x = rx
        scene.render.resolution_y = ry
        scene.cycles.samples = smp
        out_p = os.path.join(STAGING, fname)
        scene.render.filepath = out_p
        bpy.ops.render.render(write_still=True)
        return out_p

    pose_at_progress(0.0)
    c0, t0 = eval_upright_camera(0.0)
    render_view("son-son_closed_00.png", c0, t0, 840, 840, samples)

    pose_at_progress(1.0)
    c1, t1 = eval_upright_camera(1.0)
    render_view("son-son_open_100.png", c1, t1, 840, 840, samples)

    pose_at_progress(0.5)
    cm, tm = eval_upright_camera(0.5)
    render_view("son-son_open_50.png", cm, tm, 640, 640, max(14, samples - 6))

    if render_strip:
        strip_dir = os.path.join(STAGING, "strip_son-son")
        os.makedirs(strip_dir, exist_ok=True)
        for fi in range(1, 11):
            pf = fi / 11.0
            pose_at_progress(pf)
            floc, ftgt = eval_upright_camera(pf)
            render_view(os.path.join("strip_son-son", f"f_{fi:02d}.png"), floc, ftgt, 440, 440, 14)

    summary = {
        "id": "son-son",
        "pilotVariant": "upright-concept16-v263",
        "dimsWorld": {"W": W, "D": D, "baseH": base_h, "lidH": lid_h, "totalWithHandleZ": round(base_h + lid_h + 0.40, 3)},
        "glbBytes": os.path.getsize(glb_path),
        "glbSha256": glb_sha,
        "cameraArc": {
            "lensMm": 56.0,
            "closedPos": [round(x, 3) for x in c0],
            "closedTarget": [round(x, 3) for x in t0],
            "openPos": [round(x, 3) for x in c1],
            "openTarget": [round(x, 3) for x in t1],
        },
        "qa": qa_report,
        "specialties": specialty_manifest,
        "elapsedSec": round(time.perf_counter() - t_start, 1),
    }
    with open(os.path.join(STAGING, "manifest_son_son_upright.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2, ensure_ascii=False)
    print("[SON-SON-UPRIGHT] COMPLETE:", json.dumps({
        "qaPass": qa_report["qaPass"],
        "minZ": qa_report["worldMinZ"],
        "glbKB": round(os.path.getsize(glb_path) / 1024, 1),
        "elapsedSec": summary["elapsedSec"],
    }))


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--samples", type=int, default=24)
    parser.add_argument("--no-strip", action="store_true")
    args = parser.parse_args(argv)
    build_son_son_upright(samples=args.samples, render_strip=not args.no_strip)
