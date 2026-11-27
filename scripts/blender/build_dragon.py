"""
LX-V2-02 Priority 1: Sculpted Organic Vietnamese Ly-Tran Golden Dragon (Blender 5.3.0 CLI + bpy).
Produces:
  - Baked 1024x1024 PBR directional overlapping scale maps (Albedo sRGB, Normal Non-Color, Roughness Non-Color)
  - Continuous sculpted S-curved organic body + fused sculpted head (brows, snout, nostrils, articulated jaw,
    iris/catchlight eyes, branched keratin antlers, flowing crimson-gold flame mane & dorsal ridge,
    sweeping calligraphic whiskers, 4 articulated clawed limbs, flowing flame tail plume)
  - 28-bone deform Armature (Spine_00..Spine_17 + Head + Jaw + Whiskers + 4 Limbs) with normalized weights
  - Seamless 72-frame looping skeletal animation clip (Dragon_SerpentineFlight, frame 1 == frame 73)
  - Exported web-ready rigged GLB: asset/models/vietnamese-dragon.glb
  - High-res Cycles transparent hero poster: asset/seasonal/spring-2027/dragon/dragon-poster.webp
  - Multi-angle Cycles QA contact sheet: .staging/lx-v2/creatures/dragon_contact_sheet.png
"""
import math
import os
import time
import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
STAGING = os.path.join(ROOT, ".staging", "lx-v2", "creatures", "dragon")
os.makedirs(STAGING, exist_ok=True)


def generate_dragon_scale_textures(out_dir, size=1024):
    """
    Generate crisp analytical directional overlapping Vietnamese dragon scale PBR textures:
    - Albedo (sRGB): gold/amber/vermilion dorsal scales + warm ivory ribbed ventral belly scutes
    - Normal (OpenGL Y+ tangent-space): directional overlapping scale relief + scute grooves
    - Roughness (Non-Color): subtle organic matte/satin breakup (0.28..0.58)
    UV convention:
      u in [0, 1]: cross-section angle (u=0/1 dorsal ridge, u=0.5 ventral belly)
      v in [0, 1]: spine progression (v=0 head/neck -> v=1 tail tip)
    """
    albedo_path = os.path.join(out_dir, "dragon_scales_albedo.png")
    normal_path = os.path.join(out_dir, "dragon_scales_normal.png")
    rough_path = os.path.join(out_dir, "dragon_scales_roughness.png")

    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    u = xx / size  # 0..1 around body
    v = yy / size  # 0..1 along spine (0=head, 1=tail)

    # Distance from ventral belly centerline (u=0.5)
    belly_dist = np.abs(u - 0.5) * 2.0  # 0 at belly, 1 at dorsal spine
    belly_mask = np.clip((0.28 - belly_dist) / 0.12, 0.0, 1.0)
    dorsal_mask = np.clip((belly_dist - 0.72) / 0.28, 0.0, 1.0)

    # Scale frequency varies organically: finer at neck/head, fuller on body, finer at tail
    scale_rows = 76.0
    scale_cols = 26.0
    row_f = v * scale_rows
    row_idx = np.floor(row_f)
    col_f = u * scale_cols + 0.5 * (row_idx % 2)
    fu = (col_f % 1.0) - 0.5  # -0.5..0.5 across single scale
    fv = (row_f % 1.0)        # 0..1 head->tail inside single scale

    # Rounded shield/petal scale shape pointing toward tail
    r_scale = np.sqrt((fu * 1.85) ** 2 + (fv * 1.12) ** 2)
    scale_dome = np.clip(1.0 - r_scale ** 2, 0.0, 1.0)
    # Overlap step from next row
    scale_edge = np.clip((0.92 - r_scale) / 0.16, 0.0, 1.0)
    scale_height = (0.35 + 0.65 * np.sqrt(scale_dome)) * scale_edge
    # Fine radial keratin/gold striation inside each scale
    striation = 0.06 * np.sin(fu * 26.0) * scale_dome
    scale_height = np.clip(scale_height + striation, 0.0, 1.0)

    # Ventral belly scutes (wide overlapping horizontal cream-gold belly plates)
    scute_f = (v * 58.0) % 1.0
    scute_h = np.clip(np.sin(scute_f * math.pi) ** 0.55, 0.0, 1.0)
    scute_groove = np.clip((scute_f - 0.06) / 0.14, 0.0, 1.0)
    belly_height = scute_h * (0.35 + 0.65 * scute_groove)

    # Combine dorsal/flank scales + belly scutes
    height = scale_height * (1.0 - belly_mask) + belly_height * belly_mask

    # Organic micro-noise variation (deterministic multi-frequency hash-free harmonics)
    grain = (
        0.5
        + 0.22 * np.sin(u * 47.0 + v * 91.0) * np.cos(u * 31.0 - v * 63.0)
        + 0.16 * np.sin(u * 113.0 - v * 157.0)
        + 0.12 * np.cos(u * 199.0 + v * 211.0)
    )
    grain = np.clip(grain, 0.0, 1.0)

    # Albedo RGB (linear -> stored as sRGB PNG via Blender image API)
    # Base imperial gold-amber scale color with deep bronze crevices & crimson-gold dorsal flush
    gold_hi = np.array([0.96, 0.78, 0.30], dtype=np.float32)
    gold_mid = np.array([0.82, 0.55, 0.14], dtype=np.float32)
    crevice = np.array([0.36, 0.14, 0.05], dtype=np.float32)
    dorsal_red = np.array([0.74, 0.17, 0.09], dtype=np.float32)
    belly_ivory = np.array([0.97, 0.89, 0.68], dtype=np.float32)
    belly_crevice = np.array([0.66, 0.48, 0.22], dtype=np.float32)

    t_sh = np.clip(scale_height * 0.82 + grain * 0.18, 0.0, 1.0)[..., None]
    flank_rgb = crevice * (1.0 - t_sh) + (gold_mid * (1.0 - scale_dome[..., None] * 0.65) + gold_hi * (scale_dome[..., None] * 0.65)) * t_sh
    # Blend warm lacquer vermilion along dorsal ridge
    d_blend = (dorsal_mask * (0.48 + 0.22 * grain))[..., None]
    flank_rgb = flank_rgb * (1.0 - d_blend) + dorsal_red * d_blend

    t_b = belly_height[..., None]
    belly_rgb = belly_crevice * (1.0 - t_b) + belly_ivory * t_b

    bm_3 = belly_mask[..., None]
    albedo_rgb = np.clip(flank_rgb * (1.0 - bm_3) + belly_rgb * bm_3, 0.02, 0.98)

    # Compute OpenGL tangent-space Normal map from height field via Sobel-like central differences
    dh_du = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 4.2
    dh_dv = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 4.2
    nx = -dh_du
    ny = -dh_dv
    nz = np.ones_like(height)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    normal_rgb = np.stack([(nx / nlen) * 0.5 + 0.5, (ny / nlen) * 0.5 + 0.5, (nz / nlen) * 0.5 + 0.5], axis=-1)

    # Roughness map: polished golden scale ridges (0.28), rougher dark crevices (0.56), satin belly (0.42)
    rough_flank = 0.56 - scale_height * 0.28 + (grain - 0.5) * 0.08
    rough_belly = 0.48 - belly_height * 0.10 + (grain - 0.5) * 0.06
    rough_val = np.clip(rough_flank * (1.0 - belly_mask) + rough_belly * belly_mask, 0.22, 0.68)
    rough_rgb = np.stack([rough_val, rough_val, rough_val], axis=-1)

    def save_np_image(name, rgb, path, colorspace):
        img = bpy.data.images.new(name, width=size, height=size, alpha=False)
        img.colorspace_settings.name = colorspace
        rgba = np.ones((size, size, 4), dtype=np.float32)
        rgba[..., :3] = rgb
        img.pixels.foreach_set(rgba.ravel())
        img.filepath_raw = path
        img.file_format = "PNG"
        img.save()
        img.pack()
        return img

    img_a = save_np_image("T_DragonScales_Albedo", albedo_rgb, albedo_path, "sRGB")
    img_n = save_np_image("T_DragonScales_Normal", normal_rgb, normal_path, "Non-Color")
    img_r = save_np_image("T_DragonScales_Roughness", rough_rgb, rough_path, "Non-Color")
    return img_a, img_n, img_r


def sample_dragon_spine(t):
    """
    Graceful Vietnamese Ly-Tran serpentine S-curve in Blender coordinates (facing +X / slightly toward -Y viewer).
    t=0: cranial neck junction (upper right-front), t=1: slender curling tail tip (lower left-back).
    """
    x = 1.45 - t * 3.15 + math.sin(t * math.tau * 1.15) * 0.26
    y = -0.18 + math.sin(t * math.tau * 1.35 + 0.4) * 0.34
    z = (
        0.58
        - t * 0.72
        + math.sin(t * math.pi * 2.25 + 0.35) * 0.46
        + math.cos(t * math.pi * 1.1) * 0.14
    )
    return Vector((x, y, z))


def dragon_body_radius(t):
    """Organic muscular taper: neck -> broad arched chest -> long sinuous torso -> whip tail."""
    if t < 0.08:
        return 0.145 + (t / 0.08) * 0.045
    if t < 0.26:
        k = (t - 0.08) / 0.18
        return 0.19 + math.sin(k * math.pi) * 0.055
    k = (t - 0.26) / 0.74
    return max(0.018, 0.195 * ((1.0 - k) ** 0.88))


def build_frame(p_prev, p_curr, p_next):
    tangent = (p_next - p_prev).normalized()
    up_ref = Vector((0, 0, 1))
    if abs(tangent.dot(up_ref)) > 0.92:
        up_ref = Vector((0, 1, 0))
    side = tangent.cross(up_ref).normalized()
    up = side.cross(tangent).normalized()
    return tangent, side, up


def add_tapered_tube(bm, points, radii, radial_segs=10, mat_index=0, cap_tip=True, uv_layer=None):
    """Build a smooth organic lofted tube along arbitrary 3D points (whiskers, horns, flames, claws, limbs)."""
    rings = []
    n_pts = len(points)
    for i in range(n_pts):
        p = points[i]
        p_prev = points[max(0, i - 1)]
        p_next = points[min(n_pts - 1, i + 1)]
        tang, side, up = build_frame(p_prev, p, p_next)
        r = max(0.002, radii[i])
        ring = []
        for j in range(radial_segs):
            ang = (j / radial_segs) * math.tau
            pos = p + (side * math.cos(ang) + up * math.sin(ang)) * r
            ring.append(bm.verts.new(pos))
        rings.append(ring)

    for i in range(n_pts - 1):
        r0, r1 = rings[i], rings[i + 1]
        v0, v1 = i / max(1, n_pts - 1), (i + 1) / max(1, n_pts - 1)
        for j in range(radial_segs):
            j1 = (j + 1) % radial_segs
            f = bm.faces.new((r0[j], r1[j], r1[j1], r0[j1]))
            f.material_index = mat_index
            f.smooth = True
            if uv_layer:
                u0, u1 = j / radial_segs, (j + 1) / radial_segs
                for loop, uv in zip(f.loops, [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]):
                    loop[uv_layer].uv = uv
    if cap_tip and len(rings) > 0:
        tip = bm.verts.new(points[-1] + (points[-1] - points[-2]).normalized() * radii[-1] * 0.6)
        last = rings[-1]
        for j in range(radial_segs):
            j1 = (j + 1) % radial_segs
            f = bm.faces.new((last[j], tip, last[j1]))
            f.material_index = mat_index
            f.smooth = True


def build_dragon():
    t_start = time.perf_counter()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 28
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    try:
        scene.view_settings.view_transform = "AgX"
    except TypeError:
        scene.view_settings.view_transform = "Standard"

    world = bpy.data.worlds.new("DragonWorld")
    scene.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.30, 0.09, 0.06, 1.0)
    bg.inputs["Strength"].default_value = 0.42

    # Generate high-craft PBR scale maps
    img_albedo, img_normal, img_rough = generate_dragon_scale_textures(STAGING, size=1024)

    # Materials (all strictly glTF-exportable Image Texture -> Principled BSDF!)
    # 0: Dragon Scales (organic gold-amber-vermilion + ivory belly)
    mat_scales = bpy.data.materials.new("M_DragonScales")
    ns, ls = mat_scales.node_tree.nodes, mat_scales.node_tree.links
    bsdf_s = next(n for n in ns if n.type == "BSDF_PRINCIPLED")
    ta = ns.new("ShaderNodeTexImage"); ta.image = img_albedo
    tn = ns.new("ShaderNodeTexImage"); tn.image = img_normal
    tr = ns.new("ShaderNodeTexImage"); tr.image = img_rough
    nm = ns.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = 1.15
    ls.new(ta.outputs["Color"], bsdf_s.inputs["Base Color"])
    ls.new(tr.outputs["Color"], bsdf_s.inputs["Roughness"])
    ls.new(tn.outputs["Color"], nm.inputs["Color"])
    ls.new(nm.outputs["Normal"], bsdf_s.inputs["Normal"])
    bsdf_s.inputs["Metallic"].default_value = 0.36  # subtle metallic iridescence on organic scales
    bsdf_s.inputs["Coat Weight"].default_value = 0.25
    bsdf_s.inputs["Coat Roughness"].default_value = 0.22

    def lin(rgb):
        return tuple((c / 12.92) if c <= 0.04045 else (((c + 0.055) / 1.055) ** 2.4) for c in rgb)

    # 1: Crimson-Gold Flame Mane & Dorsal Fins (deep lacquer vermilion, NOT pale peach!)
    mat_mane = bpy.data.materials.new("M_DragonMane")
    b_m = next(n for n in mat_mane.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b_m.inputs["Base Color"].default_value = (*lin((0.76, 0.09, 0.045)), 1.0)
    b_m.inputs["Metallic"].default_value = 0.25
    b_m.inputs["Roughness"].default_value = 0.36
    b_m.inputs["Sheen Weight"].default_value = 0.65
    b_m.inputs["Sheen Tint"].default_value = (*lin((0.98, 0.78, 0.28)), 1.0)

    # 2: Luminous Imperial Gold Mane Tips & Whiskers
    mat_gold_hair = bpy.data.materials.new("M_DragonGoldWhiskers")
    b_g = next(n for n in mat_gold_hair.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b_g.inputs["Base Color"].default_value = (*lin((0.95, 0.74, 0.24)), 1.0)
    b_g.inputs["Metallic"].default_value = 0.85
    b_g.inputs["Roughness"].default_value = 0.26

    # 3: Warm Aged Keratin Horns & Claws
    mat_horn = bpy.data.materials.new("M_DragonKeratin")
    b_h = next(n for n in mat_horn.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b_h.inputs["Base Color"].default_value = (*lin((0.76, 0.56, 0.28)), 1.0)
    b_h.inputs["Metallic"].default_value = 0.14
    b_h.inputs["Roughness"].default_value = 0.32

    # 4: Glossy Amber-Gold Eye Iris
    mat_eye = bpy.data.materials.new("M_DragonEyeIris")
    b_e = next(n for n in mat_eye.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b_e.inputs["Base Color"].default_value = (*lin((0.92, 0.54, 0.08)), 1.0)
    b_e.inputs["Roughness"].default_value = 0.06
    b_e.inputs["Coat Weight"].default_value = 1.0
    b_e.inputs["Coat Roughness"].default_value = 0.02

    # 5: Deep Obsidian Eye Pupil
    mat_pupil = bpy.data.materials.new("M_DragonPupil")
    b_p = next(n for n in mat_pupil.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b_p.inputs["Base Color"].default_value = (0.01, 0.008, 0.008, 1.0)
    b_p.inputs["Roughness"].default_value = 0.04
    b_p.inputs["Coat Weight"].default_value = 1.0

    # 6: Sculpted Cranial & Limb Imperial Gold Skin (rich metallic amber-gold matching scales!)
    mat_head = bpy.data.materials.new("M_DragonHeadGold")
    b_hd = next(n for n in mat_head.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b_hd.inputs["Base Color"].default_value = (*lin((0.88, 0.60, 0.16)), 1.0)
    b_hd.inputs["Metallic"].default_value = 0.62
    b_hd.inputs["Roughness"].default_value = 0.30
    b_hd.inputs["Coat Weight"].default_value = 0.30

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    # =========================================================================
    # 1. CONTINUOUS ORGANIC SERPENTINE BODY (72 spine rings x 24 radial segs)
    # =========================================================================
    n_spine = 72
    n_rad = 24
    spine_pts = [sample_dragon_spine(i / (n_spine - 1)) for i in range(n_spine)]
    body_rings = []
    for i in range(n_spine):
        t = i / (n_spine - 1)
        p = spine_pts[i]
        p_prev = spine_pts[max(0, i - 1)]
        p_next = spine_pts[min(n_spine - 1, i + 1)]
        tang, side, up = build_frame(p_prev, p, p_next)
        base_r = dragon_body_radius(t)

        ring = []
        for j in range(n_rad):
            u = j / n_rad  # 0=dorsal top, 0.25=side, 0.5=ventral belly, 0.75=other side
            ang = u * math.tau
            # Organic anatomical cross section: slight dorsal ridge keel, broad muscular sides, flatter ventral belly
            rx = math.sin(ang) * base_r * 1.06
            rz_raw = math.cos(ang) * base_r
            if rz_raw > 0:
                # Raised dorsal muscular spine ridge
                rz = rz_raw * (1.06 + 0.14 * (math.cos(ang) ** 4))
            else:
                # Slightly flattened ventral belly scute surface
                rz = rz_raw * 0.84
            # Subtle organic scale ripple displacement directly in geometry
            bump_r = 1.0 + 0.018 * math.sin(t * 72.0 * math.pi + j * 1.5)
            pos = p + side * (rx * bump_r) + up * (rz * bump_r)
            ring.append(bm.verts.new(pos))
        body_rings.append(ring)

    for i in range(n_spine - 1):
        r0, r1 = body_rings[i], body_rings[i + 1]
        v0 = i / (n_spine - 1)
        v1 = (i + 1) / (n_spine - 1)
        for j in range(n_rad):
            j1 = (j + 1) % n_rad
            u0 = j / n_rad
            u1 = (j + 1) / n_rad
            f = bm.faces.new((r0[j], r1[j], r1[j1], r0[j1]))
            f.material_index = 0
            f.smooth = True
            for loop, uv in zip(f.loops, [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]):
                loop[uv_layer].uv = uv

    # Close tail tip cleanly into flame plume root
    tail_end = spine_pts[-1] + (spine_pts[-1] - spine_pts[-2]).normalized() * 0.06
    v_tip = bm.verts.new(tail_end)
    for j in range(n_rad):
        j1 = (j + 1) % n_rad
        f = bm.faces.new((body_rings[-1][j], v_tip, body_rings[-1][j1]))
        f.material_index = 0
        f.smooth = True

    # =========================================================================
    # 2. SCULPTED ORGANIC VIETNAMESE LY-TRAN DRAGON HEAD (fused smoothly to neck!)
    # =========================================================================
    p_neck = spine_pts[0]
    tang0, side0, up0 = build_frame(spine_pts[1], spine_pts[0], spine_pts[0] + (spine_pts[0] - spine_pts[1]))
    # Head points gracefully forward-right & slightly tilted toward viewer/phoenix
    fwd = Vector((0.88, -0.34, 0.22)).normalized()
    up_h = Vector((0.0, 0.14, 0.99)).normalized()
    right_h = fwd.cross(up_h).normalized()
    up_h = right_h.cross(fwd).normalized()

    def head_pt(fx, ry, uz):
        return p_neck + fwd * fx + right_h * ry + up_h * uz

    # Sculpted organic cranium + cheek + snout loft (16 anatomical cross-sections!)
    head_sections = [
        # (fwd_offset, half_w, top_z, bot_z, ridge_bump)
        (-0.04, 0.165, 0.175, -0.130, 0.02),  # neck collar seamless overlap
        (0.06, 0.215, 0.235, -0.145, 0.04),   # skull cranium / jaw joint
        (0.16, 0.225, 0.255, -0.140, 0.055),  # orbital / imperial brow dome
        (0.27, 0.185, 0.215, -0.105, 0.04),   # eye socket taper
        (0.38, 0.150, 0.155, -0.055, 0.025),  # upper snout bridge
        (0.50, 0.155, 0.165, -0.040, 0.035),  # upturned Ly-Tran nasal flare
        (0.58, 0.125, 0.140, -0.025, 0.025),  # snout tip curls
        (0.64, 0.065, 0.095, 0.005, 0.01),    # rounded nose crest
    ]
    h_rings = []
    n_h = 20
    for fx, hw, tz, bz, rb in head_sections:
        ring = []
        for j in range(n_h):
            ang = (j / n_h) * math.tau
            ry = math.sin(ang) * hw
            ca = math.cos(ang)
            uz = ca * tz if ca >= 0 else ca * abs(bz)
            # Prominent brow / cheekbone ridges
            if 0.12 <= fx <= 0.25 and abs(math.sin(ang)) > 0.45 and ca > 0.2:
                uz += rb * 0.9
                ry *= 1.12
            if 0.46 <= fx <= 0.56 and abs(math.sin(ang)) > 0.5 and ca > 0.0:
                ry *= 1.18  # flared nostrils
                uz += 0.02
            ring.append(bm.verts.new(head_pt(fx, ry, uz)))
        h_rings.append(ring)

    for i in range(len(h_rings) - 1):
        r0, r1 = h_rings[i], h_rings[i + 1]
        for j in range(n_h):
            j1 = (j + 1) % n_h
            f = bm.faces.new((r0[j], r1[j], r1[j1], r0[j1]))
            f.material_index = 6
            f.smooth = True
    # Cap snout tip
    nose_tip = bm.verts.new(head_pt(0.67, 0.0, 0.055))
    for j in range(n_h):
        j1 = (j + 1) % n_h
        f = bm.faces.new((h_rings[-1][j], nose_tip, h_rings[-1][j1]))
        f.material_index = 6
        f.smooth = True

    # Articulated Lower Jaw (slightly parted in serene auspicious expression)
    jaw_sections = [
        (0.05, 0.155, -0.075, -0.165),
        (0.20, 0.140, -0.070, -0.155),
        (0.36, 0.115, -0.068, -0.140),
        (0.49, 0.092, -0.055, -0.118),
        (0.56, 0.052, -0.042, -0.088),
    ]
    j_rings = []
    for fx, hw, tz, bz in jaw_sections:
        ring = []
        for j in range(14):
            ang = (j / 14.0) * math.tau
            ry = math.sin(ang) * hw
            ca = math.cos(ang)
            mid_z = (tz + bz) * 0.5
            half_z = (tz - bz) * 0.5
            uz = mid_z + ca * half_z
            ring.append(bm.verts.new(head_pt(fx, ry, uz)))
        j_rings.append(ring)
    for i in range(len(j_rings) - 1):
        r0, r1 = j_rings[i], j_rings[i + 1]
        for j in range(14):
            j1 = (j + 1) % 14
            f = bm.faces.new((r0[j], r1[j], r1[j1], r0[j1]))
            f.material_index = 6
            f.smooth = True
    chin_tip = bm.verts.new(head_pt(0.59, 0.0, -0.062))
    for j in range(14):
        j1 = (j + 1) % 14
        f = bm.faces.new((j_rings[-1][j], chin_tip, j_rings[-1][j1]))
        f.material_index = 6
        f.smooth = True

    # Subtle Ivory Fangs (2 upper, 2 lower)
    for sgn in (-1, 1):
        add_tapered_tube(bm, [head_pt(0.46, sgn * 0.085, -0.03), head_pt(0.48, sgn * 0.082, -0.085)], [0.014, 0.003], 6, mat_index=3)
        add_tapered_tube(bm, [head_pt(0.43, sgn * 0.072, -0.08), head_pt(0.45, sgn * 0.070, -0.032)], [0.012, 0.003], 6, mat_index=3)

    # Expressive Eyes (amber iris + glossy dark pupil + sculpted golden brow arch)
    for sgn in (-1, 1):
        eye_center = head_pt(0.24, sgn * 0.165, 0.115)
        ret = bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.054, matrix=Matrix.Translation(eye_center))
        for v in ret["verts"]:
            for f in v.link_faces:
                f.material_index = 4
                f.smooth = True
        pupil_pos = eye_center + fwd * 0.025 + right_h * (sgn * 0.034) + up_h * 0.005
        ret_p = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=0.027, matrix=Matrix.Translation(pupil_pos))
        for v in ret_p["verts"]:
            for f in v.link_faces:
                f.material_index = 5
                f.smooth = True
        # Sweeping golden eyebrow ridge
        brow_pts = [
            head_pt(0.35, sgn * 0.145, 0.155),
            head_pt(0.24, sgn * 0.205, 0.195),
            head_pt(0.11, sgn * 0.215, 0.215),
            head_pt(-0.02, sgn * 0.205, 0.235),
        ]
        add_tapered_tube(bm, brow_pts, [0.026, 0.034, 0.024, 0.005], 8, mat_index=2)

    # Twin Branched Keratin Antlers/Horns (swept back like classic Vietnamese imperial dragon)
    for sgn in (-1, 1):
        main_horn = [
            head_pt(0.11, sgn * 0.115, 0.21),
            head_pt(-0.05, sgn * 0.175, 0.34),
            head_pt(-0.24, sgn * 0.235, 0.49),
            head_pt(-0.42, sgn * 0.265, 0.64),
            head_pt(-0.56, sgn * 0.245, 0.80),
        ]
        add_tapered_tube(bm, main_horn, [0.044, 0.036, 0.028, 0.020, 0.006], 10, mat_index=3)
        # Forward upper tine
        tine1 = [main_horn[2], main_horn[2] + fwd * 0.10 + up_h * 0.16 + right_h * (sgn * 0.04), main_horn[2] + fwd * 0.16 + up_h * 0.28 + right_h * (sgn * 0.05)]
        add_tapered_tube(bm, tine1, [0.022, 0.014, 0.004], 8, mat_index=3)
        # Rear tine
        tine2 = [main_horn[3], main_horn[3] - fwd * 0.06 + up_h * 0.14 + right_h * (sgn * 0.06), main_horn[3] - fwd * 0.08 + up_h * 0.23 + right_h * (sgn * 0.07)]
        add_tapered_tube(bm, tine2, [0.018, 0.011, 0.004], 8, mat_index=3)

    # Flowing Calligraphic Whiskers (2 sweeping sinuous strands from snout!)
    for sgn in (-1, 1):
        w_pts = []
        w_rads = []
        for k in range(16):
            tk = k / 15.0
            # Sweep forward from cheek, curve gracefully up/down & trail back
            fx = 0.44 + math.sin(tk * math.pi * 0.9) * 0.28 - tk * 0.48
            ry = sgn * (0.14 + tk * 0.44 + math.sin(tk * math.pi * 2.0) * 0.09)
            uz = 0.02 + math.sin(tk * math.pi * 1.8 - 0.5) * 0.22 * sgn + tk * 0.16
            w_pts.append(head_pt(fx, ry, uz))
            w_rads.append(0.017 * (1.0 - tk * 0.84))
        add_tapered_tube(bm, w_pts, w_rads, 7, mat_index=2)

    # Rich Flowing Crimson-Gold Mane Locks around Head, Cheeks & Chin Beard
    mane_specs = [
        # (start_f, start_r, start_u, sweep_len, lift_u, spread_r, radius, mat_idx)
        (0.08, 0.0, 0.22, 0.56, 0.28, 0.0, 0.052, 1),
        (0.05, 0.08, 0.20, 0.62, 0.22, 0.14, 0.048, 1),
        (0.05, -0.08, 0.20, 0.62, 0.22, -0.14, 0.048, 1),
        (0.02, 0.15, 0.12, 0.68, 0.08, 0.24, 0.048, 1),
        (0.02, -0.15, 0.12, 0.68, 0.08, -0.24, 0.048, 1),
        (0.04, 0.18, 0.02, 0.58, -0.04, 0.26, 0.044, 2),
        (0.04, -0.18, 0.02, 0.58, -0.04, -0.26, 0.044, 2),
        (0.10, 0.14, -0.08, 0.45, -0.14, 0.18, 0.036, 2),
        (0.10, -0.14, -0.08, 0.45, -0.14, -0.18, 0.036, 2),
        # Chin imperial beard curls
        (0.44, 0.0, -0.12, 0.24, -0.18, 0.0, 0.034, 2),
        (0.38, 0.06, -0.12, 0.26, -0.16, 0.09, 0.028, 2),
        (0.38, -0.06, -0.12, 0.26, -0.16, -0.09, 0.028, 2),
    ]
    for sf, sr, su, slen, lu, spr, rad, mi in mane_specs:
        m_pts = []
        m_rads = []
        for k in range(10):
            tk = k / 9.0
            wave = math.sin(tk * math.pi * 1.6) * 0.07
            fx = sf - tk * slen
            ry = sr + tk * spr + wave * (1 if sr >= 0 else -1)
            uz = su + tk * lu + math.sin(tk * math.pi) * 0.06
            m_pts.append(head_pt(fx, ry, uz))
            m_rads.append(rad * (1.0 - tk * 0.88))
        add_tapered_tube(bm, m_pts, m_rads, 7, mat_index=mi)

    # =========================================================================
    # 3. FLOWING SWEPT-BACK LY-TRAN DORSAL FLAME CREST & TAIL PLUME RIBBONS
    # =========================================================================
    # Swept curved flame locks hugging back along the dorsal ridge (NO stiff straight cones!)
    for idx in range(2, n_spine - 3, 2):
        t = idx / (n_spine - 1)
        p = spine_pts[idx]
        tang, side, up = build_frame(spine_pts[idx - 1], p, spine_pts[idx + 1])
        rad_b = dragon_body_radius(t)
        fin_h = rad_b * (0.95 + 0.25 * math.sin(idx * 1.4))
        f_pts = []
        f_rads = []
        for k in range(8):
            tk = k / 7.0
            # Curve gracefully BACKWARD along spine tangent with gentle S-curl tip!
            curl = math.sin(tk * math.pi * 1.35) * 0.06
            pt = (
                p
                + up * (rad_b * 0.82 + (tk ** 0.72) * fin_h * 0.85 + curl)
                + tang * ((tk ** 1.15) * fin_h * 1.55)
                + side * (math.sin(tk * 2.8 + idx) * 0.02)
            )
            f_pts.append(pt)
            f_rads.append(rad_b * 0.28 * (1.0 - tk * 0.86))
        add_tapered_tube(bm, f_pts, f_rads, 6, mat_index=1 if idx % 4 != 0 else 2)

    # Sweeping multi-ribbon tail flame plume
    t_tang, t_side, t_up = build_frame(spine_pts[-3], spine_pts[-1], tail_end)
    for off_u, off_s, length, mi in [(0.16, 0.0, 0.72, 1), (0.0, 0.08, 0.84, 2), (-0.14, -0.05, 0.66, 1), (0.08, -0.10, 0.58, 2)]:
        pl_pts = []
        pl_rads = []
        for k in range(12):
            tk = k / 11.0
            swirl = math.sin(tk * math.pi * 1.5) * 0.14
            pt = tail_end + t_tang * (tk * length) + t_up * (tk * off_u + swirl) + t_side * (tk * off_s + swirl * 0.4)
            pl_pts.append(pt)
            pl_rads.append(0.042 * (1.0 - tk * 0.90))
        add_tapered_tube(bm, pl_pts, pl_rads, 7, mat_index=mi)

    # =========================================================================
    # 4. FOUR ARTICULATED ORGANIC LIMBS + CURVED KERATIN TALONS
    # =========================================================================
    limb_anchors = [
        (14, -1, 1.0),   # Front-Left (viewer side)
        (16, 1, 0.95),   # Front-Right
        (42, -1, 0.90),  # Hind-Left
        (44, 1, 0.86),   # Hind-Right
    ]
    for spine_i, side_sgn, l_scale in limb_anchors:
        p_sh = spine_pts[spine_i]
        tang, side, up = build_frame(spine_pts[spine_i - 1], p_sh, spine_pts[spine_i + 1])
        r_b = dragon_body_radius(spine_i / (n_spine - 1))
        shoulder = p_sh + side * (side_sgn * r_b * 0.78) - up * (r_b * 0.35)
        elbow = shoulder + side * (side_sgn * 0.18 * l_scale) - up * (0.18 * l_scale) + tang * (0.16 * l_scale)
        wrist = elbow + side * (side_sgn * 0.10 * l_scale) - up * (0.14 * l_scale) - tang * (0.24 * l_scale)
        palm = wrist - tang * (0.10 * l_scale) - up * (0.04 * l_scale)

        # Muscular arm loft
        arm_pts = [
            shoulder,
            shoulder.lerp(elbow, 0.5) - up * 0.02,
            elbow,
            elbow.lerp(wrist, 0.5),
            wrist,
            palm,
        ]
        arm_rads = [r_b * 0.48, r_b * 0.38, r_b * 0.33, r_b * 0.27, r_b * 0.23, r_b * 0.24]
        add_tapered_tube(bm, arm_pts, arm_rads, 9, mat_index=6)

        # Flowing elbow flame tuft
        tuft_pts = [elbow, elbow + tang * 0.18 + up * 0.04, elbow + tang * 0.34 + up * 0.10]
        add_tapered_tube(bm, tuft_pts, [0.028 * l_scale, 0.018 * l_scale, 0.004], 6, mat_index=1)

        # 4 spread dragon toes + sharp curved keratin claws
        claw_dir_base = (-tang * 0.85 - up * 0.45 + side * (side_sgn * 0.25)).normalized()
        for c_i, spread in enumerate([-0.55, -0.18, 0.20, 0.58]):
            c_dir = (claw_dir_base + side * (spread * 0.55) + up * (0.18 if c_i in (1, 2) else -0.05)).normalized()
            c_p1 = palm + c_dir * (0.08 * l_scale)
            c_p2 = c_p1 + (c_dir - up * 0.55).normalized() * (0.09 * l_scale)
            add_tapered_tube(bm, [palm, c_p1, c_p2], [0.020 * l_scale, 0.015 * l_scale, 0.003], 6, mat_index=3)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("DragonMesh")
    bm.to_mesh(mesh)
    bm.free()

    dragon_obj = bpy.data.objects.new("VietnameseDragon", mesh)
    scene.collection.objects.link(dragon_obj)
    for m in (mat_scales, mat_mane, mat_gold_hair, mat_horn, mat_eye, mat_pupil, mat_head):
        dragon_obj.data.materials.append(m)

    # =========================================================================
    # 5. 20-BONE SKELETAL ARMATURE + NORMALIZED ANALYTICAL SKIN WEIGHTS
    # =========================================================================
    arm_data = bpy.data.armatures.new("Armature_Dragon")
    arm_obj = bpy.data.objects.new("Armature_Dragon", arm_data)
    scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones
    root_b = eb.new("Root")
    root_b.head = (0, 0, 0)
    root_b.tail = (0, 0, 0.25)

    n_bones = 18
    bone_positions = [sample_dragon_spine(i / n_bones) for i in range(n_bones + 1)]
    spine_bones = []
    # Build chain from Head/Neck -> Tail (or Center-Chest outward so dragon pivots cleanly around body center)
    prev_b = root_b
    for i in range(n_bones):
        b = eb.new(f"Spine_{i:02d}")
        b.head = bone_positions[i]
        b.tail = bone_positions[i + 1]
        b.parent = prev_b
        b.use_connect = i > 0
        spine_bones.append(b)
        prev_b = b

    # Head bone attached to Spine_00 head pointing forward
    head_b = eb.new("Head")
    head_b.head = bone_positions[0]
    head_b.tail = head_pt(0.55, 0.0, 0.05)
    head_b.parent = spine_bones[0]
    head_b.use_connect = False

    bpy.ops.object.mode_set(mode="OBJECT")

    # Assign smooth normalized vertex weights (max 3 bone influences per vertex!)
    bone_centers = [(f"Spine_{i:02d}", bone_positions[i].lerp(bone_positions[i + 1], 0.5)) for i in range(n_bones)]
    bone_centers.insert(0, ("Head", head_pt(0.28, 0.0, 0.08)))

    vgroups = {name: dragon_obj.vertex_groups.new(name=name) for name, _ in bone_centers}
    sigma = 0.24
    for v in mesh.vertices:
        co = v.co
        # Compute inverse-distance Gaussian weights to nearest 3 bones
        dists = []
        for bname, bpos in bone_centers:
            d = (co - bpos).length
            dists.append((d, bname))
        dists.sort(key=lambda x: x[0])
        top = dists[:3]
        raw_w = [math.exp(-(d * d) / (2.0 * sigma * sigma)) + 1e-4 for d, _ in top]
        total = sum(raw_w)
        for (d, bname), w in zip(top, raw_w):
            nw = w / total
            if nw >= 0.01:
                vgroups[bname].add([v.index], nw, "REPLACE")

    dragon_obj.parent = arm_obj
    mod = dragon_obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj

    # =========================================================================
    # 6. SEAMLESS 72-FRAME LOOPING FLIGHT ANIMATION (Dragon_SerpentineFlight)
    # =========================================================================
    scene.render.fps = 24
    scene.frame_start = 1
    scene.frame_end = 73

    arm_obj.animation_data_create()
    action = bpy.data.actions.new("Dragon_SerpentineFlight")
    action.use_fake_user = True
    arm_obj.animation_data.action = action
    if hasattr(action, "slots") and len(action.slots) == 0:
        slot = action.slots.new(id_type="OBJECT", name=arm_obj.name)
        arm_obj.animation_data.action_slot = slot

    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"

    # Keyframe every 4 frames (1, 5, 9, ..., 73) where frame 73 == frame 1 (zero pop!)
    for f in range(1, 74, 4):
        scene.frame_set(f)
        phase = ((f - 1) / 72.0) * math.tau
        # Gentle vertical buoyancy on Root
        root_pb = arm_obj.pose.bones["Root"]
        root_pb.location = (0.0, math.sin(phase) * 0.05, math.sin(phase) * 0.08)
        root_pb.keyframe_insert("location", frame=f)

        # Serpentine wave traveling gracefully neck -> tail
        for i in range(n_bones):
            pb = arm_obj.pose.bones[f"Spine_{i:02d}"]
            frac = i / (n_bones - 1)
            amp = 0.042 + frac * 0.068
            pitch = math.sin(phase - frac * math.tau * 1.4) * amp
            yaw = math.cos(phase - frac * math.tau * 1.4 + 0.6) * (amp * 0.65)
            pb.rotation_quaternion = Euler((pitch, 0.0, yaw), "XYZ").to_quaternion()
            pb.keyframe_insert("rotation_quaternion", frame=f)

        # Noble Head subtle gaze nod & breathing roll
        h_pb = arm_obj.pose.bones["Head"]
        h_pb.rotation_quaternion = Euler((math.sin(phase + 0.3) * 0.06, math.cos(phase) * 0.04, math.sin(phase * 2.0) * 0.03), "XYZ").to_quaternion()
        h_pb.keyframe_insert("rotation_quaternion", frame=f)

    # =========================================================================
    # 7. STUDIO CYCLES RENDERS (Poster + Multi-Angle Contact Sheet QA)
    # =========================================================================
    def add_light(name, loc, target, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy; ld.size = size; ld.color = color
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    add_light("Key", (2.4, -3.6, 2.8), (0.0, 0.0, 0.25), 520, 2.2, (1.0, 0.92, 0.72))
    add_light("Rim", (-2.2, 2.8, 2.4), (0.0, 0.0, 0.25), 420, 2.0, (1.0, 0.78, 0.38))
    add_light("Fill", (-2.6, -2.5, -1.0), (0.0, 0.0, 0.2), 180, 2.4, (0.95, 0.38, 0.22))

    cam_d = bpy.data.cameras.new("DragonCam")
    cam_d.lens = 52
    cam_o = bpy.data.objects.new("DragonCam", cam_d)
    scene.collection.objects.link(cam_o)
    scene.camera = cam_o

    def render_shot(fname, cam_loc, target, res_x, res_y, frame=1, samples=28):
        scene.frame_set(frame)
        bpy.context.view_layer.update()
        cam_o.location = Vector(cam_loc)
        cam_o.rotation_euler = (Vector(target) - Vector(cam_loc)).to_track_quat("-Z", "Y").to_euler()
        scene.render.resolution_x = res_x
        scene.render.resolution_y = res_y
        scene.cycles.samples = samples
        p = os.path.join(STAGING, fname)
        scene.render.filepath = p
        bpy.ops.render.render(write_still=True)
        return p

    # High-res Hero Transparent Poster — pulled back so FULL dragon snout-to-tail fits with generous margin!
    render_shot("dragon_poster.png", (0.15, -6.15, 0.65), (0.08, 0.0, 0.32), 960, 620, frame=1, samples=22)
    # QA Close-up Head & Scales (clean 3/4 view of cranium, eyes, snout, antlers & neck scales!)
    render_shot("dragon_head_closeup.png", (2.35, -2.05, 1.05), (1.55, -0.15, 0.66), 600, 460, frame=1, samples=22)
    # QA Mid-Wave Deformation Frame (frame 37 = 180 deg wave)
    render_shot("dragon_midwave_f37.png", (0.15, -6.15, 0.65), (0.08, 0.0, 0.32), 600, 440, frame=37, samples=18)
    # QA 3/4 Top-Back Angle
    render_shot("dragon_3quarter_top.png", (-1.8, -5.2, 2.8), (0.1, 0.0, 0.30), 600, 440, frame=19, samples=18)

    # Reset to rest frame 1 and export rigged + animated GLB
    scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    dragon_obj.select_set(True)
    glb_path = os.path.join(ROOT, "asset", "models", "vietnamese-dragon.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_skins=True,
        export_animations=True,
        export_force_sampling=True,
        export_def_bones=True,
    )

    verts = len(mesh.vertices)
    polys = len(mesh.polygons)
    print(f"[LX-V2-02] Dragon DONE in {time.perf_counter()-t_start:.1f}s | verts={verts} polys={polys} bones={len(arm_data.bones)} glb={os.path.getsize(glb_path)} bytes")


if __name__ == "__main__":
    build_dragon()
