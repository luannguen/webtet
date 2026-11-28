"""
LX-V2-PRODUCT-01 (v2.6.0): Upgraded High-Craft Vietnamese Luxury Gift Hamper,
Deep Plush Velvet Tray, and All 12 Authentic Regional Specialty Vessels (Blender 5.3.0 CLI + bpy).

Key Upgrades over v2.3.0 (solving Stage A audit defects):
  1. Eliminated KHR_materials_sheen white washout: deep tinted velvet/sash/bow/tassel sheen
     so crimson velvet, crimson satin sash, emerald knot/tassel & brocade bow render rich & dark
     in BOTH Blender Cycles AgX and Three.js ACESFilmic.
  2. Eliminated M_Spec_ClearGlass transmission pass overhead (replaced with crystal-clear high-coat
     alpha glass) — doubles Three.js viewer performance with crisp studio reflections over honey & seeds.
  3. Fine 22-cell traditional Vietnamese twill rattan weave (1024px source, packed 512px) with
     lacquered specular ridges and clean crevices.
  4. True solid manifold volumetric pleated brocade silk bow (upper + lower folded loops, V-notched
     draping swallowtail tails, pleated emerald/crimson center knot).
  5. Flush inlaid continuous golden non-la mountain-ridge relief on domed translucent jade cabochon
     (Son Son) and crisp 12-ray engraved bronze Dong Son sun-star medallion (other 3 editions), paired
     with full braided-collar multi-layer silk tassel (zero floating icosphere dots or stiff pins!).
  6. Articulated two-part brass clasp (`BrassClaspLatch` child of `BoxLidHinge` + lower catch on `BoxBody`)
     and sculpted 5-petal golden apricot blossom relief pins on Son Son.
  7. Same-model, same-camera-arc, same-lighting studio renders for Closed (0%), continuous unboxing
     sequence (0..100%), Open (100%), multi-angle & macro detail close-ups + automated blender-asset-qa!

Usage:
  blender --background --python scripts/blender/build_gift_boxes.py -- --pilot-only
  blender --background --python scripts/blender/build_gift_boxes.py -- --all --render-strips
"""
import argparse
import hashlib
import json
import math
import os
import sys
import time
import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
STAGING = os.path.join(ROOT, ".staging", "lx-v2", "product-260")
MODELS_DIR = os.path.join(ROOT, "asset", "models")
EVIDENCE_DIR = os.path.join(ROOT, "docs", "evidence", "loc-xuan-v2", "LX-V2-PRODUCT-01")
os.makedirs(STAGING, exist_ok=True)
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(EVIDENCE_DIR, exist_ok=True)

# Canonical edition specifications synced 1:1 with src/services/catalogData.ts (do NOT alter prices/counts!)
EDITIONS = [
    {
        "id": "son-son",
        "name": "Sơn Son Hồng Phúc",
        "dims_cm": (36.0, 28.0, 12.0),
        "cols": 3,
        "rows": 2,
        "body_rgb": (0.48, 0.024, 0.032),
        "weave_rgb": (0.56, 0.036, 0.044),
        "trim_rgb": (0.42, 0.020, 0.028),
        "sash_rgb": (0.46, 0.020, 0.028),
        "velvet_rgb": (0.16, 0.011, 0.016),
        "velvet_sheen": (0.28, 0.030, 0.040),
        "metal_rgb": (0.90, 0.72, 0.30),
        "medallion_kind": "jade-non-la",
        "tassel_rgb": (0.024, 0.34, 0.21),
        "tassel_sheen": (0.06, 0.45, 0.28),
        "knot_rgb": (0.026, 0.36, 0.22),
        "bow_red_rgb": (0.54, 0.028, 0.038),
        "has_blossom_pins": True,
        "has_gold_braid_frame": False,
        "specialties": [
            "tra-sen-tay-ho",
            "hat-sen-tinh-tam",
            "hat-dieu-binh-phuoc",
            "mat-ong-bac-ha",
            "mut-gung-kim-long",
            "hong-treo-gio-da-lat",
        ],
    },
    {
        "id": "ngoc-bich",
        "name": "Ngọc Bích An Khang",
        "dims_cm": (38.0, 30.0, 13.0),
        "cols": 4,
        "rows": 2,
        "body_rgb": (0.036, 0.24, 0.19),
        "weave_rgb": (0.048, 0.31, 0.245),
        "trim_rgb": (0.028, 0.20, 0.16),
        "sash_rgb": (0.50, 0.024, 0.034),
        "velvet_rgb": (0.022, 0.125, 0.098),
        "velvet_sheen": (0.05, 0.24, 0.18),
        "metal_rgb": (0.86, 0.68, 0.28),
        "medallion_kind": "bronze-drum",
        "tassel_rgb": (0.48, 0.025, 0.038),
        "tassel_sheen": (0.62, 0.06, 0.07),
        "knot_rgb": (0.52, 0.030, 0.042),
        "bow_red_rgb": (0.54, 0.028, 0.038),
        "has_blossom_pins": False,
        "has_gold_braid_frame": True,
        "specialties": [
            "tra-sen-tay-ho",
            "hat-sen-tinh-tam",
            "hat-dieu-binh-phuoc",
            "mat-ong-bac-ha",
            "mut-gung-kim-long",
            "hong-treo-gio-da-lat",
            "com-moc-vong",
            "mut-dua-non-ben-tre",
        ],
    },
    {
        "id": "hoang-kim",
        "name": "Hoàng Kim Thịnh Vượng",
        "dims_cm": (40.0, 31.0, 13.0),
        "cols": 5,
        "rows": 2,
        "body_rgb": (0.56, 0.39, 0.095),
        "weave_rgb": (0.66, 0.48, 0.135),
        "trim_rgb": (0.46, 0.32, 0.08),
        "sash_rgb": (0.52, 0.025, 0.036),
        "velvet_rgb": (0.20, 0.015, 0.020),
        "velvet_sheen": (0.34, 0.04, 0.045),
        "metal_rgb": (0.93, 0.76, 0.34),
        "medallion_kind": "bronze-drum",
        "tassel_rgb": (0.50, 0.026, 0.038),
        "tassel_sheen": (0.64, 0.06, 0.07),
        "knot_rgb": (0.54, 0.030, 0.042),
        "bow_red_rgb": (0.54, 0.028, 0.038),
        "has_blossom_pins": False,
        "has_gold_braid_frame": True,
        "specialties": [
            "tra-sen-tay-ho",
            "hat-sen-tinh-tam",
            "hat-dieu-binh-phuoc",
            "mat-ong-bac-ha",
            "mut-gung-kim-long",
            "hong-treo-gio-da-lat",
            "mo-rung-bac-kan",
            "me-xung-hoang-trieu",
            "macca-tay-nguyen",
            "tieu-phu-quoc-thot-not",
        ],
    },
    {
        "id": "tram-huong",
        "name": "Trầm Hương Phú Quý",
        "dims_cm": (44.0, 34.0, 14.0),
        "cols": 4,
        "rows": 3,
        "body_rgb": (0.165, 0.068, 0.036),
        "weave_rgb": (0.23, 0.098, 0.048),
        "trim_rgb": (0.13, 0.052, 0.028),
        "sash_rgb": (0.48, 0.024, 0.034),
        "velvet_rgb": (0.135, 0.014, 0.018),
        "velvet_sheen": (0.26, 0.035, 0.038),
        "metal_rgb": (0.80, 0.61, 0.25),
        "medallion_kind": "bronze-drum",
        "tassel_rgb": (0.46, 0.024, 0.036),
        "tassel_sheen": (0.60, 0.055, 0.065),
        "knot_rgb": (0.50, 0.028, 0.040),
        "bow_red_rgb": (0.52, 0.026, 0.036),
        "has_blossom_pins": False,
        "has_gold_braid_frame": True,
        "specialties": [
            "tra-sen-tay-ho",
            "mat-ong-bac-ha",
            "mo-rung-bac-kan",
            "com-moc-vong",
            "hat-sen-tinh-tam",
            "mut-gung-kim-long",
            "hong-treo-gio-da-lat",
            "me-xung-hoang-trieu",
            "hat-dieu-binh-phuoc",
            "mut-dua-non-ben-tre",
            "macca-tay-nguyen",
            "tieu-phu-quoc-thot-not",
        ],
    },
]


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def srgb_to_linear(rgb):
    return tuple((c / 12.92) if c <= 0.04045 else (((c + 0.055) / 1.055) ** 2.4) for c in rgb)


def save_np_png(name, rgb, path, colorspace="sRGB"):
    h, w, _ = rgb.shape
    img = bpy.data.images.new(name, width=w, height=h, alpha=False)
    img.colorspace_settings.name = colorspace
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[..., :3] = np.clip(rgb, 0.0, 1.0)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    img.pack()
    return img


def generate_shared_product_textures(ed):
    """
    Generate crisp high-craft PBR textures packed into GLB:
      1. Fine 22-cell traditional Vietnamese twill rattan weave (512px, zero coarse brick look!)
      2. Crisp champagne-gold satin damask inner lid lining (768px) with lotus emblem & fretwork border
      3. Rich deep crimson-and-gold brocade silk ribbon texture (512px)
      4. Subtle velvet micro-nap bump/normal texture (256px) for realistic plush light breakup
    """
    ed_id = ed["id"]
    size = 512
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    u = xx / size
    v = yy / size

    # 1. Fine Traditional Vietnamese 2-over-2 Twill Woven Bamboo/Rattan (22 cells -> refined, authentic!)
    cells = 22.0
    gu = u * cells
    gv = v * cells
    iu = np.floor(gu).astype(np.int32)
    iv = np.floor(gv).astype(np.int32)
    fu = gu - iu
    fv = gv - iv

    horiz_over = (((iu + iv) % 4) < 2).astype(np.float32)
    h_arch = np.sin(np.clip((fv - 0.06) / 0.88, 0.0, 1.0) * math.pi) ** 0.58
    v_arch = np.sin(np.clip((fu - 0.06) / 0.88, 0.0, 1.0) * math.pi) ** 0.58
    h_weave = h_arch * (0.72 + 0.28 * np.sin(fu * math.pi))
    v_weave = v_arch * (0.72 + 0.28 * np.sin(fv * math.pi))

    # Fine longitudinal split-bamboo grain ridges
    h_fiber = 0.045 * np.sin(fv * 42.0 + iu * 1.9) + 0.02 * np.cos(fu * 18.0)
    v_fiber = 0.045 * np.sin(fu * 42.0 + iv * 1.9) + 0.02 * np.cos(fv * 18.0)
    height = (
        horiz_over * np.clip(h_weave + h_fiber, 0.0, 1.0)
        + (1.0 - horiz_over) * np.clip(v_weave + v_fiber, 0.0, 1.0)
    )

    # Organic hand-lacquered tonal depth (rich crevices, never harsh black grid!)
    var = 0.92 + 0.10 * np.sin(u * 11.0 + v * 7.0) * np.cos(u * 6.0 - v * 13.0)
    base_rgb = np.array(ed["weave_rgb"], dtype=np.float32)
    crevice_rgb = base_rgb * 0.34
    hi_rgb = np.clip(base_rgb * 1.28 + np.array([0.05, 0.02, 0.01], dtype=np.float32), 0.0, 0.96)
    t_w = np.clip(height * 0.94, 0.0, 1.0)[..., None]
    weave_albedo = (crevice_rgb * (1.0 - t_w) + (base_rgb * 0.62 + hi_rgb * 0.38) * t_w) * var[..., None]

    # OpenGL tangent-space Normal map
    du_h = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 3.1
    dv_h = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 3.1
    nx, ny, nz = -du_h, -dv_h, np.ones_like(height)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    weave_norm = np.stack([(nx / nl) * 0.5 + 0.5, (ny / nl) * 0.5 + 0.5, (nz / nl) * 0.5 + 0.5], axis=-1)

    # Roughness: gloss-lacquered cane ridges ~0.26, inner weave grooves ~0.62
    rough = np.clip(0.62 - height * 0.36, 0.22, 0.66)
    weave_rough = np.stack([rough, rough, rough], axis=-1)

    # 2. Crisp Champagne-Gold Satin Brocade Inner Lid Lining (512px -> sharp & compact lossless GLB!)
    lsz = 512
    lyy, lxx = np.mgrid[0:lsz, 0:lsz].astype(np.float32)
    lu, lv = lxx / lsz, lyy / lsz

    silk_base = np.array([0.82, 0.65, 0.35], dtype=np.float32)
    silk_hi = np.array([0.94, 0.82, 0.54], dtype=np.float32)
    silk_emboss = np.array([0.52, 0.35, 0.12], dtype=np.float32)
    silk_gold = np.array([0.96, 0.84, 0.48], dtype=np.float32)

    slub = 0.5 + 0.5 * np.sin(lv * 340.0 + np.sin(lu * 24.0) * 1.4)
    # Subtle woven cloud/lotus damask lattice
    rad_d = np.sqrt(((lu - 0.5) * 16.0) ** 2 + ((lv - 0.5) * 16.0) ** 2)
    damask = 0.5 + 0.5 * np.sin((lu - 0.5) * 26.0) * np.cos((lv - 0.5) * 22.0) * np.cos(rad_d)

    # Double framed Vietnamese ornamental border + corner brackets
    b_outer = (
        np.exp(-(((lu - 0.055) / 0.0045) ** 2)) + np.exp(-(((lu - 0.945) / 0.0045) ** 2))
        + np.exp(-(((lv - 0.065) / 0.0045) ** 2)) + np.exp(-(((lv - 0.935) / 0.0045) ** 2))
    )
    b_inner = (
        np.exp(-(((lu - 0.082) / 0.003) ** 2)) + np.exp(-(((lu - 0.918) / 0.003) ** 2))
        + np.exp(-(((lv - 0.095) / 0.003) ** 2)) + np.exp(-(((lv - 0.905) / 0.003) ** 2))
    )
    in_frame = ((lu > 0.05) & (lu < 0.95) & (lv > 0.06) & (lv < 0.94)).astype(np.float32)
    border_mask = np.clip((b_outer * 0.85 + b_inner * 0.55) * in_frame, 0.0, 1.0)

    # Central crisp embossed circular lotus & Dong Son star ornamental medallion
    dx_c = (lu - 0.5) * 1.24
    dy_c = lv - 0.54
    dist_c = np.sqrt(dx_c * dx_c + dy_c * dy_c)
    ang_c = np.arctan2(dy_c, dx_c)
    ring_out = np.exp(-(((dist_c - 0.148) / 0.0065) ** 2))
    ring_in = np.exp(-(((dist_c - 0.118) / 0.0045) ** 2))
    lotus_petals = np.exp(-(((dist_c - 0.082) / 0.022) ** 2)) * (np.clip(np.cos(ang_c * 8.0), 0.0, 1.0) ** 1.4)
    center_core = np.exp(-((dist_c / 0.028) ** 2))
    # Ornamental horizontal divider flourish below crest (no fake brand/cert text!)
    flourish_line = np.exp(-(((lv - 0.32) / 0.0045) ** 2)) * np.exp(-(((lu - 0.5) / 0.20) ** 2))
    flourish_dot = np.exp(-((((lu - 0.5) / 0.015) ** 2) + (((lv - 0.32) / 0.015) ** 2)))
    emboss_mask = np.clip(ring_out + ring_in * 0.8 + lotus_petals * 0.85 + center_core * 0.75 + flourish_line * 0.85 + flourish_dot, 0.0, 1.0)

    lid_rgb = silk_base * (0.94 + 0.06 * slub[..., None]) + (silk_hi - silk_base) * (damask[..., None] * 0.24)
    # Soft radial warmth toward center + deeper champagne edge vignette
    edge_vig = 1.0 - 0.14 * np.clip(((lu - 0.5) * 1.9) ** 2 + ((lv - 0.5) * 1.9) ** 2, 0.0, 1.0)
    lid_rgb = lid_rgb * edge_vig[..., None]
    lid_rgb = lid_rgb * (1.0 - border_mask[..., None] * 0.58) + silk_emboss * (border_mask[..., None] * 0.58)
    lid_rgb = lid_rgb * (1.0 - emboss_mask[..., None] * 0.68) + silk_emboss * (emboss_mask[..., None] * 0.50) + silk_gold * (emboss_mask[..., None] * 0.18)

    # 3. Deep Crimson & Woven Gold Vietnamese Brocade Silk Texture (for Sculpted Bow & Tails)
    b_red = np.array(ed["bow_red_rgb"], dtype=np.float32)
    b_gold = np.array([0.92, 0.72, 0.24], dtype=np.float32)
    bu = (u * 5.0) % 1.0 - 0.5
    bv = (v * 5.0) % 1.0 - 0.5
    br = np.sqrt(bu * bu + bv * bv)
    broc_ring = np.exp(-(((br - 0.31) / 0.036) ** 2))
    broc_in = np.exp(-(((br - 0.16) / 0.028) ** 2))
    broc_cross = (np.exp(-((bu / 0.028) ** 2)) + np.exp(-((bv / 0.028) ** 2))) * (br < 0.29)
    # Gold selvedge piping near top/bottom edges of ribbon (v close to 0 or 1!)
    selvedge = np.exp(-((v / 0.055) ** 2)) + np.exp(-(((1.0 - v) / 0.055) ** 2))
    silk_grain = 0.93 + 0.07 * np.sin(u * 180.0)
    gold_pat = np.clip(broc_ring * 0.92 + broc_in * 0.78 + broc_cross * 0.68 + selvedge * 0.88, 0.0, 1.0)
    broc_rgb = (b_red * (1.0 - gold_pat[..., None] * 0.84) + b_gold * (gold_pat[..., None] * 0.84)) * silk_grain[..., None]

    # 4. Subtle Velvet Micro-Nap Normal Map (128px compact tile) for genuine plush velvet depth!
    vsz = 128
    rng = np.random.default_rng(42)
    v_noise = rng.normal(0.0, 1.0, (vsz, vsz)).astype(np.float32)
    # Smooth 3x3 box pass to get soft fabric micro-nap instead of harsh pixel static
    v_h = (
        v_noise
        + np.roll(v_noise, 1, 0) + np.roll(v_noise, -1, 0)
        + np.roll(v_noise, 1, 1) + np.roll(v_noise, -1, 1)
    ) / 5.0
    vdu = (np.roll(v_h, -1, axis=1) - np.roll(v_h, 1, axis=1)) * 0.45
    vdv = (np.roll(v_h, -1, axis=0) - np.roll(v_h, 1, axis=0)) * 0.45
    vnx, vny, vnz = -vdu, -vdv, np.ones_like(v_h)
    vnl = np.sqrt(vnx * vnx + vny * vny + vnz * vnz) + 1e-6
    velvet_norm = np.stack([(vnx / vnl) * 0.5 + 0.5, (vny / vnl) * 0.5 + 0.5, (vnz / vnl) * 0.5 + 0.5], axis=-1)

    img_wa = save_np_png(f"T_{ed_id}_WeaveAlbedo", weave_albedo, os.path.join(STAGING, f"{ed_id}_weave_albedo.png"), "sRGB")
    img_wn = save_np_png(f"T_{ed_id}_WeaveNormal", weave_norm, os.path.join(STAGING, f"{ed_id}_weave_normal.png"), "Non-Color")
    img_wr = save_np_png(f"T_{ed_id}_WeaveRough", weave_rough, os.path.join(STAGING, f"{ed_id}_weave_rough.png"), "Non-Color")
    img_lid = save_np_png(f"T_{ed_id}_LidBrocade", lid_rgb, os.path.join(STAGING, f"{ed_id}_lid_brocade.png"), "sRGB")
    img_broc = save_np_png(f"T_{ed_id}_BowBrocade", broc_rgb, os.path.join(STAGING, f"{ed_id}_bow_brocade.png"), "sRGB")
    img_vn = save_np_png(f"T_{ed_id}_VelvetNormal", velvet_norm, os.path.join(STAGING, f"{ed_id}_velvet_normal.png"), "Non-Color")
    return img_wa, img_wn, img_wr, img_lid, img_broc, img_vn


def make_pbr_mat(
    name,
    base_rgb,
    metallic=0.0,
    roughness=0.4,
    coat=0.0,
    coat_roughness=0.14,
    sheen=0.0,
    sheen_tint_rgb=None,
    sheen_roughness=0.68,
    alpha=1.0,
    ior=1.5,
):
    m = bpy.data.materials.new(name)
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*srgb_to_linear(base_rgb), 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Coat Weight"].default_value = coat
    if "Coat Roughness" in bsdf.inputs:
        bsdf.inputs["Coat Roughness"].default_value = coat_roughness
    bsdf.inputs["Sheen Weight"].default_value = sheen
    if sheen > 0.001 and "Sheen Tint" in bsdf.inputs:
        tint = sheen_tint_rgb if sheen_tint_rgb is not None else base_rgb
        if len(bsdf.inputs["Sheen Tint"].default_value) == 4:
            bsdf.inputs["Sheen Tint"].default_value = (*srgb_to_linear(tint), 1.0)
    if "Sheen Roughness" in bsdf.inputs:
        bsdf.inputs["Sheen Roughness"].default_value = sheen_roughness
    bsdf.inputs["IOR"].default_value = ior
    bsdf.inputs["Alpha"].default_value = alpha
    if alpha < 0.99:
        m.surface_render_method = "BLENDED"
    return m


def make_box_uv_mesh(name, bm, mat, scale_uv=1.0, parent=None, smooth=False):
    uv_layer = bm.loops.layers.uv.verify()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                loop[uv_layer].uv = (co.x * scale_uv, co.y * scale_uv)
            elif ax >= ay:
                loop[uv_layer].uv = (co.y * scale_uv, co.z * scale_uv)
            else:
                loop[uv_layer].uv = (co.x * scale_uv, co.z * scale_uv)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mat:
        for m in (mat if isinstance(mat, (list, tuple)) else [mat]):
            obj.data.materials.append(m)
    for p in mesh.polygons:
        p.use_smooth = smooth
    if parent:
        obj.parent = parent
    return obj


def add_beveled_box(bm, sx, sy, sz, center=(0, 0, 0), bevel_w=0.008, bevel_segs=2, mat_idx=0):
    before_faces = set(bm.faces)
    ret = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(center) @ Matrix.Diagonal((sx, sy, sz, 1.0)))
    verts = ret["verts"]
    edges = list({e for v in verts for e in v.link_edges})
    if bevel_w > 0:
        bmesh.ops.bevel(bm, geom=edges, offset=bevel_w, segments=bevel_segs, affect="EDGES", clamp_overlap=True)
    new_faces = [f for f in bm.faces if f not in before_faces]
    for f in new_faces:
        f.material_index = mat_idx
    return list({v for f in new_faces for v in f.verts})


def add_tube_along_points(bm, pts, radii, segs=10, mat_idx=0, cap_ends=True):
    """Build a smooth closed manifold tube along a 3D polyline (for sculpted wire inlay, handles & tassels)."""
    rings = []
    n = len(pts)
    for i, p in enumerate(pts):
        p_vec = Vector(p)
        if i == 0:
            tan = (Vector(pts[1]) - p_vec).normalized()
        elif i == n - 1:
            tan = (p_vec - Vector(pts[i - 1])).normalized()
        else:
            tan = (Vector(pts[i + 1]) - Vector(pts[i - 1])).normalized()
        up = Vector((0, 0, 1)) if abs(tan.z) < 0.92 else Vector((1, 0, 0))
        binorm = tan.cross(up).normalized()
        norm = binorm.cross(tan).normalized()
        r = radii[i] if isinstance(radii, (list, tuple)) else radii
        ring = []
        for j in range(segs):
            ang = (j / segs) * math.tau
            v_pos = p_vec + (binorm * math.cos(ang) + norm * math.sin(ang)) * r
            ring.append(bm.verts.new(v_pos))
        rings.append(ring)
    created_faces = []
    for i in range(n - 1):
        for j in range(segs):
            j1 = (j + 1) % segs
            f = bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][j1], rings[i][j1]))
            f.material_index = mat_idx
            f.smooth = True
            created_faces.append(f)
    if cap_ends and len(rings) >= 2:
        f0 = bm.faces.new(list(reversed(rings[0])))
        f0.material_index = mat_idx
        f1 = bm.faces.new(rings[-1])
        f1.material_index = mat_idx
        created_faces.extend([f0, f1])
    return created_faces


def add_xz_torus(bm, cx, cy, cz, major_r, minor_r, maj_segs=36, min_segs=10, mat_idx=0):
    """Build a mathematically smooth twist-free torus ring in the XZ plane (for medallion bezels)."""
    rings = []
    for i in range(maj_segs):
        a = (i / maj_segs) * math.tau
        ca, sa = math.cos(a), math.sin(a)
        ring = []
        for j in range(min_segs):
            b = (j / min_segs) * math.tau
            cb, sb = math.cos(b), math.sin(b)
            r_cur = major_r + minor_r * cb
            vx = cx + ca * r_cur
            vy = cy + minor_r * sb
            vz = cz + sa * r_cur
            ring.append(bm.verts.new((vx, vy, vz)))
        rings.append(ring)
    for i in range(maj_segs):
        ni = (i + 1) % maj_segs
        for j in range(min_segs):
            nj = (j + 1) % min_segs
            f = bm.faces.new((rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj]))
            f.material_index = mat_idx
            f.smooth = True


def create_smooth_obj(name, bm, mats, parent=None, uv_box_scale=None):
    uv_layer = bm.loops.layers.uv.verify()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    if uv_box_scale is not None:
        for f in bm.faces:
            n = f.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in f.loops:
                co = loop.vert.co
                if az >= ax and az >= ay:
                    loop[uv_layer].uv = (co.x * uv_box_scale, co.y * uv_box_scale)
                elif ax >= ay:
                    loop[uv_layer].uv = (co.y * uv_box_scale, co.z * uv_box_scale)
                else:
                    loop[uv_layer].uv = (co.x * uv_box_scale, co.z * uv_box_scale)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]):
        obj.data.materials.append(m)
    for p in mesh.polygons:
        p.use_smooth = True
    if parent:
        obj.parent = parent
    return obj


def build_specialty_vessel(spec_id, comp_w, comp_d, comp_h, center_pos, parent, shared_mats):
    """
    Build a high-craft handcrafted 3D vessel for each of the 12 Vietnamese regional specialties.
    Seated squarely on tray floor Z, strictly inside compartment margins (zero clipping!).
    """
    holder = bpy.data.objects.new(f"Specialty__{spec_id}", None)
    bpy.context.scene.collection.objects.link(holder)
    holder.location = Vector(center_pos)
    holder.parent = parent

    bm = bmesh.new()
    r_max = min(comp_w, comp_d) * 0.415
    w_fit = comp_w * 0.84
    d_fit = comp_d * 0.84
    h_fit = min(comp_h * 0.90, max(r_max * 1.95, 0.28))

    def tag_faces(verts, mat_idx):
        for v in verts:
            if not v.is_valid:
                continue
            for f in v.link_faces:
                if f.is_valid:
                    f.material_index = mat_idx

    if spec_id == "tra-sen-tay-ho":
        # Embossed brushed-gold cylindrical tea canister with stepped lid rim & lotus relief emblem
        mats = [shared_mats["gold_tin"], shared_mats["gold_trim"], shared_mats["crimson_label"]]
        h = h_fit * 0.96
        r = r_max * 0.92
        ret = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=r, radius2=r, depth=h * 0.78, matrix=Matrix.Translation((0, 0, h * 0.39)))
        tag_faces(ret["verts"], 0)
        for zr, rr in [(0.012, r * 1.03), (h * 0.77, r * 1.05), (h * 0.965, r * 1.02)]:
            ret_r = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=rr, radius2=rr, depth=0.016, matrix=Matrix.Translation((0, 0, zr)))
            tag_faces(ret_r["verts"], 1)
        ret_l = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=r * 1.035, radius2=r * 1.01, depth=h * 0.20, matrix=Matrix.Translation((0, 0, h * 0.87)))
        tag_faces(ret_l["verts"], 0)
        for k in range(8):
            ang = (k / 8.0) * math.tau
            rot_z = Euler((0, 0, ang)).to_matrix().to_4x4()
            ret_p = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * 0.14, matrix=Matrix.Translation((math.cos(ang) * r * 0.26, math.sin(ang) * r * 0.26, h * 0.985)) @ rot_z @ Matrix.Diagonal((1.45, 0.58, 0.24, 1)))
            tag_faces(ret_p["verts"], 1)
        ret_c = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * 0.11, matrix=Matrix.Translation((0, 0, h * 0.99)) @ Matrix.Diagonal((1, 1, 0.42, 1)))
        tag_faces(ret_c["verts"], 1)
        ret_b = bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=32, radius1=r * 1.012, radius2=r * 1.012, depth=h * 0.28, matrix=Matrix.Translation((0, 0, h * 0.42)))
        tag_faces(ret_b["verts"], 2)

    elif spec_id == "mat-ong-bac-ha":
        # Faceted hexagonal glass jar with warm glowing amber honey core, natural wood cap + mini honey dipper
        mats = [shared_mats["amber_honey"], shared_mats["clear_glass"], shared_mats["warm_wood"], shared_mats["gold_trim"]]
        h = h_fit * 0.94
        r = r_max * 0.85
        ret_in = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=r * 0.91, radius2=r * 0.91, depth=h * 0.70, matrix=Matrix.Translation((0, 0, h * 0.36)))
        tag_faces(ret_in["verts"], 0)
        ret_gl = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=r, radius2=r, depth=h * 0.74, matrix=Matrix.Translation((0, 0, h * 0.37)))
        tag_faces(ret_gl["verts"], 1)
        ret_nk = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=20, radius1=r * 0.72, radius2=r * 0.64, depth=h * 0.12, matrix=Matrix.Translation((0, 0, h * 0.77)))
        tag_faces(ret_nk["verts"], 1)
        ret_cap = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24, radius1=r * 0.74, radius2=r * 0.70, depth=h * 0.16, matrix=Matrix.Translation((0, 0, h * 0.89)))
        tag_faces(ret_cap["verts"], 2)
        ret_collar = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24, radius1=r * 0.75, radius2=r * 0.75, depth=0.015, matrix=Matrix.Translation((0, 0, h * 0.81)))
        tag_faces(ret_collar["verts"], 3)
        dx = min(comp_w * 0.30, r * 1.14)
        ret_st = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=10, radius1=0.011, radius2=0.011, depth=h * 0.70, matrix=Matrix.Translation((dx, 0, h * 0.37)) @ Euler((0, 0.16, 0)).to_matrix().to_4x4())
        tag_faces(ret_st["verts"], 2)
        for kz in range(4):
            ret_dp = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=12, radius1=0.026, radius2=0.026, depth=0.013, matrix=Matrix.Translation((dx - 0.036, 0, h * 0.66 + kz * 0.021)))
            tag_faces(ret_dp["verts"], 2)

    elif spec_id == "hat-sen-tinh-tam":
        # Clear glass jar packed with golden-cream dried lotus seeds + ribbed antique copper lid
        mats = [shared_mats["lotus_seed"], shared_mats["clear_glass"], shared_mats["aged_copper"], shared_mats["gold_trim"]]
        h = h_fit * 0.94
        r = r_max * 0.88
        for k in range(32):
            layer = k // 8
            idx = k % 8
            ang = idx * (math.tau / 7.0) + layer * 0.55
            rr = 0.0 if idx == 0 else r * 0.56
            sx = math.cos(ang) * rr
            sy = math.sin(ang) * rr
            sz = h * (0.14 + layer * 0.165)
            ret_s = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * 0.25, matrix=Matrix.Translation((sx, sy, sz)) @ Matrix.Diagonal((1.0, 0.92, 0.84, 1)))
            tag_faces(ret_s["verts"], 0)
        ret_j = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=20, radius1=r, radius2=r * 0.98, depth=h * 0.76, matrix=Matrix.Translation((0, 0, h * 0.38)))
        tag_faces(ret_j["verts"], 1)
        ret_lid = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r * 0.83, radius2=r * 0.80, depth=h * 0.17, matrix=Matrix.Translation((0, 0, h * 0.84)))
        tag_faces(ret_lid["verts"], 2)
        ret_rim = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r * 0.86, radius2=r * 0.86, depth=0.016, matrix=Matrix.Translation((0, 0, h * 0.76)))
        tag_faces(ret_rim["verts"], 3)

    elif spec_id == "mut-gung-kim-long":
        # Open-display beveled crimson lacquer presentation tray filled with glistening candied ginger slices
        mats = [shared_mats["crimson_lacquer"], shared_mats["candied_ginger"], shared_mats["gold_trim"]]
        bw = w_fit * 0.94
        bd = d_fit * 0.92
        bh = h_fit * 0.68
        wall = 0.024
        add_beveled_box(bm, bw, bd, 0.026, (0, 0, 0.013), 0.005, 1, 0)
        add_beveled_box(bm, bw, wall, bh, (0, -bd / 2 + wall / 2, bh / 2), 0.005, 1, 0)
        add_beveled_box(bm, bw, wall, bh, (0, bd / 2 - wall / 2, bh / 2), 0.005, 1, 0)
        add_beveled_box(bm, wall, bd - wall * 2, bh, (-bw / 2 + wall / 2, 0, bh / 2), 0.005, 1, 0)
        add_beveled_box(bm, wall, bd - wall * 2, bh, (bw / 2 - wall / 2, 0, bh / 2), 0.005, 1, 0)
        add_beveled_box(bm, bw + 0.006, wall * 0.72, 0.010, (0, -bd / 2 + wall / 2, bh + 0.004), 0.002, 1, 2)
        add_beveled_box(bm, bw + 0.006, wall * 0.72, 0.010, (0, bd / 2 - wall / 2, bh + 0.004), 0.002, 1, 2)
        add_beveled_box(bm, wall * 0.72, bd - wall, 0.010, (-bw / 2 + wall / 2, 0, bh + 0.004), 0.002, 1, 2)
        add_beveled_box(bm, wall * 0.72, bd - wall, 0.010, (bw / 2 - wall / 2, 0, bh + 0.004), 0.002, 1, 2)
        for ix in range(-2, 3):
            for iy in range(-1, 2):
                gx = ix * (bw * 0.14)
                gy = iy * (bd * 0.20)
                gz = bh * 0.62 + ((ix + iy) % 2) * 0.020
                rot = Euler((0.28 + iy * 0.12, -0.35 + ix * 0.08, ix * 0.5 + iy * 0.7)).to_matrix().to_4x4()
                ret_g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=min(bw, bd) * 0.15, matrix=Matrix.Translation((gx, gy, gz)) @ rot @ Matrix.Diagonal((1.42, 0.94, 0.25, 1)))
                tag_faces(ret_g["verts"], 1)

    elif spec_id == "hong-treo-gio-da-lat":
        # Carved dark tram-wood box with slatted rails filled with glossy dried persimmons
        mats = [shared_mats["tram_wood"], shared_mats["persimmon"], shared_mats["dark_stem"]]
        bw = w_fit * 0.94
        bd = d_fit * 0.92
        bh = h_fit * 0.70
        wall = 0.026
        add_beveled_box(bm, bw, bd, 0.026, (0, 0, 0.013), 0.004, 1, 0)
        for sx in (-1, 1):
            for sy in (-1, 1):
                add_beveled_box(bm, wall * 1.22, wall * 1.22, bh, (sx * (bw / 2 - wall * 0.6), sy * (bd / 2 - wall * 0.6), bh / 2), 0.004, 1, 0)
        for zr in (bh * 0.26, bh * 0.84):
            add_beveled_box(bm, bw, wall * 0.88, 0.024, (0, -bd / 2 + wall * 0.5, zr), 0.003, 1, 0)
            add_beveled_box(bm, bw, wall * 0.88, 0.024, (0, bd / 2 - wall * 0.5, zr), 0.003, 1, 0)
            add_beveled_box(bm, wall * 0.88, bd, 0.024, (-bw / 2 + wall * 0.5, 0, zr), 0.003, 1, 0)
            add_beveled_box(bm, wall * 0.88, bd, 0.024, (bw / 2 - wall * 0.5, 0, zr), 0.003, 1, 0)
        pers_coords = [(-0.22, -0.18, 0.42), (0.22, -0.18, 0.44), (-0.21, 0.20, 0.44), (0.22, 0.19, 0.42), (0.0, 0.02, 0.64)]
        pr = min(bw, bd) * 0.215
        for px, py, pz in pers_coords:
            ret_p = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=pr, matrix=Matrix.Translation((px * bw, py * bd, pz * bh)) @ Matrix.Diagonal((1.05, 0.95, 0.68, 1)))
            tag_faces(ret_p["verts"], 1)
            ret_c = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=5, radius1=pr * 0.42, radius2=pr * 0.14, depth=pr * 0.35, matrix=Matrix.Translation((px * bw, py * bd, pz * bh + pr * 0.62)))
            tag_faces(ret_c["verts"], 2)

    elif spec_id == "hat-dieu-binh-phuoc":
        # Jade-green cylindrical metal canister with rolled gold rim & sculpted golden cashew emblem
        mats = [shared_mats["jade_tin"], shared_mats["gold_trim"], shared_mats["lotus_seed"]]
        h = h_fit * 0.92
        r = r_max * 0.90
        ret = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=r, radius2=r, depth=h * 0.80, matrix=Matrix.Translation((0, 0, h * 0.40)))
        tag_faces(ret["verts"], 0)
        ret_lid = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=r * 1.035, radius2=r * 1.02, depth=h * 0.18, matrix=Matrix.Translation((0, 0, h * 0.88)))
        tag_faces(ret_lid["verts"], 0)
        for zr in (0.014, h * 0.79, h * 0.96):
            ret_r = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=r * 1.045, radius2=r * 1.045, depth=0.014, matrix=Matrix.Translation((0, 0, zr)))
            tag_faces(ret_r["verts"], 1)
        for sgn in (-1, 1):
            pts = [
                (sgn * r * 0.14 + math.cos(k * 0.5) * r * 0.16 * sgn, math.sin(k * 0.5) * r * 0.20 - r * 0.08, h * 0.985)
                for k in range(6)
            ]
            rads = [r * (0.095 - k * 0.01) for k in range(6)]
            add_tube_along_points(bm, pts, rads, segs=8, mat_idx=2)

    elif spec_id == "mo-rung-bac-kan":
        # Glazed celadon-jade ceramic jar with flared belly, crimson wax-sealed lid & gold cord tie
        mats = [shared_mats["celadon_ceramic"], shared_mats["crimson_lacquer"], shared_mats["gold_trim"]]
        h = h_fit * 0.94
        r = r_max * 0.88
        prof = [(0.72, 0.0), (0.98, 0.25), (1.02, 0.52), (0.84, 0.74), (0.64, 0.82), (0.72, 0.90), (0.58, 0.98)]
        segs = 28
        rings = []
        for rf, zf in prof:
            rings.append([bm.verts.new((math.cos(i / segs * math.tau) * r * rf, math.sin(i / segs * math.tau) * r * rf, zf * h)) for i in range(segs)])
        for k in range(len(rings) - 1):
            for i in range(segs):
                ni = (i + 1) % segs
                f = bm.faces.new((rings[k][i], rings[k][ni], rings[k + 1][ni], rings[k + 1][i]))
                f.material_index = 0 if k < 4 else 1
        bm.faces.new(rings[-1]).material_index = 1
        bm.faces.new(list(reversed(rings[0]))).material_index = 0
        ret_cd = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r * 0.68, radius2=r * 0.68, depth=0.018, matrix=Matrix.Translation((0, 0, h * 0.81)))
        tag_faces(ret_cd["verts"], 2)

    elif spec_id == "com-moc-vong":
        # Warm ivory Do-paper rectangular parcel tied cleanly with green bamboo strips (buoc lat)
        mats = [shared_mats["do_paper"], shared_mats["jade_tin"], shared_mats["crimson_label"]]
        bw, bd, bh = w_fit * 0.90, d_fit * 0.88, h_fit * 0.64
        add_beveled_box(bm, bw, bd, bh, (0, 0, bh / 2), 0.016, 2, 0)
        add_beveled_box(bm, bw * 1.03, 0.026, bh * 1.03, (0, 0, bh / 2), 0.004, 1, 1)
        add_beveled_box(bm, 0.026, bd * 1.03, bh * 1.03, (0, 0, bh / 2), 0.004, 1, 1)
        ret_s = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=20, radius1=min(bw, bd) * 0.19, radius2=min(bw, bd) * 0.18, depth=0.016, matrix=Matrix.Translation((0, 0, bh + 0.008)))
        tag_faces(ret_s["verts"], 2)

    elif spec_id == "me-xung-hoang-trieu":
        # Hand-folded Do-paper imperial Hue sweet packet wrapped with gold ribbon & square vermilion seal
        mats = [shared_mats["do_paper"], shared_mats["gold_trim"], shared_mats["crimson_label"]]
        bw, bd, bh = w_fit * 0.92, d_fit * 0.84, h_fit * 0.56
        add_beveled_box(bm, bw, bd, bh, (0, 0, bh / 2), 0.014, 2, 0)
        add_beveled_box(bm, bw * 0.34, bd * 1.025, bh * 1.025, (0, 0, bh / 2), 0.004, 1, 1)
        add_beveled_box(bm, min(bw, bd) * 0.32, min(bw, bd) * 0.32, 0.018, (0, 0, bh + 0.008), 0.003, 1, 2)

    elif spec_id == "mut-dua-non-ben-tre":
        # Emerald silk-wrapped octagonal gift box with gold braided piping & medallion finial
        mats = [shared_mats["jade_silk"], shared_mats["gold_trim"], shared_mats["gold_tin"]]
        h = h_fit * 0.72
        r = r_max * 0.92
        ret_b = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=8, radius1=r, radius2=r, depth=h * 0.72, matrix=Matrix.Translation((0, 0, h * 0.36)))
        tag_faces(ret_b["verts"], 0)
        ret_l = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=8, radius1=r * 1.05, radius2=r * 1.03, depth=h * 0.26, matrix=Matrix.Translation((0, 0, h * 0.82)))
        tag_faces(ret_l["verts"], 0)
        ret_p = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=8, radius1=r * 1.06, radius2=r * 1.06, depth=0.015, matrix=Matrix.Translation((0, 0, h * 0.70)))
        tag_faces(ret_p["verts"], 1)
        ret_k = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r * 0.18, matrix=Matrix.Translation((0, 0, h * 0.98)) @ Matrix.Diagonal((1, 1, 0.55, 1)))
        tag_faces(ret_k["verts"], 2)

    elif spec_id == "macca-tay-nguyen":
        # Aged hammered-bronze cylindrical tin with beaded lid lip & mini brass nut-cracker key on lid
        mats = [shared_mats["aged_copper"], shared_mats["gold_trim"], shared_mats["tram_wood"]]
        h = h_fit * 0.92
        r = r_max * 0.88
        ret_b = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r, radius2=r, depth=h * 0.78, matrix=Matrix.Translation((0, 0, h * 0.39)))
        tag_faces(ret_b["verts"], 0)
        ret_l = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r * 1.04, radius2=r * 1.02, depth=h * 0.20, matrix=Matrix.Translation((0, 0, h * 0.86)))
        tag_faces(ret_l["verts"], 0)
        ret_band = bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=28, radius1=r * 1.015, radius2=r * 1.015, depth=h * 0.24, matrix=Matrix.Translation((0, 0, h * 0.42)))
        tag_faces(ret_band["verts"], 2)
        add_beveled_box(bm, r * 1.15, 0.028, 0.014, (0, 0, h * 0.98), 0.003, 1, 1)

    else:  # tieu-phu-quoc-thot-not
        # Ribbed glass jar filled with caramelized palm-sugar nuts + crimson wax-sealed cap
        mats = [shared_mats["persimmon"], shared_mats["clear_glass"], shared_mats["crimson_lacquer"], shared_mats["gold_trim"]]
        h = h_fit * 0.90
        r = r_max * 0.85
        for k in range(22):
            layer = k // 6
            idx = k % 6
            ang = idx * (math.tau / 6.0) + layer * 0.5
            rr = 0.0 if idx == 0 else r * 0.44
            ret_n = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * 0.23, matrix=Matrix.Translation((math.cos(ang) * rr, math.sin(ang) * rr, h * (0.15 + layer * 0.175))))
            tag_faces(ret_n["verts"], 0)
        ret_g = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=18, radius1=r, radius2=r * 0.96, depth=h * 0.74, matrix=Matrix.Translation((0, 0, h * 0.37)))
        tag_faces(ret_g["verts"], 1)
        ret_c = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24, radius1=r * 0.84, radius2=r * 0.80, depth=h * 0.20, matrix=Matrix.Translation((0, 0, h * 0.83)))
        tag_faces(ret_c["verts"], 2)
        ret_r = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24, radius1=r * 0.86, radius2=r * 0.86, depth=0.015, matrix=Matrix.Translation((0, 0, h * 0.74)))
        tag_faces(ret_r["verts"], 3)

    create_smooth_obj(f"Mesh__{spec_id}", bm, mats, parent=holder)
    return holder


def build_solid_bow_ribbon(bm, bow_x, bow_y, bow_z):
    """
    Build a true SOLID MANIFOLD volumetric pleated silk brocade bow:
      - 2 large sculpted outer pleated ribbon loops + 2 inner supporting loops (solidified thickness!)
      - 2 curved draping ribbon tails with classic V-notched swallowtail tips
      - Pleated wrapped center silk knot
    Zero paper-thin single-sided planes or backface holes!
    """
    uv_b = bm.loops.layers.uv.verify()

    def add_solid_ribbon_loop(sgn, rx_scale, rz_scale, y_bias, width_scale, z_tilt=0.0):
        n_l = 22
        thick = 0.011
        ring_verts = []
        for k in range(n_l):
            t = k / n_l
            ang = t * math.tau
            # Teardrop pleated loop curve with fuller 3D depth so bow looks lush both closed and open!
            lx = sgn * (0.040 + (0.5 - 0.5 * math.cos(ang)) * 0.31 * rx_scale)
            ly = y_bias - 0.022 - math.sin(ang) * 0.088 * (1.0 - 0.22 * abs(math.cos(ang))) - (0.5 - 0.5 * math.cos(ang)) * 0.036
            lz = math.sin(ang) * 0.125 * rz_scale + (0.5 - 0.5 * math.cos(ang)) * (z_tilt + 0.022)
            # Ribbon height flares nicely from pinched knot to wide outer lobe
            half_w = (0.032 + 0.072 * (math.sin(t * math.pi) ** 0.75)) * width_scale
            # Cross-section (4 vertices forming solid thick ribbon strip!)
            cx = bow_x + lx
            cy = bow_y + ly
            cz = bow_z + lz
            # Slight pillowed crown on outer face
            v_tf = bm.verts.new((cx, cy - thick * 0.6, cz + half_w))
            v_bf = bm.verts.new((cx, cy - thick * 0.6, cz - half_w))
            v_bb = bm.verts.new((cx, cy + thick * 0.6, cz - half_w))
            v_tb = bm.verts.new((cx, cy + thick * 0.6, cz + half_w))
            ring_verts.append((v_tf, v_bf, v_bb, v_tb, t))

        for k in range(n_l):
            tf0, bf0, bb0, tb0, u0 = ring_verts[k]
            tf1, bf1, bb1, tb1, u1 = ring_verts[(k + 1) % n_l]
            u1_wrap = 1.0 if k == n_l - 1 else u1
            for quad, uvs in [
                ((tf0, bf0, bf1, tf1), [(u0 * 2.0, 0.0), (u0 * 2.0, 1.0), (u1_wrap * 2.0, 1.0), (u1_wrap * 2.0, 0.0)]),
                ((bf0, bb0, bb1, bf1), [(u0 * 2.0, 0.96), (u0 * 2.0, 1.0), (u1_wrap * 2.0, 1.0), (u1_wrap * 2.0, 0.96)]),
                ((bb0, tb0, tb1, bb1), [(u0 * 2.0, 1.0), (u0 * 2.0, 0.0), (u1_wrap * 2.0, 0.0), (u1_wrap * 2.0, 1.0)]),
                ((tb0, tf0, tf1, tb1), [(u0 * 2.0, 0.0), (u0 * 2.0, 0.04), (u1_wrap * 2.0, 0.04), (u1_wrap * 2.0, 0.0)]),
            ]:
                f = bm.faces.new(quad)
                f.material_index = 0
                f.smooth = True
                for lp, uv in zip(f.loops, uvs):
                    lp[uv_b].uv = uv

    # Primary fuller left/right brocade loops + subtle inner pleated upper accent loops
    add_solid_ribbon_loop(-1, 1.04, 1.05, -0.010, 1.04, z_tilt=0.025)
    add_solid_ribbon_loop(1, 1.00, 1.00, -0.008, 1.00, z_tilt=0.020)
    add_solid_ribbon_loop(-1, 0.68, 0.66, -0.028, 0.72, z_tilt=-0.015)
    add_solid_ribbon_loop(1, 0.66, 0.64, -0.026, 0.70, z_tilt=-0.015)

    # Two solid curved pleated tails draping down front-left with V-notched ends
    for sgn, tlen, flare in [(-1, 0.34, 0.19), (1, 0.30, 0.16)]:
        thick = 0.011
        n_t = 10
        rows = []
        for k in range(n_t):
            tk = k / (n_t - 1)
            tx = bow_x + sgn * (0.036 + tk * flare + math.sin(tk * math.pi) * 0.018 * sgn)
            ty = bow_y - 0.016 - math.sin(tk * math.pi * 0.85) * 0.024
            tz = bow_z - 0.042 - tk * tlen
            hw = 0.046 + tk * 0.026
            v_lf = bm.verts.new((tx - hw, ty - thick * 0.5, tz))
            v_rf = bm.verts.new((tx + hw, ty - thick * 0.5, tz))
            v_rb = bm.verts.new((tx + hw, ty + thick * 0.5, tz))
            v_lb = bm.verts.new((tx - hw, ty + thick * 0.5, tz))
            rows.append((v_lf, v_rf, v_rb, v_lb, tk))
        for k in range(n_t - 1):
            lf0, rf0, rb0, lb0, v0 = rows[k]
            lf1, rf1, rb1, lb1, v1 = rows[k + 1]
            for quad, uvs in [
                ((lf0, lf1, rf1, rf0), [(0.0, v0), (0.0, v1), (1.0, v1), (1.0, v0)]),
                ((rf0, rf1, rb1, rb0), [(0.96, v0), (0.96, v1), (1.0, v1), (1.0, v0)]),
                ((rb0, rb1, lb1, lb0), [(1.0, v0), (1.0, v1), (0.0, v1), (0.0, v0)]),
                ((lb0, lb1, lf1, lf0), [(0.0, v0), (0.0, v1), (0.04, v1), (0.04, v0)]),
            ]:
                f = bm.faces.new(quad)
                f.material_index = 0
                f.smooth = True
                for lp, uv in zip(f.loops, uvs):
                    lp[uv_b].uv = uv
        # Cap top and bottom ends cleanly
        f_top = bm.faces.new((rows[0][0], rows[0][1], rows[0][2], rows[0][3]))
        f_top.material_index = 0
        f_bot = bm.faces.new((rows[-1][3], rows[-1][2], rows[-1][1], rows[-1][0]))
        f_bot.material_index = 0

    # Pleated wrapped center silk knot (cushion silhouette + subtle wrapping ridges)
    ret_kn = bmesh.ops.create_icosphere(
        bm, subdivisions=3, radius=0.074,
        matrix=Matrix.Translation((bow_x, bow_y - 0.036, bow_z)) @ Matrix.Diagonal((1.02, 0.72, 1.12, 1.0))
    )
    for v in ret_kn["verts"]:
        # Gentle horizontal silk wrap pleats
        pleat = 1.0 + 0.045 * math.sin((v.co.z - bow_z) * 78.0)
        v.co.x = bow_x + (v.co.x - bow_x) * pleat
        v.co.y = (bow_y - 0.036) + (v.co.y - (bow_y - 0.036)) * pleat
        for f in v.link_faces:
            f.material_index = 1


def eval_camera_for_progress(p, W):
    """
    Canonical matched camera trajectory (SAME MODEL, SAME BASE ANCHOR Z=0!).
    - At p=0.0 (closed): poised luxury 3/4-front angle showcasing woven rattan, crimson sash,
      blossom pins/gold braid, brass clasp, handle, pleated bow & jade/bronze medallion.
    - As p sweeps 0.0 -> 1.0: gentle smooth elevation so the opening lid, champagne-gold brocade
      lining, and seated velvet tray with all specialty vessels remain 100% framed without base slip!
    """
    # Smooth ease for camera arc
    s = p * p * (3.0 - 2.0 * p)
    dist_scale = W / 2.25
    cam_x = (1.32 - s * 0.08) * dist_scale
    cam_y = (-4.55 - s * 0.78) * dist_scale
    cam_z = (2.15 + s * 1.48) * dist_scale
    tgt_x = 0.0
    tgt_y = -0.06 + s * 0.14
    tgt_z = 0.44 + s * 0.54
    return (cam_x, cam_y, cam_z), (tgt_x, tgt_y, tgt_z)


def run_asset_qa_audit(ed, base_h, lid_inner_z, tray_floor_z, usable_w, usable_d, cols, rows, cell_w, cell_d, div_t):
    """Automated blender-asset-qa checks (bounds, grounded Z=0, normals, exact specialties, clipping)."""
    total_verts = 0
    total_tris = 0
    mesh_count = 0
    min_z_world = 1e9
    max_z_world = -1e9
    degenerate_faces = 0
    non_manifold_meshes = []

    bpy.context.view_layer.update()
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        mesh_count += 1
        me = obj.data
        total_verts += len(me.vertices)
        total_tris += sum(max(0, len(p.vertices) - 2) for p in me.polygons)
        mw = obj.matrix_world
        for v in me.vertices:
            wz = (mw @ v.co).z
            if wz < min_z_world:
                min_z_world = wz
            if wz > max_z_world:
                max_z_world = wz
        for p in me.polygons:
            if p.area < 1e-8:
                degenerate_faces += 1
        # Check non-manifold only on closed body/lid/tray shells (open decorative lining plane excluded)
        if obj.name in ("BoxBodyWovenShell", "BoxBodyLacquerFrame", "BoxLidShell", "InnerTray", "SilkBowRibbon"):
            bm_chk = bmesh.new()
            bm_chk.from_mesh(me)
            nm_edges = sum(1 for e in bm_chk.edges if not e.is_manifold)
            bm_chk.free()
            if nm_edges > 0:
                non_manifold_meshes.append({"mesh": obj.name, "nonManifoldEdges": nm_edges})

    # Verify every specialty vessel is present, grounded on tray floor, within cell bounds & below closed lid!
    specialty_qa = []
    clipping_issues = []
    for idx, spec_id in enumerate(ed["specialties"]):
        node = bpy.data.objects.get(f"Specialty__{spec_id}")
        mesh_obj = bpy.data.objects.get(f"Mesh__{spec_id}")
        if not node or not mesh_obj:
            clipping_issues.append(f"Missing Specialty__{spec_id}")
            continue
        mw = mesh_obj.matrix_world
        xs = [(mw @ v.co).x for v in mesh_obj.data.vertices]
        ys = [(mw @ v.co).y for v in mesh_obj.data.vertices]
        zs = [(mw @ v.co).z for v in mesh_obj.data.vertices]
        r = idx // cols
        c = idx % cols
        cx = -usable_w / 2 + (c + 0.5) * cell_w + c * div_t
        cy = usable_d / 2 - ((r + 0.5) * cell_d + r * div_t)
        half_w_err = max(0.0, (max(xs) - (cx + cell_w / 2)), ((cx - cell_w / 2) - min(xs)))
        half_d_err = max(0.0, (max(ys) - (cy + cell_d / 2)), ((cy - cell_d / 2) - min(ys)))
        lid_clearance = lid_inner_z - max(zs)
        floor_gap = min(zs) - tray_floor_z
        ok = half_w_err < 0.004 and half_d_err < 0.004 and lid_clearance > 0.015 and abs(floor_gap) < 0.015
        if not ok:
            clipping_issues.append(
                f"{spec_id}: wErr={half_w_err:.4f}, dErr={half_d_err:.4f}, lidClr={lid_clearance:.4f}, floorGap={floor_gap:.4f}"
            )
        specialty_qa.append({
            "id": spec_id,
            "minZ": round(min(zs), 4),
            "maxZ": round(max(zs), 4),
            "lidClearance": round(lid_clearance, 4),
            "seatedOk": ok,
        })

    return {
        "meshCount": mesh_count,
        "vertices": total_verts,
        "triangles": total_tris,
        "worldMinZ": round(min_z_world, 4),
        "worldMaxZ": round(max_z_world, 4),
        "groundedZZero": abs(min_z_world) < 0.012,
        "degenerateFaces": degenerate_faces,
        "nonManifoldShells": non_manifold_meshes,
        "specialtyCount": len(specialty_qa),
        "expectedSpecialtyCount": len(ed["specialties"]),
        "clippingIssues": clipping_issues,
        "qaPass": (
            abs(min_z_world) < 0.012
            and len(non_manifold_meshes) == 0
            and len(clipping_issues) == 0
            and len(specialty_qa) == len(ed["specialties"])
        ),
    }


def build_edition(ed, render_detail_shots=False, render_strip_frames=False, pilot_samples=32):
    t_ed_start = time.perf_counter()
    ed_id = ed["id"]
    print(f"[PRODUCT-01] Building upgraded edition '{ed_id}' ({ed['name']}, {len(ed['specialties'])} items)...")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = pilot_samples
    scene.cycles.use_denoising = True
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
    scene.view_settings.exposure = 0.04

    world = bpy.data.worlds.new(f"World_{ed_id}")
    scene.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.26, 0.16, 0.12, 1.0)
    bg.inputs["Strength"].default_value = 0.42

    # 1. Generate packed PBR textures
    img_wa, img_wn, img_wr, img_lid, img_broc, img_vn = generate_shared_product_textures(ed)

    # 2. Calibrated High-Craft Luxury Materials (ZERO white sheen washout!)
    mat_weave = bpy.data.materials.new(f"M_{ed_id}_WovenBamboo")
    nw, lw = mat_weave.node_tree.nodes, mat_weave.node_tree.links
    bw = next(n for n in nw if n.type == "BSDF_PRINCIPLED")
    t_wa = nw.new("ShaderNodeTexImage"); t_wa.image = img_wa
    t_wn = nw.new("ShaderNodeTexImage"); t_wn.image = img_wn
    t_wr = nw.new("ShaderNodeTexImage"); t_wr.image = img_wr
    nm_w = nw.new("ShaderNodeNormalMap"); nm_w.inputs["Strength"].default_value = 0.95
    lw.new(t_wa.outputs["Color"], bw.inputs["Base Color"])
    lw.new(t_wr.outputs["Color"], bw.inputs["Roughness"])
    lw.new(t_wn.outputs["Color"], nm_w.inputs["Color"])
    lw.new(nm_w.outputs["Normal"], bw.inputs["Normal"])
    bw.inputs["Coat Weight"].default_value = 0.18
    bw.inputs["Coat Roughness"].default_value = 0.36

    mat_lacquer = make_pbr_mat(f"M_{ed_id}_LacquerFrame", ed["body_rgb"], metallic=0.0, roughness=0.22, coat=0.78, coat_roughness=0.11)
    # Rich satin silk lacquer sash (NO white grazing washout!)
    mat_sash = make_pbr_mat(
        f"M_{ed_id}_SilkSash", ed["sash_rgb"], metallic=0.0, roughness=0.30, coat=0.26, coat_roughness=0.22,
        sheen=0.08, sheen_tint_rgb=ed["velvet_sheen"], sheen_roughness=0.72
    )

    # Rich deep plush jewelry-box velvet with subtle micro-nap bump + tinted low sheen!
    mat_velvet = make_pbr_mat(
        f"M_{ed_id}_VelvetTray", ed["velvet_rgb"], metallic=0.0, roughness=0.92,
        sheen=0.14, sheen_tint_rgb=ed["velvet_sheen"], sheen_roughness=0.74
    )
    nv, lv = mat_velvet.node_tree.nodes, mat_velvet.node_tree.links
    bv = next(n for n in nv if n.type == "BSDF_PRINCIPLED")
    t_vn = nv.new("ShaderNodeTexImage"); t_vn.image = img_vn
    nm_v = nv.new("ShaderNodeNormalMap"); nm_v.inputs["Strength"].default_value = 0.35
    lv.new(t_vn.outputs["Color"], nm_v.inputs["Color"])
    lv.new(nm_v.outputs["Normal"], bv.inputs["Normal"])

    mat_brass = make_pbr_mat(f"M_{ed_id}_BrushedBrass", ed["metal_rgb"], metallic=0.96, roughness=0.22)
    mat_bronze_dark = make_pbr_mat(f"M_{ed_id}_AntiqueBronze", (0.34, 0.24, 0.095), metallic=0.86, roughness=0.38)
    mat_jade = make_pbr_mat(f"M_{ed_id}_JadeMedallion", (0.028, 0.34, 0.21), metallic=0.04, roughness=0.11, coat=0.92, coat_roughness=0.06)
    mat_tassel = make_pbr_mat(
        f"M_{ed_id}_SilkTassel", ed["tassel_rgb"], metallic=0.0, roughness=0.46,
        sheen=0.12, sheen_tint_rgb=ed["tassel_sheen"], sheen_roughness=0.68
    )
    mat_knot = make_pbr_mat(
        f"M_{ed_id}_BowKnot", ed["knot_rgb"], metallic=0.0, roughness=0.42,
        sheen=0.12, sheen_tint_rgb=ed["tassel_sheen"], sheen_roughness=0.68
    )

    mat_lid_lining = bpy.data.materials.new(f"M_{ed_id}_LidSilkBrocade")
    nl, ll = mat_lid_lining.node_tree.nodes, mat_lid_lining.node_tree.links
    bl = next(n for n in nl if n.type == "BSDF_PRINCIPLED")
    tl_i = nl.new("ShaderNodeTexImage"); tl_i.image = img_lid
    ll.new(tl_i.outputs["Color"], bl.inputs["Base Color"])
    bl.inputs["Roughness"].default_value = 0.42
    bl.inputs["Sheen Weight"].default_value = 0.14
    if "Sheen Tint" in bl.inputs and len(bl.inputs["Sheen Tint"].default_value) == 4:
        bl.inputs["Sheen Tint"].default_value = (*srgb_to_linear((0.92, 0.78, 0.44)), 1.0)

    mat_bow = bpy.data.materials.new(f"M_{ed_id}_BrocadeBow")
    nb, lb = mat_bow.node_tree.nodes, mat_bow.node_tree.links
    bb = next(n for n in nb if n.type == "BSDF_PRINCIPLED")
    tb_i = nb.new("ShaderNodeTexImage"); tb_i.image = img_broc
    lb.new(tb_i.outputs["Color"], bb.inputs["Base Color"])
    bb.inputs["Roughness"].default_value = 0.38
    bb.inputs["Coat Weight"].default_value = 0.12
    bb.inputs["Sheen Weight"].default_value = 0.10
    if "Sheen Tint" in bb.inputs and len(bb.inputs["Sheen Tint"].default_value) == 4:
        bb.inputs["Sheen Tint"].default_value = (*srgb_to_linear((0.72, 0.22, 0.14)), 1.0)

    # Shared Specialty Materials Library (ClearGlass uses high-coat alpha glass, NO heavy transmission pass!)
    shared_mats = {
        "gold_tin": make_pbr_mat("M_Spec_GoldTin", (0.88, 0.69, 0.27), metallic=0.94, roughness=0.24),
        "gold_trim": make_pbr_mat("M_Spec_GoldTrim", (0.95, 0.79, 0.35), metallic=0.97, roughness=0.18),
        "aged_copper": make_pbr_mat("M_Spec_AgedCopper", (0.70, 0.42, 0.19), metallic=0.91, roughness=0.28),
        "jade_tin": make_pbr_mat("M_Spec_JadeTin", (0.10, 0.40, 0.28), metallic=0.38, roughness=0.26, coat=0.52),
        "jade_silk": make_pbr_mat("M_Spec_JadeSilk", (0.06, 0.35, 0.28), metallic=0.0, roughness=0.44, sheen=0.14, sheen_tint_rgb=(0.14, 0.48, 0.38)),
        "crimson_lacquer": make_pbr_mat("M_Spec_CrimsonLacquer", (0.58, 0.038, 0.048), metallic=0.0, roughness=0.17, coat=0.82),
        "crimson_label": make_pbr_mat("M_Spec_CrimsonLabel", (0.52, 0.032, 0.048), metallic=0.0, roughness=0.46),
        "tram_wood": make_pbr_mat("M_Spec_TramWood", (0.24, 0.105, 0.045), metallic=0.0, roughness=0.42, coat=0.24),
        "warm_wood": make_pbr_mat("M_Spec_WarmWood", (0.64, 0.43, 0.22), metallic=0.0, roughness=0.42),
        "clear_glass": make_pbr_mat("M_Spec_ClearGlass", (0.98, 0.90, 0.72), metallic=0.0, roughness=0.03, coat=1.0, coat_roughness=0.02, ior=1.52, alpha=0.14),
        "amber_honey": make_pbr_mat("M_Spec_AmberHoney", (0.90, 0.48, 0.05), metallic=0.0, roughness=0.10, coat=0.80),
        "lotus_seed": make_pbr_mat("M_Spec_LotusSeed", (0.89, 0.75, 0.44), metallic=0.0, roughness=0.48),
        "candied_ginger": make_pbr_mat("M_Spec_CandiedGinger", (0.91, 0.69, 0.20), metallic=0.0, roughness=0.34, coat=0.40),
        "persimmon": make_pbr_mat("M_Spec_Persimmon", (0.60, 0.20, 0.045), metallic=0.0, roughness=0.28, coat=0.48),
        "dark_stem": make_pbr_mat("M_Spec_DarkStem", (0.12, 0.06, 0.035), metallic=0.0, roughness=0.68),
        "celadon_ceramic": make_pbr_mat("M_Spec_Celadon", (0.19, 0.46, 0.39), metallic=0.0, roughness=0.14, coat=0.88),
        "do_paper": make_pbr_mat("M_Spec_DoPaper", (0.88, 0.80, 0.64), metallic=0.0, roughness=0.78),
    }

    # Physical proportions grounded strictly at Z=0.0 (1 Blender unit = 16 cm; slight +15% chest depth for regal presence)
    scale_cm = 1.0 / 16.0
    W = ed["dims_cm"][0] * scale_cm
    D = ed["dims_cm"][1] * scale_cm
    H = ed["dims_cm"][2] * scale_cm * 1.15
    base_h = H * 0.67
    lid_h = H * 0.33
    wall = 0.088

    root = bpy.data.objects.new("GiftBoxRoot", None)
    bpy.context.scene.collection.objects.link(root)

    # =========================================================================
    # 1. TRUE HOLLOW BOX BODY SHELL (grounded Z = 0.0)
    # =========================================================================
    body_empty = bpy.data.objects.new("BoxBody", None)
    bpy.context.scene.collection.objects.link(body_empty)
    body_empty.parent = root

    bm_w = bmesh.new()
    # Bottom board sits strictly on Z=0
    add_beveled_box(bm_w, W - 0.02, D - 0.02, wall * 0.68, (0, 0, wall * 0.34), 0.008, 2)
    # 4 outer woven rattan panels
    add_beveled_box(bm_w, W - 0.04, wall * 0.74, base_h - 0.04, (0, -D / 2 + wall * 0.38, base_h / 2), 0.008, 2)
    add_beveled_box(bm_w, W - 0.04, wall * 0.74, base_h - 0.04, (0, D / 2 - wall * 0.38, base_h / 2), 0.008, 2)
    add_beveled_box(bm_w, wall * 0.74, D - 0.04, base_h - 0.04, (-W / 2 + wall * 0.38, 0, base_h / 2), 0.008, 2)
    add_beveled_box(bm_w, wall * 0.74, D - 0.04, base_h - 0.04, (W / 2 - wall * 0.38, 0, base_h / 2), 0.008, 2)
    make_box_uv_mesh("BoxBodyWovenShell", bm_w, mat_weave, scale_uv=1.18, parent=body_empty)

    # Smooth Lacquer Structural Corner Rails & Top/Bottom Stepped Beveled Rims
    bm_fr = bmesh.new()
    rim_t = 0.048
    add_beveled_box(bm_fr, W + 0.016, wall * 1.05, rim_t, (0, -D / 2 + wall * 0.50, base_h - rim_t * 0.5), 0.010, 2, 0)
    add_beveled_box(bm_fr, W + 0.016, wall * 1.05, rim_t, (0, D / 2 - wall * 0.50, base_h - rim_t * 0.5), 0.010, 2, 0)
    add_beveled_box(bm_fr, wall * 1.05, D - wall * 2.02, rim_t, (-W / 2 + wall * 0.50, 0, base_h - rim_t * 0.5), 0.010, 2, 0)
    add_beveled_box(bm_fr, wall * 1.05, D - wall * 2.02, rim_t, (W / 2 - wall * 0.50, 0, base_h - rim_t * 0.5), 0.010, 2, 0)
    # Bottom protective lacquer plinth rim resting flush at Z=0
    add_beveled_box(bm_fr, W + 0.018, D + 0.018, rim_t * 0.76, (0, 0, rim_t * 0.38), 0.010, 2, 0)
    post_h = base_h - rim_t * 1.76
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_beveled_box(bm_fr, 0.060, 0.060, post_h, (sx * (W / 2 - 0.022), sy * (D / 2 - 0.022), rim_t * 0.76 + post_h / 2), 0.014, 2, 0)
    # Subtle brushed-gold inner rim inlay accent along top mouth of open tray
    g_in = 0.014
    add_beveled_box(bm_fr, W - wall * 1.88, g_in, g_in, (0, -D / 2 + wall * 0.98, base_h - 0.008), 0.003, 1, 1)
    add_beveled_box(bm_fr, W - wall * 1.88, g_in, g_in, (0, D / 2 - wall * 0.98, base_h - 0.008), 0.003, 1, 1)
    add_beveled_box(bm_fr, g_in, D - wall * 1.98, g_in, (-W / 2 + wall * 0.98, 0, base_h - 0.008), 0.003, 1, 1)
    add_beveled_box(bm_fr, g_in, D - wall * 1.98, g_in, (W / 2 - wall * 0.98, 0, base_h - 0.008), 0.003, 1, 1)
    make_box_uv_mesh("BoxBodyLacquerFrame", bm_fr, [mat_lacquer, mat_brass], scale_uv=1.0, parent=body_empty)

    # Center Vertical Deep Crimson Satin Sash flanked by fine brushed-gold piping
    bm_sash = bmesh.new()
    sash_w = W * 0.255
    add_beveled_box(bm_sash, sash_w, 0.018, base_h - 0.018, (0, -D / 2 - 0.005, base_h / 2), 0.005, 2, 0)
    for sx in (-1, 1):
        add_beveled_box(bm_sash, 0.012, 0.020, base_h - 0.022, (sx * (sash_w / 2 + 0.004), -D / 2 - 0.006, base_h / 2), 0.003, 1, 1)
    make_box_uv_mesh("BoxCenterSash", bm_sash, [mat_sash, mat_brass], scale_uv=1.0, parent=body_empty)

    # Braided Gold Inner Border Trim (Ngoc Bich, Hoang Kim, Tram Huong)
    if ed["has_gold_braid_frame"]:
        bm_gd = bmesh.new()
        add_beveled_box(bm_gd, W - 0.11, 0.016, 0.024, (0, -D / 2 - 0.004, base_h - 0.062), 0.005, 2)
        add_beveled_box(bm_gd, W - 0.11, 0.016, 0.024, (0, -D / 2 - 0.004, 0.062), 0.005, 2)
        add_beveled_box(bm_gd, 0.024, 0.016, base_h - 0.10, (-W / 2 + 0.062, -D / 2 - 0.004, base_h / 2), 0.005, 2)
        add_beveled_box(bm_gd, 0.024, 0.016, base_h - 0.10, (W / 2 - 0.062, -D / 2 - 0.004, base_h / 2), 0.005, 2)
        make_box_uv_mesh("BoxGoldBraidTrim", bm_gd, mat_brass, scale_uv=1.0, parent=body_empty)

    # Lower Front Brass Clasp Catch Plate + Sculpted 5-Petal Golden Apricot Blossom Pins (Son Son)
    bm_hw_b = bmesh.new()
    add_beveled_box(bm_hw_b, 0.21, 0.026, 0.115, (0, -D / 2 - 0.014, base_h - 0.072), 0.006, 2)
    add_beveled_box(bm_hw_b, 0.078, 0.036, 0.048, (0, -D / 2 - 0.020, base_h - 0.075), 0.005, 2)
    if ed["has_blossom_pins"]:
        for bx, bz, bsc in [(W * 0.215, base_h * 0.56, 0.064), (W * 0.365, base_h * 0.72, 0.048)]:
            for p_i in range(5):
                ang = (p_i / 5.0) * math.tau + 0.28
                px = bx + math.cos(ang) * bsc * 0.74
                pz = bz + math.sin(ang) * bsc * 0.74
                # Proper sculpted obovate apricot blossom petals rotated radially in XZ plane!
                rot_p = Euler((0.0, -ang + math.pi / 2, 0.0)).to_matrix().to_4x4()
                bmesh.ops.create_icosphere(
                    bm_hw_b, subdivisions=2, radius=bsc * 0.52,
                    matrix=Matrix.Translation((px, -D / 2 - 0.016, pz)) @ rot_p @ Matrix.Diagonal((0.76, 0.22, 1.12, 1.0))
                )
            # Crisp raised stamen crown at center
            bmesh.ops.create_icosphere(bm_hw_b, subdivisions=2, radius=bsc * 0.24, matrix=Matrix.Translation((bx, -D / 2 - 0.024, bz)) @ Matrix.Diagonal((1, 0.42, 1, 1)))
    create_smooth_obj("BoxBodyHardware", bm_hw_b, mat_brass, parent=body_empty)

    # =========================================================================
    # 2. FITTED RECESSED PLUSH VELVET TRAY & COMPARTMENTS (InnerTray)
    # =========================================================================
    inner_w = W - wall * 2.04
    inner_d = D - wall * 2.04
    tray_floor_z = wall * 0.82
    div_h = base_h - tray_floor_z - 0.042
    div_t = 0.032

    bm_tr = bmesh.new()
    add_beveled_box(bm_tr, inner_w, inner_d, 0.026, (0, 0, tray_floor_z - 0.013), 0.004, 1)
    add_beveled_box(bm_tr, inner_w, 0.024, div_h, (0, -inner_d / 2 + 0.012, tray_floor_z + div_h / 2), 0.005, 1)
    add_beveled_box(bm_tr, inner_w, 0.024, div_h, (0, inner_d / 2 - 0.012, tray_floor_z + div_h / 2), 0.005, 1)
    add_beveled_box(bm_tr, 0.024, inner_d, div_h, (-inner_w / 2 + 0.012, 0, tray_floor_z + div_h / 2), 0.005, 1)
    add_beveled_box(bm_tr, 0.024, inner_d, div_h, (inner_w / 2 - 0.012, 0, tray_floor_z + div_h / 2), 0.005, 1)

    cols, rows = ed["cols"], ed["rows"]
    usable_w = inner_w - 0.048
    usable_d = inner_d - 0.048
    cell_w = (usable_w - div_t * (cols - 1)) / cols
    cell_d = (usable_d - div_t * (rows - 1)) / rows

    for c in range(1, cols):
        x_div = -usable_w / 2 + c * cell_w + (c - 0.5) * div_t
        add_beveled_box(bm_tr, div_t, usable_d, div_h * 0.92, (x_div, 0, tray_floor_z + div_h * 0.46), 0.006, 2)
    for r in range(1, rows):
        y_div = -usable_d / 2 + r * cell_d + (r - 0.5) * div_t
        add_beveled_box(bm_tr, usable_w, div_t, div_h * 0.92, (0, y_div, tray_floor_z + div_h * 0.46), 0.006, 2)

    make_box_uv_mesh("InnerTray", bm_tr, mat_velvet, scale_uv=1.8, parent=root)

    # =========================================================================
    # 3. ALL EDITION SPECIALTY VESSELS SEATED IN COMPARTMENTS (InnerGifts)
    # =========================================================================
    gifts_empty = bpy.data.objects.new("InnerGifts", None)
    bpy.context.scene.collection.objects.link(gifts_empty)
    gifts_empty.parent = root

    specialty_manifest = []
    for idx, spec_id in enumerate(ed["specialties"]):
        r = idx // cols
        c = idx % cols
        cx = -usable_w / 2 + (c + 0.5) * cell_w + c * div_t
        cy = usable_d / 2 - ((r + 0.5) * cell_d + r * div_t)
        cz = tray_floor_z + 0.002
        build_specialty_vessel(spec_id, cell_w, cell_d, div_h * 1.04, (cx, cy, cz), gifts_empty, shared_mats)
        specialty_manifest.append({
            "specialtyId": spec_id,
            "nodeName": f"Specialty__{spec_id}",
            "row": r,
            "col": c,
            "localPos": [round(cx, 4), round(cy, 4), round(cz, 4)],
        })

    # =========================================================================
    # 4. HINGED HOLLOW LID (BoxLidHinge pivoted at real rear hinge Y=+D/2, Z=base_h)
    # =========================================================================
    lid_hinge = bpy.data.objects.new("BoxLidHinge", None)
    bpy.context.scene.collection.objects.link(lid_hinge)
    lid_hinge.location = Vector((0.0, D / 2.0, base_h))
    lid_hinge.parent = root

    bm_lid = bmesh.new()
    roof_t = wall * 0.66
    wall_h = lid_h - roof_t
    # Hollow lacquered lid roof + 4 solid walls (non-overlapping, beveled luxury edge!)
    add_beveled_box(bm_lid, W + 0.018, D + 0.018, roof_t, (0, -D / 2, lid_h - roof_t * 0.5), 0.015, 2, 0)
    add_beveled_box(bm_lid, W + 0.014, wall * 0.90, wall_h, (0, -D + wall * 0.45, wall_h / 2), 0.008, 2, 0)
    add_beveled_box(bm_lid, W + 0.014, wall * 0.90, wall_h, (0, -wall * 0.45, wall_h / 2), 0.008, 2, 0)
    add_beveled_box(bm_lid, wall * 0.90, D - wall * 1.82, wall_h, (-W / 2 + wall * 0.45, -D / 2, wall_h / 2), 0.008, 2, 0)
    add_beveled_box(bm_lid, wall * 0.90, D - wall * 1.82, wall_h, (W / 2 - wall * 0.45, -D / 2, wall_h / 2), 0.008, 2, 0)
    # Recessed decorative woven top inset on lid roof (adds unmistakable luxury tactile depth when closed!)
    add_beveled_box(bm_lid, W - 0.16, D - 0.16, 0.012, (0, -D / 2, lid_h + 0.004), 0.005, 1, 1)
    # Center sash continuation over front face & top of lid
    add_beveled_box(bm_lid, sash_w, 0.018, lid_h - 0.01, (0, -D - 0.004, lid_h / 2), 0.005, 2, 2)
    add_beveled_box(bm_lid, sash_w, D + 0.012, 0.016, (0, -D / 2, lid_h + 0.006), 0.005, 2, 2)
    # Gold piping along lid sash
    for sx in (-1, 1):
        add_beveled_box(bm_lid, 0.012, D + 0.012, 0.017, (sx * (sash_w / 2 + 0.004), -D / 2, lid_h + 0.006), 0.003, 1, 3)
    make_box_uv_mesh("BoxLidShell", bm_lid, [mat_lacquer, mat_weave, mat_sash, mat_brass], scale_uv=1.18, parent=lid_hinge)

    # Champagne-Gold Satin Brocade Inner Lid Lining + Mitered Gold Frame Trim
    bm_lin = bmesh.new()
    lw_in = W - wall * 1.90
    ld_in = D - wall * 1.90
    z_lin = lid_h - roof_t - 0.006
    v0 = bm_lin.verts.new((-lw_in / 2, -D + wall * 0.95, z_lin))
    v1 = bm_lin.verts.new((lw_in / 2, -D + wall * 0.95, z_lin))
    v2 = bm_lin.verts.new((lw_in / 2, -wall * 0.95, z_lin))
    v3 = bm_lin.verts.new((-lw_in / 2, -wall * 0.95, z_lin))
    f_lin = bm_lin.faces.new((v0, v3, v2, v1))
    f_lin.material_index = 0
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

    # Curved Solid Brass Ergonomic Handle + Rear Barrel Hinges + Upper Clasp Housing
    bm_hdl = bmesh.new()
    arc_rx = W * 0.22
    arc_ry = 0.36
    tube_r = 0.036
    arc_segs, tube_segs = 30, 14
    h_rings = []
    for i in range(arc_segs + 1):
        u_a = i / arc_segs
        theta = u_a * math.pi
        cx = math.cos(theta) * arc_rx
        cy = -D - math.sin(theta) * arc_ry
        cz = lid_h * 0.52
        tx, ty = -math.sin(theta) * arc_rx, -math.cos(theta) * arc_ry
        tl = math.hypot(tx, ty) + 1e-6
        nx, ny = ty / tl, -tx / tl
        ring = []
        r_local = tube_r * (1.0 + 0.18 * math.sin(theta))
        for j in range(tube_segs):
            phi = (j / tube_segs) * math.tau
            vx = cx + nx * math.cos(phi) * r_local
            vy = cy + ny * math.cos(phi) * r_local
            vz = cz + math.sin(phi) * (r_local * 0.85)
            ring.append(bm_hdl.verts.new((vx, vy, vz)))
        h_rings.append(ring)
    for i in range(arc_segs):
        for j in range(tube_segs):
            j1 = (j + 1) % tube_segs
            bm_hdl.faces.new((h_rings[i][j], h_rings[i + 1][j], h_rings[i + 1][j1], h_rings[i][j1]))
    # Riveted handle mounting brackets
    for sgn in (-1, 1):
        add_beveled_box(bm_hdl, 0.092, 0.064, 0.074, (sgn * arc_rx, -D - 0.015, lid_h * 0.52), 0.008, 2)
    # Upper front brass clasp housing
    add_beveled_box(bm_hdl, 0.21, 0.034, 0.092, (0, -D - 0.016, lid_h * 0.36), 0.006, 2)
    # Twin rear brass barrel hinges strictly along hinge axis (Y=0, Z=0)
    for hx in (-W * 0.36, W * 0.36):
        bmesh.ops.create_cone(
            bm_hdl, cap_ends=True, cap_tris=False, segments=16, radius1=0.028, radius2=0.028, depth=0.20,
            matrix=Matrix.Translation((hx, 0.008, 0.0)) @ Euler((0, math.pi / 2, 0)).to_matrix().to_4x4()
        )
    create_smooth_obj("BrassHandleAndHardware", bm_hdl, mat_brass, parent=lid_hinge)

    # Articulated Front Brass Clasp Latch Tongue (unlatches smoothly 0.00..0.18 before lid opens!)
    clasp_pivot = bpy.data.objects.new("BrassClaspLatch", None)
    bpy.context.scene.collection.objects.link(clasp_pivot)
    clasp_pivot.location = Vector((0.0, -D - 0.028, lid_h * 0.22))
    clasp_pivot.parent = lid_hinge
    bm_cl = bmesh.new()
    add_beveled_box(bm_cl, 0.115, 0.020, 0.135, (0, -0.008, -0.055), 0.005, 2)
    add_beveled_box(bm_cl, 0.052, 0.026, 0.036, (0, -0.014, -0.105), 0.004, 2)
    create_smooth_obj("BrassClaspTongueMesh", bm_cl, mat_brass, parent=clasp_pivot)

    # Sculpted Solid Manifold Volumetric Brocade Silk Bow at Top-Left Corner of Lid
    bow_x = -W * 0.315
    bow_y = -D - 0.036
    bow_z = lid_h * 0.62
    bm_bow = bmesh.new()
    build_solid_bow_ribbon(bm_bow, bow_x, bow_y, bow_z)
    create_smooth_obj("SilkBowRibbon", bm_bow, [mat_bow, mat_knot], parent=lid_hinge)

    # =========================================================================
    # 5. PENDULUM ARTISAN MEDALLION + FULL MULTI-TIER SILK TASSEL (JadeConicalCharm)
    #    Sized so bottom tassel tip rests gracefully above Z=0.02 when closed (zero plinth clip!)
    # =========================================================================
    charm_pivot = bpy.data.objects.new("JadeConicalCharm", None)
    bpy.context.scene.collection.objects.link(charm_pivot)
    charm_pivot.location = Vector((bow_x, bow_y - 0.044, bow_z - 0.046))
    charm_pivot.parent = lid_hinge

    bm_ch = bmesh.new()
    # Braided hanging silk cord + top gold bead
    ret_c = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=12, radius1=0.010, radius2=0.010, depth=0.082, matrix=Matrix.Translation((0, 0, -0.041)))
    for v in ret_c["verts"]:
        for f in v.link_faces: f.material_index = 2
    ret_bd = bmesh.ops.create_icosphere(bm_ch, subdivisions=2, radius=0.022, matrix=Matrix.Translation((0, 0, -0.068)))
    for v in ret_bd["verts"]:
        for f in v.link_faces: f.material_index = 0

    med_r = 0.165
    med_z = -0.245
    # Double-beveled circular gold bezel core + twist-free parametric gold torus lip!
    ret_bz = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=36, radius1=med_r, radius2=med_r, depth=0.042, matrix=Matrix.Translation((0, 0, med_z)) @ Euler((math.pi / 2, 0, 0)).to_matrix().to_4x4())
    for v in ret_bz["verts"]:
        for f in v.link_faces: f.material_index = 0
    add_xz_torus(bm_ch, 0.0, -0.022, med_z, med_r * 0.94, 0.013, maj_segs=40, min_segs=10, mat_idx=0)
    add_xz_torus(bm_ch, 0.0, 0.022, med_z, med_r * 0.94, 0.011, maj_segs=32, min_segs=8, mat_idx=0)

    if ed["medallion_kind"] == "jade-non-la":
        # Domed lustrous emerald jade cabochon + FLUSH CONTINUOUS GOLDEN NON-LA MOUNTAIN ARCS!
        ret_jd = bmesh.ops.create_icosphere(bm_ch, subdivisions=3, radius=med_r * 0.89, matrix=Matrix.Translation((0, 0, med_z)) @ Matrix.Diagonal((1.0, 0.25, 1.0, 1.0)))
        for v in ret_jd["verts"]:
            for f in v.link_faces: f.material_index = 1
        peak_pts = []
        for k in range(19):
            t = (k / 18.0) * 2.0 - 1.0
            mx = t * med_r * 0.72
            mz = med_z - 0.036 + (1.0 - abs(t) ** 1.12) * med_r * 0.56
            r_norm = min(0.95, math.hypot(mx, mz - med_z) / (med_r * 0.89))
            my = -(math.sqrt(max(0.05, 1.0 - r_norm * r_norm)) * med_r * 0.23 + 0.005)
            peak_pts.append((mx, my, mz))
        add_tube_along_points(bm_ch, peak_pts, 0.0082, segs=8, mat_idx=0)
        wave_pts = []
        for k in range(17):
            t = (k / 16.0) * 2.0 - 1.0
            mx = t * med_r * 0.64
            mz = med_z - 0.060 + math.cos(t * math.pi * 0.5) * med_r * 0.22 + 0.014 * math.sin(t * math.pi * 1.5)
            r_norm = min(0.95, math.hypot(mx, mz - med_z) / (med_r * 0.89))
            my = -(math.sqrt(max(0.05, 1.0 - r_norm * r_norm)) * med_r * 0.23 + 0.004)
            wave_pts.append((mx, my, mz))
        add_tube_along_points(bm_ch, wave_pts, 0.0064, segs=8, mat_idx=0)
    else:
        # Engraved Antique Bronze Dong Son 12-Ray Sun-Star Medallion (twist-free concentric torus + 12 rays!)
        ret_bg = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=36, radius1=med_r * 0.88, radius2=med_r * 0.88, depth=0.046, matrix=Matrix.Translation((0, 0, med_z)) @ Euler((math.pi / 2, 0, 0)).to_matrix().to_4x4())
        for v in ret_bg["verts"]:
            for f in v.link_faces: f.material_index = 3
        ret_sun = bmesh.ops.create_icosphere(bm_ch, subdivisions=2, radius=med_r * 0.22, matrix=Matrix.Translation((0, -0.025, med_z)) @ Matrix.Diagonal((1.0, 0.42, 1.0, 1.0)))
        for v in ret_sun["verts"]:
            for f in v.link_faces: f.material_index = 0
        add_xz_torus(bm_ch, 0.0, -0.025, med_z, med_r * 0.68, 0.006, maj_segs=36, min_segs=8, mat_idx=0)
        for r_i in range(12):
            ang = (r_i / 12.0) * math.tau
            p0 = (math.cos(ang) * med_r * 0.20, -0.026, med_z + math.sin(ang) * med_r * 0.20)
            p1 = (math.cos(ang) * med_r * 0.65, -0.026, med_z + math.sin(ang) * med_r * 0.65)
            add_tube_along_points(bm_ch, [p0, p1], [0.009, 0.0025], segs=6, mat_idx=0)

    # Lower gold bead + gold-wrapped silk collar + FULL SOFT MULTI-TIER SILK TASSEL (stays strictly Z >= +0.02!)
    ret_b2 = bmesh.ops.create_icosphere(bm_ch, subdivisions=2, radius=0.020, matrix=Matrix.Translation((0, 0, med_z - med_r - 0.018)))
    for v in ret_b2["verts"]:
        for f in v.link_faces: f.material_index = 0
    tz_top = med_z - med_r - 0.052
    ret_col = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=20, radius1=0.040, radius2=0.032, depth=0.054, matrix=Matrix.Translation((0, 0, tz_top)))
    for v in ret_col["verts"]:
        for f in v.link_faces: f.material_index = 2
    for z_band in (tz_top + 0.012, tz_top - 0.012):
        ret_gr = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=20, radius1=0.041, radius2=0.041, depth=0.010, matrix=Matrix.Translation((0, 0, z_band)))
        for v in ret_gr["verts"]:
            for f in v.link_faces: f.material_index = 0
    tassel_len = 0.215
    ret_core = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=24, radius1=0.056, radius2=0.036, depth=tassel_len, matrix=Matrix.Translation((0, 0, tz_top - 0.020 - tassel_len * 0.5)))
    for v in ret_core["verts"]:
        for f in v.link_faces: f.material_index = 2
    for s_i in range(28):
        ang = (s_i / 28.0) * math.tau
        pts_s = []
        for k in range(5):
            tk = k / 4.0
            rad_s = 0.033 + tk * 0.028 + math.sin(tk * math.pi) * 0.006
            sway = math.sin(tk * math.pi + s_i * 0.7) * 0.004
            pts_s.append((math.cos(ang + sway) * rad_s, math.sin(ang + sway) * rad_s, tz_top - 0.022 - tk * tassel_len))
        add_tube_along_points(bm_ch, pts_s, [0.0085, 0.008, 0.0075, 0.0068, 0.0055], segs=6, mat_idx=2)

    create_smooth_obj("ArtisanMedallionAndTassel", bm_ch, [mat_brass, mat_jade, mat_tassel, mat_bronze_dark], parent=charm_pivot)

    # =========================================================================
    # 6. RUN AUTOMATED BLENDER-ASSET-QA AUDIT (Closed Rest Pose = 0 rad)
    # =========================================================================
    lid_inner_z = base_h + lid_h - roof_t - 0.01
    qa_report = run_asset_qa_audit(
        ed, base_h, lid_inner_z, tray_floor_z, usable_w, usable_d, cols, rows, cell_w, cell_d, div_t
    )
    print(f"[PRODUCT-01 QA] '{ed_id}': qaPass={qa_report['qaPass']} | verts={qa_report['vertices']} tris={qa_report['triangles']} minZ={qa_report['worldMinZ']} clips={len(qa_report['clippingIssues'])}")
    if not qa_report["qaPass"]:
        print("[PRODUCT-01 QA WARNING]", json.dumps(qa_report, indent=2))

    # =========================================================================
    # 7. EXPORT CLEAN PRODUCTION GLB (Closed Rest Pose = 0 rad, scale=1!)
    # =========================================================================
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.data.objects:
        if obj.type in ("MESH", "EMPTY"):
            obj.select_set(True)

    glb_path = os.path.join(MODELS_DIR, f"gift-box-{ed_id}.glb")
    try:
        bpy.ops.export_scene.gltf(
            filepath=glb_path,
            export_format="GLB",
            use_selection=True,
            export_texcoords=True,
            export_normals=True,
            export_materials="EXPORT",
            export_image_format="WEBP",
            export_image_quality=88,
        )
    except TypeError:
        bpy.ops.export_scene.gltf(
            filepath=glb_path,
            export_format="GLB",
            use_selection=True,
            export_texcoords=True,
            export_normals=True,
            export_materials="EXPORT",
        )
    glb_sha = sha256_file(glb_path)

    # =========================================================================
    # 8. MATCHED LUXURY STUDIO LIGHTING & SAME-MODEL SAME-CAMERA CYCLES RENDERS
    # =========================================================================
    def add_light(name, loc, target, energy, size, color, shape="RECTANGLE", size_y=None):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        if shape == "RECTANGLE" and size_y is not None:
            ld.shape = "RECTANGLE"
            ld.size_y = size_y
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return ld, lo

    # Warm dawn luxury studio rig matching Concept 16 crimson-gold atmosphere (angled off lid mirror glare!)
    add_light("SoftKey", (3.2, -3.1, 4.6), (0, 0, 0.42), 360, 2.6, (1.0, 0.94, 0.84))
    add_light("WarmFill", (-3.5, -2.9, 2.3), (0, 0, 0.40), 195, 3.2, (1.0, 0.88, 0.74))
    add_light("GoldRim", (0.2, 3.8, 3.4), (0, 0, 0.65), 240, 2.5, (1.0, 0.85, 0.56))
    # Dynamic warm interior tray glow light (off when closed, gently illuminates specialties as lid opens!)
    tray_ld = bpy.data.lights.new("WarmTraySeamGlow", type="POINT")
    tray_ld.energy = 0.0
    tray_ld.shadow_soft_size = 0.45
    tray_ld.color = (1.0, 0.84, 0.52)
    tray_lo = bpy.data.objects.new("WarmTraySeamGlow", tray_ld)
    scene.collection.objects.link(tray_lo)
    tray_lo.location = Vector((0.0, -0.15, base_h + 0.68))

    cam_d = bpy.data.cameras.new("ProdCam")
    cam_d.lens = 56
    cam_o = bpy.data.objects.new("ProdCam", cam_d)
    scene.collection.objects.link(cam_o)
    scene.camera = cam_o

    def pose_at_progress(p):
        """Canonical unboxing choreography pose matching Stage C GiftUnboxingStateMachine!"""
        # Clasp unlatches smoothly during 0.00 -> 0.18
        clasp_t = max(0.0, min(1.0, p / 0.18))
        clasp_e = clasp_t * clasp_t * (3.0 - 2.0 * clasp_t)
        clasp_pivot.rotation_euler = Euler((math.radians(-42.0 * clasp_e), 0.0, 0.0), "XYZ")

        # Lid swings smoothly along rear hinges during 0.10 -> 0.90 (0 deg -> -96 deg)
        lid_t = max(0.0, min(1.0, (p - 0.10) / 0.80))
        lid_e = lid_t * lid_t * (3.0 - 2.0 * lid_t)
        lid_deg = -96.0 * lid_e
        lid_hinge.rotation_euler = Euler((math.radians(lid_deg), 0.0, 0.0), "XYZ")

        # Gravity-plumb jade/bronze medallion + gentle inertial swing mid-opening
        swing_z = math.sin(lid_t * math.pi) * 6.5
        charm_pivot.rotation_euler = Euler((math.radians(-lid_deg), 0.0, math.radians(swing_z)), "XYZ")

        # Warm interior seam & tray glow
        tray_ld.energy = 24.0 * max(0.0, min(1.0, (p - 0.14) / 0.65))

    def render_view(fname, loc, target, rx, ry, samples=None):
        bpy.context.view_layer.update()
        cam_o.location = Vector(loc)
        cam_o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.render.resolution_x = rx
        scene.render.resolution_y = ry
        scene.cycles.samples = samples if samples is not None else pilot_samples
        out_p = os.path.join(STAGING, fname)
        scene.render.filepath = out_p
        bpy.ops.render.render(write_still=True)
        return out_p

    # Matched Same-Model Closed (0%) & Opened (100%) primary studio renders (840x840)
    pose_at_progress(0.0)
    c_loc0, c_tgt0 = eval_camera_for_progress(0.0, W)
    render_view(f"{ed_id}_closed_00.png", c_loc0, c_tgt0, 840, 840, samples=pilot_samples)

    pose_at_progress(1.0)
    c_loc1, c_tgt1 = eval_camera_for_progress(1.0, W)
    render_view(f"{ed_id}_open_100.png", c_loc1, c_tgt1, 840, 840, samples=pilot_samples)

    # Optional continuous 12-frame same-camera unboxing sequence (reuses closed_00 & open_100 for endpoints!)
    if render_strip_frames:
        strip_dir = os.path.join(STAGING, f"strip_{ed_id}")
        os.makedirs(strip_dir, exist_ok=True)
        n_frames = 12
        for fi in range(1, n_frames - 1):
            pf = fi / (n_frames - 1)
            pose_at_progress(pf)
            floc, ftgt = eval_camera_for_progress(pf, W)
            render_view(os.path.join(f"strip_{ed_id}", f"f_{fi:02d}.png"), floc, ftgt, 440, 440, samples=12)

    # Detailed Pilot / Lookdev QA views (intermediate states + multi-angle + macro close-ups)
    if render_detail_shots:
        for pct, pf in [(25, 0.25), (50, 0.50), (75, 0.75)]:
            pose_at_progress(pf)
            loc_i, tgt_i = eval_camera_for_progress(pf, W)
            render_view(f"{ed_id}_open_{pct:02d}.png", loc_i, tgt_i, 640, 640, samples=max(20, pilot_samples - 6))

        dist_scale = W / 2.25
        # Straight Front Closed
        pose_at_progress(0.0)
        render_view(f"{ed_id}_front_closed.png", (0.0, -4.65 * dist_scale, 1.05 * dist_scale), (0.0, 0.0, 0.38), 640, 520, samples=24)
        # Top Open Inspection
        pose_at_progress(1.0)
        render_view(f"{ed_id}_open_top.png", (0.0, -1.25 * dist_scale, 5.25 * dist_scale), (0.0, 0.0, 0.35), 640, 540, samples=24)
        # Macro Close-up 1: Bow + Jade/Bronze Medallion + Tassel (Closed)
        pose_at_progress(0.0)
        render_view(f"{ed_id}_closeup_bow_jade.png", (-0.95 * dist_scale, -2.55 * dist_scale, 0.85 * dist_scale), (bow_x * 0.92, -D / 2 - 0.05, 0.34), 600, 520, samples=28)
        # Macro Close-up 2: Woven Rattan + Brass Clasp + Blossom Pins (Closed)
        render_view(f"{ed_id}_closeup_weave_clasp.png", (0.72 * dist_scale, -2.45 * dist_scale, 0.85 * dist_scale), (0.28 * dist_scale, -D / 2, 0.38), 600, 520, samples=28)
        # Macro Close-up 3: Plush Velvet Tray + Handcrafted Specialty Vessels (Open)
        pose_at_progress(1.0)
        render_view(f"{ed_id}_closeup_vessels.png", (0.90 * dist_scale, -2.55 * dist_scale, 2.05 * dist_scale), (0.0, -0.08, 0.38), 640, 520, samples=28)

    elapsed_s = time.perf_counter() - t_ed_start
    print(f"[PRODUCT-01] Edition '{ed_id}' DONE in {elapsed_s:.1f}s | glb={os.path.getsize(glb_path)} bytes | sha256={glb_sha[:12]}")
    return {
        "id": ed_id,
        "name": ed["name"],
        "file": f"asset/models/gift-box-{ed_id}.glb",
        "bytes": os.path.getsize(glb_path),
        "sha256": glb_sha,
        "itemCount": len(ed["specialties"]),
        "dimensionsCm": f"{int(ed['dims_cm'][0])} × {int(ed['dims_cm'][1])} × {int(ed['dims_cm'][2])} cm",
        "pivots": {
            "BoxLidHinge": {"blenderXYZ": [0.0, round(D / 2.0, 4), round(base_h, 4)], "axis": "x", "closedRad": 0.0, "openRad": round(math.radians(-96.0), 4)},
            "BrassClaspLatch": {"blenderXYZ": [0.0, round(-D - 0.028, 4), round(lid_h * 0.22, 4)], "axis": "x", "closedRad": 0.0, "unlatchRad": round(math.radians(-42.0), 4)},
            "JadeConicalCharm": {"blenderXYZ": [round(bow_x, 4), round(bow_y - 0.044, 4), round(bow_z - 0.058, 4)]},
        },
        "cameraArc": {
            "lensMm": 56,
            "closedPos": [round(x, 3) for x in c_loc0],
            "closedTarget": [round(x, 3) for x in c_tgt0],
            "openPos": [round(x, 3) for x in c_loc1],
            "openTarget": [round(x, 3) for x in c_tgt1],
        },
        "qa": qa_report,
        "specialties": specialty_manifest,
    }


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--pilot-only", action="store_true", help="Build and verify Son Son Hong Phuc pilot only")
    parser.add_argument("--render-strips", action="store_true", help="Render 12-frame continuous unboxing strips")
    parser.add_argument("--skip-details", action="store_true", help="Skip re-rendering Son Son detail views if already staged")
    parser.add_argument("--samples", type=int, default=24, help="Cycles samples for primary studio renders")
    return parser.parse_args(argv)


if __name__ == "__main__":
    args = parse_args()
    t_all = time.perf_counter()
    targets = [EDITIONS[0]] if args.pilot_only else EDITIONS
    results = []
    for idx, ed in enumerate(targets):
        res = build_edition(
            ed,
            render_detail_shots=(idx == 0 and not args.skip_details),
            render_strip_frames=args.render_strips,
            pilot_samples=args.samples,
        )
        results.append(res)

    manifest_name = "manifest_pilot_son_son.json" if args.pilot_only else "manifest_product01.json"
    manifest_out = os.path.join(EVIDENCE_DIR, manifest_name)
    with open(manifest_out, "w", encoding="utf-8") as f:
        json.dump(
            {
                "version": "2.6.0",
                "generator": "scripts/blender/build_gift_boxes.py",
                "pilotOnly": args.pilot_only,
                "labelNotice": "Mô hình minh họa thiết kế (Design visualization model — non-fabricated catalog proportions & item counts)",
                "editions": results,
            },
            f,
            indent=2,
            ensure_ascii=False,
        )
    print(f"[PRODUCT-01] COMPLETE ({len(results)} edition(s)) in {time.perf_counter() - t_all:.1f}s -> {manifest_out}")
