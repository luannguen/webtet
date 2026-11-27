"""
LX-V2-06A (P0): Premium Vietnamese Luxury Gift Hamper, Fitted Compartmentalized Velvet Tray,
and All 12 Authentic Regional Specialty Vessels for All 4 Editions (Blender 5.3.0 CLI + bpy).

Design reference parity:
  - edition-son-son.webp & opened-box.webp (Son Son Hong Phuc: 36x28x12 cm, 6 items, 3x2 tray)
  - edition-ngoc-bich.webp (Ngoc Bich An Khang: 38x30x13 cm, 8 items, 4x2 tray)
  - edition-hoang-kim.webp (Hoang Kim Thinh Vuong: 40x31x13 cm, 10 items, 5x2 tray)
  - edition-tram-huong.webp (Tram Huong Phu Quy: 44x34x14 cm, 12 items, 4x3 tray)

Canonical GLB Node Contract (compatible with GiftBox3DCanvas & InteractiveGiftShowcase):
  - GiftBoxRoot
    - BoxBody (real hollow shell: outer beveled lacquer frame, inner walls, bottom, woven rattan panels,
               center sash/lacquer band, lower brass clasp, apricot blossom brass pins on Son Son)
    - InnerTray (recessed deep-velvet tray liner + physical compartment dividers fitted per edition)
    - InnerGifts
      - Specialty__<catalog_specialty_id> (each seated squarely inside its velvet compartment!)
    - BoxLidHinge (pivoted strictly at the real rear brass hinge axis; rotation.x: 0 closed -> -1.78 rad open)
      - BoxLidShell (hollow recessed lid with physical wall thickness & beveled rim)
      - BoxLidLining (champagne-gold brocade silk inner lining with floral lotus damask & Loc Xuan emblem)
      - BrassHandle (curved ergonomic solid brass handle + mounting brackets on front lid edge)
      - BrassHingesAndClasp (rear twin brass barrel hinges + front upper brass latch)
      - SilkBowRibbon (sculpted layered brocade silk bow loops, pleated tails & center knot)
      - JadeConicalCharm (pendulum pivot hanging medallion + multi-strand silk tassel)

Outputs:
  - asset/models/gift-box-{son-son,ngoc-bich,hoang-kim,tram-huong}.glb
  - .staging/lx-v2/product/{edition}_{closed,open,closeup,top}.png (Cycles studio QA renders)
  - .staging/lx-v2/product/manifest_06a.json
"""
import json
import math
import os
import time
import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
STAGING = os.path.join(ROOT, ".staging", "lx-v2", "product")
MODELS_DIR = os.path.join(ROOT, "asset", "models")
os.makedirs(STAGING, exist_ok=True)
os.makedirs(MODELS_DIR, exist_ok=True)

# Canonical edition specifications from src/services/catalogData.ts (do NOT alter prices/counts!)
EDITIONS = [
    {
        "id": "son-son",
        "name": "Sơn Son Hồng Phúc",
        "dims_cm": (36.0, 28.0, 12.0),
        "cols": 3,
        "rows": 2,
        "body_rgb": (0.56, 0.045, 0.055),
        "weave_rgb": (0.62, 0.055, 0.065),
        "trim_rgb": (0.52, 0.04, 0.05),
        "sash_rgb": (0.48, 0.035, 0.045),
        "velvet_rgb": (0.20, 0.018, 0.024),
        "metal_rgb": (0.88, 0.71, 0.34),
        "medallion_kind": "jade-non-la",
        "tassel_rgb": (0.04, 0.38, 0.24),
        "knot_rgb": (0.04, 0.38, 0.24),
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
        "body_rgb": (0.055, 0.28, 0.23),
        "weave_rgb": (0.065, 0.34, 0.28),
        "trim_rgb": (0.045, 0.24, 0.20),
        "sash_rgb": (0.58, 0.045, 0.06),
        "velvet_rgb": (0.035, 0.16, 0.13),
        "metal_rgb": (0.82, 0.65, 0.29),
        "medallion_kind": "bronze-drum",
        "tassel_rgb": (0.56, 0.04, 0.06),
        "knot_rgb": (0.62, 0.05, 0.06),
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
        "body_rgb": (0.58, 0.42, 0.12),
        "weave_rgb": (0.68, 0.50, 0.16),
        "trim_rgb": (0.50, 0.36, 0.10),
        "sash_rgb": (0.60, 0.045, 0.06),
        "velvet_rgb": (0.32, 0.03, 0.04),
        "metal_rgb": (0.90, 0.74, 0.36),
        "medallion_kind": "bronze-drum",
        "tassel_rgb": (0.58, 0.04, 0.06),
        "knot_rgb": (0.64, 0.05, 0.06),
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
        "body_rgb": (0.20, 0.085, 0.045),
        "weave_rgb": (0.26, 0.115, 0.060),
        "trim_rgb": (0.17, 0.07, 0.038),
        "sash_rgb": (0.56, 0.04, 0.055),
        "velvet_rgb": (0.20, 0.025, 0.030),
        "metal_rgb": (0.76, 0.58, 0.26),
        "medallion_kind": "bronze-drum",
        "tassel_rgb": (0.54, 0.04, 0.055),
        "knot_rgb": (0.60, 0.045, 0.06),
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
      1. Authentic woven bamboo/rattan Albedo + Normal + Roughness (zero checkerboard moire!)
      2. Champagne-gold silk brocade inner lid lining with lotus damask & circular monogram emblem
      3. Red-and-gold Vietnamese brocade ribbon texture
    """
    ed_id = ed["id"]
    size = 512
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    u = xx / size
    v = yy / size

    # 1. Woven Bamboo / Rattan Texture (natural 2-over-2 twill basket weave with fiber grain & crevice AO!)
    cells = 14.0  # comfortable physical strand width -> zero moire at web viewport distance!
    gu = u * cells
    gv = v * cells
    iu = np.floor(gu).astype(np.int32)
    iv = np.floor(gv).astype(np.int32)
    fu = gu - iu
    fv = gv - iv

    # 2x2 twill pattern: ((iu + iv) % 4) < 2 -> horizontal over vertical
    horiz_over = (((iu + iv) % 4) < 2).astype(np.float32)
    # Strand cross-section arch + fine longitudinal cane fiber lines
    h_arch = np.sin(np.clip((fv - 0.07) / 0.86, 0.0, 1.0) * math.pi) ** 0.65
    v_arch = np.sin(np.clip((fu - 0.07) / 0.86, 0.0, 1.0) * math.pi) ** 0.65
    h_weave = h_arch * (0.68 + 0.32 * np.sin(fu * math.pi))
    v_weave = v_arch * (0.68 + 0.32 * np.sin(fv * math.pi))

    h_fiber = 0.05 * np.sin(fv * 34.0 + iu * 1.7)
    v_fiber = 0.05 * np.sin(fu * 34.0 + iv * 1.7)
    height = horiz_over * np.clip(h_weave + h_fiber, 0.0, 1.0) + (1.0 - horiz_over) * np.clip(v_weave + v_fiber, 0.0, 1.0)

    # Organic hand-dyed lacquer color variation
    var = 0.90 + 0.14 * np.sin(u * 13.0 + v * 9.0) * np.cos(u * 7.0 - v * 15.0)
    base_rgb = np.array(ed["weave_rgb"], dtype=np.float32)
    crevice_rgb = base_rgb * 0.26
    hi_rgb = np.clip(base_rgb * 1.32 + 0.04, 0.0, 0.95)
    t_w = np.clip(height * 0.92, 0.0, 1.0)[..., None]
    weave_albedo = (crevice_rgb * (1.0 - t_w) + (base_rgb * 0.65 + hi_rgb * 0.35) * t_w) * var[..., None]

    # OpenGL tangent-space Normal map
    du_h = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 3.8
    dv_h = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 3.8
    nx, ny, nz = -du_h, -dv_h, np.ones_like(height)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    weave_norm = np.stack([(nx / nl) * 0.5 + 0.5, (ny / nl) * 0.5 + 0.5, (nz / nl) * 0.5 + 0.5], axis=-1)

    # Roughness: lacquer-coated rattan ridges ~0.34, deeper crevices ~0.68
    rough = np.clip(0.66 - height * 0.32, 0.26, 0.72)
    weave_rough = np.stack([rough, rough, rough], axis=-1)

    # 2. Champagne-Gold Silk Brocade Inner Lid Lining (soft warm silk with floral lotus damask + central medallion!)
    silk_base = np.array([0.84, 0.71, 0.45], dtype=np.float32)
    silk_hi = np.array([0.93, 0.83, 0.59], dtype=np.float32)
    silk_emboss = np.array([0.62, 0.44, 0.18], dtype=np.float32)
    # Fine horizontal silk slub weave + subtle lotus damask pattern
    slub = 0.5 + 0.5 * np.sin(v * 240.0 + np.sin(u * 26.0) * 1.5)
    damask = (
        0.5
        + 0.5 * np.sin((u - 0.5) * 22.0) * np.cos((v - 0.5) * 18.0)
        * np.cos(np.sqrt(((u - 0.5) * 14.0) ** 2 + ((v - 0.5) * 14.0) ** 2))
    )
    # Central heritage circular seal ring + calligraphy flourish in center of lid lining
    dist_c = np.sqrt(((u - 0.5) * 1.25) ** 2 + ((v - 0.54) * 1.0) ** 2)
    seal_ring = np.exp(-(((dist_c - 0.115) / 0.011) ** 2))
    seal_inner = np.exp(-(((dist_c - 0.088) / 0.005) ** 2))
    # Decorative lotus petals around monogram + horizontal bar below
    ang_c = np.arctan2(v - 0.54, (u - 0.5) * 1.25)
    lotus_ring = np.exp(-(((dist_c - 0.145) / 0.018) ** 2)) * np.clip(np.cos(ang_c * 8.0), 0.0, 1.0)
    # Subtle calligraphic stroke inside seal & brand bar below
    stroke_m = np.exp(-(((u - 0.5) / 0.045) ** 2 + ((v - 0.54) / 0.014) ** 2))
    bar_m = np.exp(-(((u - 0.5) / 0.16) ** 2 + ((v - 0.36) / 0.012) ** 2))
    emboss_mask = np.clip(seal_ring + seal_inner * 0.65 + lotus_ring * 0.55 + stroke_m * 0.8 + bar_m * 0.75, 0.0, 1.0)
    # Border framing stitch line inside lid
    border = (
        np.exp(-(((u - 0.07) / 0.006) ** 2)) + np.exp(-(((u - 0.93) / 0.006) ** 2))
        + np.exp(-(((v - 0.08) / 0.006) ** 2)) + np.exp(-(((v - 0.92) / 0.006) ** 2))
    )
    border = np.clip(border, 0.0, 0.6)

    lid_rgb = silk_base * (0.94 + 0.06 * slub[..., None]) + (silk_hi - silk_base) * (damask[..., None] * 0.22)
    lid_rgb = lid_rgb * (1.0 - emboss_mask[..., None] * 0.65) + silk_emboss * (emboss_mask[..., None] * 0.65)
    lid_rgb = lid_rgb * (1.0 - border[..., None] * 0.35) + silk_emboss * (border[..., None] * 0.35)

    # 3. Red-and-Gold Vietnamese Brocade Silk Texture (for Bow & Ribbons)
    b_red = np.array([0.56, 0.045, 0.06], dtype=np.float32)
    b_gold = np.array([0.88, 0.68, 0.24], dtype=np.float32)
    # Traditional Longevity (Tho) circular brocade medallion tiling
    bu = (u * 6.0) % 1.0 - 0.5
    bv = (v * 6.0) % 1.0 - 0.5
    br = np.sqrt(bu * bu + bv * bv)
    broc_ring = np.exp(-(((br - 0.30) / 0.045) ** 2))
    broc_in = np.exp(-(((br - 0.15) / 0.035) ** 2))
    broc_cross = (np.exp(-((bu / 0.035) ** 2)) + np.exp(-((bv / 0.035) ** 2))) * (br < 0.28)
    gold_pat = np.clip(broc_ring + broc_in * 0.8 + broc_cross * 0.7, 0.0, 1.0)
    broc_rgb = b_red * (1.0 - gold_pat[..., None] * 0.82) + b_gold * (gold_pat[..., None] * 0.82)

    img_wa = save_np_png(f"T_{ed_id}_WeaveAlbedo", weave_albedo, os.path.join(STAGING, f"{ed_id}_weave_albedo.png"), "sRGB")
    img_wn = save_np_png(f"T_{ed_id}_WeaveNormal", weave_norm, os.path.join(STAGING, f"{ed_id}_weave_normal.png"), "Non-Color")
    img_wr = save_np_png(f"T_{ed_id}_WeaveRough", weave_rough, os.path.join(STAGING, f"{ed_id}_weave_rough.png"), "Non-Color")
    img_lid = save_np_png(f"T_{ed_id}_LidBrocade", lid_rgb, os.path.join(STAGING, f"{ed_id}_lid_brocade.png"), "sRGB")
    img_broc = save_np_png(f"T_{ed_id}_BowBrocade", broc_rgb, os.path.join(STAGING, f"{ed_id}_bow_brocade.png"), "sRGB")
    return img_wa, img_wn, img_wr, img_lid, img_broc


def srgb_to_linear(rgb):
    """Convert sRGB (0..1) tuple to scene-linear RGB for Blender Principled BSDF inputs."""
    return tuple((c / 12.92) if c <= 0.04045 else (((c + 0.055) / 1.055) ** 2.4) for c in rgb)


def make_pbr_mat(name, base_rgb, metallic=0.0, roughness=0.4, coat=0.0, sheen=0.0, transmission=0.0, ior=1.5, alpha=1.0):
    m = bpy.data.materials.new(name)
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*srgb_to_linear(base_rgb), 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Sheen Weight"].default_value = sheen
    bsdf.inputs["Transmission Weight"].default_value = transmission
    bsdf.inputs["IOR"].default_value = ior
    bsdf.inputs["Alpha"].default_value = alpha
    if alpha < 0.99:
        m.surface_render_method = "BLENDED"
    return m


def make_box_uv_mesh(name, bm, mat, scale_uv=1.0, parent=None):
    """Apply clean box-projected UVs with consistent texel density on EVERY face (zero stretched UVs!)."""
    uv_layer = bm.loops.layers.uv.verify()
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
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    for p in mesh.polygons:
        p.use_smooth = False
    if parent:
        obj.parent = parent
    return obj


def add_beveled_box(bm, sx, sy, sz, center=(0, 0, 0), bevel_w=0.008, bevel_segs=2):
    before_faces = set(bm.faces)
    ret = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(center) @ Matrix.Diagonal((sx, sy, sz, 1.0)))
    verts = ret["verts"]
    edges = list({e for v in verts for e in v.link_edges})
    if bevel_w > 0:
        bmesh.ops.bevel(bm, geom=edges, offset=bevel_w, segments=bevel_segs, affect="EDGES", clamp_overlap=True)
    new_faces = [f for f in bm.faces if f not in before_faces]
    return list({v for f in new_faces for v in f.verts})


def create_smooth_obj(name, bm, mats, parent=None):
    uv_layer = bm.loops.layers.uv.verify()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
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
    Seated squarely on the velvet compartment floor (center_pos.z = tray floor Z),
    sized accurately to sit inside (comp_w, comp_d, comp_h) with realistic breathing margin.
    Returns parent mesh/empty named Specialty__<spec_id>.
    """
    holder = bpy.data.objects.new(f"Specialty__{spec_id}", None)
    bpy.context.scene.collection.objects.link(holder)
    holder.location = Vector(center_pos)
    holder.parent = parent

    bm = bmesh.new()
    # Fit conservatively inside compartment (84% width/depth so zero clipping with velvet dividers!)
    r_max = min(comp_w, comp_d) * 0.42
    w_fit = comp_w * 0.84
    d_fit = comp_d * 0.84
    h_fit = min(comp_h * 0.94, max(r_max * 1.9, 0.24))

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
        # Rolled brass bottom & shoulder rims
        for zr, rr in [(0.012, r * 1.03), (h * 0.77, r * 1.045), (h * 0.96, r * 1.02)]:
            ret_r = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=rr, radius2=rr, depth=0.016, matrix=Matrix.Translation((0, 0, zr)))
            tag_faces(ret_r["verts"], 1)
        # Fitted stepped canister lid
        ret_l = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=r * 1.03, radius2=r * 1.01, depth=h * 0.20, matrix=Matrix.Translation((0, 0, h * 0.87)))
        tag_faces(ret_l["verts"], 0)
        # Embossed lotus petals medallion on front face & top lid
        for k in range(6):
            ang = (k / 6.0) * math.tau
            ret_p = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * 0.16, matrix=Matrix.Translation((math.cos(ang) * r * 0.22, math.sin(ang) * r * 0.22, h * 0.98)) @ Matrix.Diagonal((1.4, 0.65, 0.22, 1)))
            tag_faces(ret_p["verts"], 1)
        # Crimson-gold band label around mid-body
        ret_b = bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=32, radius1=r * 1.012, radius2=r * 1.012, depth=h * 0.26, matrix=Matrix.Translation((0, 0, h * 0.42)))
        tag_faces(ret_b["verts"], 2)

    elif spec_id == "mat-ong-bac-ha":
        # Faceted hexagonal glass jar with warm glowing amber honey core, wooden cap + mini wooden honey dipper!
        mats = [shared_mats["amber_honey"], shared_mats["clear_glass"], shared_mats["warm_wood"], shared_mats["gold_trim"]]
        h = h_fit * 0.92
        r = r_max * 0.84
        # Inner glowing golden-amber honey body
        ret_in = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=r * 0.86, radius2=r * 0.86, depth=h * 0.66, matrix=Matrix.Translation((0, 0, h * 0.35)))
        tag_faces(ret_in["verts"], 0)
        # Outer faceted hexagonal glass wall & shoulder
        ret_gl = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=r, radius2=r, depth=h * 0.72, matrix=Matrix.Translation((0, 0, h * 0.36)))
        tag_faces(ret_gl["verts"], 1)
        ret_nk = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=20, radius1=r * 0.72, radius2=r * 0.64, depth=h * 0.12, matrix=Matrix.Translation((0, 0, h * 0.76)))
        tag_faces(ret_nk["verts"], 1)
        # Sculpted natural wooden cap
        ret_cap = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24, radius1=r * 0.72, radius2=r * 0.69, depth=h * 0.16, matrix=Matrix.Translation((0, 0, h * 0.88)))
        tag_faces(ret_cap["verts"], 2)
        # Mini wooden honey dipper nestled beside jar inside compartment!
        dx = min(comp_w * 0.32, r * 1.18)
        ret_st = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=10, radius1=0.011, radius2=0.011, depth=h * 0.72, matrix=Matrix.Translation((dx, 0, h * 0.38)) @ Euler((0, 0.18, 0)).to_matrix().to_4x4())
        tag_faces(ret_st["verts"], 2)
        for kz in range(4):
            ret_dp = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=12, radius1=0.028, radius2=0.028, depth=0.014, matrix=Matrix.Translation((dx - 0.04, 0, h * 0.68 + kz * 0.022)))
            tag_faces(ret_dp["verts"], 2)

    elif spec_id == "hat-sen-tinh-tam":
        # Clear glass jar packed with sculpted creamy golden lotus seeds + antique copper ribbed lid!
        mats = [shared_mats["lotus_seed"], shared_mats["clear_glass"], shared_mats["aged_copper"], shared_mats["gold_trim"]]
        h = h_fit * 0.92
        r = r_max * 0.88
        # Cluster of 26 sculpted cream-gold dried lotus seeds visible inside jar
        for k in range(26):
            layer = k // 7
            idx = k % 7
            ang = idx * (math.tau / 6.0) + layer * 0.55
            rr = 0.0 if idx == 0 else r * 0.48
            sx = math.cos(ang) * rr
            sy = math.sin(ang) * rr
            sz = h * (0.14 + layer * 0.165)
            ret_s = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * 0.24, matrix=Matrix.Translation((sx, sy, sz)) @ Matrix.Diagonal((1.0, 0.92, 0.86, 1)))
            tag_faces(ret_s["verts"], 0)
        # Outer square-rounded glass jar shell
        ret_j = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=16, radius1=r, radius2=r * 0.98, depth=h * 0.76, matrix=Matrix.Translation((0, 0, h * 0.38)))
        tag_faces(ret_j["verts"], 1)
        # Ribbed antique copper lid
        ret_lid = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r * 0.82, radius2=r * 0.80, depth=h * 0.17, matrix=Matrix.Translation((0, 0, h * 0.84)))
        tag_faces(ret_lid["verts"], 2)
        ret_rim = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r * 0.85, radius2=r * 0.85, depth=0.015, matrix=Matrix.Translation((0, 0, h * 0.76)))
        tag_faces(ret_rim["verts"], 3)

    elif spec_id == "mut-gung-kim-long":
        # Open-display beveled crimson lacquer presentation box filled with glistening candied ginger slices!
        mats = [shared_mats["crimson_lacquer"], shared_mats["candied_ginger"], shared_mats["gold_trim"]]
        bw = w_fit * 0.94
        bd = d_fit * 0.92
        bh = h_fit * 0.56
        wall = 0.024
        # Hollow crimson lacquer tray (floor + 4 beveled walls!)
        tag_faces(add_beveled_box(bm, bw, bd, 0.026, (0, 0, 0.013), 0.005, 1), 0)
        tag_faces(add_beveled_box(bm, bw, wall, bh, (0, -bd / 2 + wall / 2, bh / 2), 0.005, 1), 0)
        tag_faces(add_beveled_box(bm, bw, wall, bh, (0, bd / 2 - wall / 2, bh / 2), 0.005, 1), 0)
        tag_faces(add_beveled_box(bm, wall, bd - wall * 2, bh, (-bw / 2 + wall / 2, 0, bh / 2), 0.005, 1), 0)
        tag_faces(add_beveled_box(bm, wall, bd - wall * 2, bh, (bw / 2 - wall / 2, 0, bh / 2), 0.005, 1), 0)
        # Golden rim accent strips around the 4 open perimeter walls (NEVER cover the open ginger tray!)
        tag_faces(add_beveled_box(bm, bw + 0.006, wall * 0.7, 0.009, (0, -bd / 2 + wall / 2, bh + 0.003), 0.002, 1), 2)
        tag_faces(add_beveled_box(bm, bw + 0.006, wall * 0.7, 0.009, (0, bd / 2 - wall / 2, bh + 0.003), 0.002, 1), 2)
        tag_faces(add_beveled_box(bm, wall * 0.7, bd - wall, 0.009, (-bw / 2 + wall / 2, 0, bh + 0.003), 0.002, 1), 2)
        tag_faces(add_beveled_box(bm, wall * 0.7, bd - wall, 0.009, (bw / 2 - wall / 2, 0, bh + 0.003), 0.002, 1), 2)
        # Arranged glistening golden-amber candied ginger slices inside tray
        for ix in range(-2, 3):
            for iy in range(-1, 2):
                gx = ix * (bw * 0.145)
                gy = iy * (bd * 0.21)
                gz = bh * 0.62 + ((ix + iy) % 2) * 0.022
                rot = Euler((0.28 + iy * 0.12, -0.35 + ix * 0.08, ix * 0.5 + iy * 0.7)).to_matrix().to_4x4()
                ret_g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=min(bw, bd) * 0.155, matrix=Matrix.Translation((gx, gy, gz)) @ rot @ Matrix.Diagonal((1.45, 0.95, 0.26, 1)))
                tag_faces(ret_g["verts"], 1)

    elif spec_id == "hong-treo-gio-da-lat":
        # Carved dark tram-wood box with decorative slatted frame filled with glossy dried persimmons!
        mats = [shared_mats["tram_wood"], shared_mats["persimmon"], shared_mats["dark_stem"]]
        bw = w_fit * 0.94
        bd = d_fit * 0.92
        bh = h_fit * 0.58
        wall = 0.026
        # Carved wood base & 4 corner posts + upper/lower rails (authentic slatted heritage wood box!)
        tag_faces(add_beveled_box(bm, bw, bd, 0.026, (0, 0, 0.013), 0.004, 1), 0)
        for sx in (-1, 1):
            for sy in (-1, 1):
                tag_faces(add_beveled_box(bm, wall * 1.25, wall * 1.25, bh, (sx * (bw / 2 - wall * 0.6), sy * (bd / 2 - wall * 0.6), bh / 2), 0.004, 1), 0)
        for zr in (bh * 0.26, bh * 0.84):
            tag_faces(add_beveled_box(bm, bw, wall * 0.9, 0.024, (0, -bd / 2 + wall * 0.5, zr), 0.003, 1), 0)
            tag_faces(add_beveled_box(bm, bw, wall * 0.9, 0.024, (0, bd / 2 - wall * 0.5, zr), 0.003, 1), 0)
            tag_faces(add_beveled_box(bm, wall * 0.9, bd, 0.024, (-bw / 2 + wall * 0.5, 0, zr), 0.003, 1), 0)
            tag_faces(add_beveled_box(bm, wall * 0.9, bd, 0.024, (bw / 2 - wall * 0.5, 0, zr), 0.003, 1), 0)
        # 5 plump glossy amber-orange wind-dried persimmons with dark calyx stems!
        pers_coords = [(-0.23, -0.18, 0.42), (0.22, -0.18, 0.44), (-0.21, 0.20, 0.44), (0.23, 0.19, 0.42), (0.0, 0.02, 0.64)]
        pr = min(bw, bd) * 0.22
        for px, py, pz in pers_coords:
            ret_p = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=pr, matrix=Matrix.Translation((px * bw, py * bd, pz * bh)) @ Matrix.Diagonal((1.05, 0.95, 0.68, 1)))
            tag_faces(ret_p["verts"], 1)
            ret_c = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=5, radius1=pr * 0.42, radius2=pr * 0.14, depth=pr * 0.35, matrix=Matrix.Translation((px * bw, py * bd, pz * bh + pr * 0.62)))
            tag_faces(ret_c["verts"], 2)

    elif spec_id == "hat-dieu-binh-phuoc":
        # Jade-green cylindrical metal canister with rolled gold rim & sculpted golden cashew emblem!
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
        # Sculpted twin golden cashew reliefs on lid center
        for sgn in (-1, 1):
            for k in range(4):
                ang = k * 0.48
                cx = sgn * r * 0.14 + math.cos(ang) * r * 0.14 * sgn
                cy = math.sin(ang) * r * 0.18 - r * 0.08
                ret_c = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * 0.12 * (1.0 - k * 0.12), matrix=Matrix.Translation((cx, cy, h * 0.985)) @ Matrix.Diagonal((1, 1, 0.45, 1)))
                tag_faces(ret_c["verts"], 2)

    elif spec_id == "mo-rung-bac-kan":
        # Glazed celadon-jade ceramic jar with flared belly, wax-sealed lid & crimson cord tie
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
        # Top cap & golden neck cord
        bm.faces.new(rings[-1]).material_index = 1
        bm.faces.new(list(reversed(rings[0]))).material_index = 0
        ret_cd = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r * 0.68, radius2=r * 0.68, depth=0.018, matrix=Matrix.Translation((0, 0, h * 0.81)))
        tag_faces(ret_cd["verts"], 2)

    elif spec_id == "com-moc-vong":
        # Folded warm ivory Do-paper rectangular parcel tied cleanly with natural green bamboo strips (buoc lat)
        mats = [shared_mats["do_paper"], shared_mats["jade_tin"], shared_mats["crimson_label"]]
        bw, bd, bh = w_fit * 0.90, d_fit * 0.88, h_fit * 0.64
        tag_faces(add_beveled_box(bm, bw, bd, bh, (0, 0, bh / 2), 0.016, 2), 0)
        # Crossed woven bamboo tie bands (lat)
        tag_faces(add_beveled_box(bm, bw * 1.03, 0.026, bh * 1.03, (0, 0, bh / 2), 0.004, 1), 1)
        tag_faces(add_beveled_box(bm, 0.026, bd * 1.03, bh * 1.03, (0, 0, bh / 2), 0.004, 1), 1)
        # Circular crimson heritage stamp seal on top knot
        ret_s = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=20, radius1=min(bw, bd) * 0.19, radius2=min(bw, bd) * 0.18, depth=0.016, matrix=Matrix.Translation((0, 0, bh + 0.008)))
        tag_faces(ret_s["verts"], 2)

    elif spec_id == "me-xung-hoang-trieu":
        # Hand-folded Do-paper imperial Hue sweet packet wrapped with gold ribbon & square vermilion trien seal
        mats = [shared_mats["do_paper"], shared_mats["gold_trim"], shared_mats["crimson_label"]]
        bw, bd, bh = w_fit * 0.92, d_fit * 0.84, h_fit * 0.56
        tag_faces(add_beveled_box(bm, bw, bd, bh, (0, 0, bh / 2), 0.014, 2), 0)
        tag_faces(add_beveled_box(bm, bw * 0.34, bd * 1.025, bh * 1.025, (0, 0, bh / 2), 0.004, 1), 1)
        tag_faces(add_beveled_box(bm, min(bw, bd) * 0.32, min(bw, bd) * 0.32, 0.018, (0, 0, bh + 0.008), 0.003, 1), 2)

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
        # Aged hammered-bronze cylindrical tin with beaded lid lip & mini brass nut-cracker key resting on lid
        mats = [shared_mats["aged_copper"], shared_mats["gold_trim"], shared_mats["tram_wood"]]
        h = h_fit * 0.92
        r = r_max * 0.88
        ret_b = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r, radius2=r, depth=h * 0.78, matrix=Matrix.Translation((0, 0, h * 0.39)))
        tag_faces(ret_b["verts"], 0)
        ret_l = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=r * 1.04, radius2=r * 1.02, depth=h * 0.20, matrix=Matrix.Translation((0, 0, h * 0.86)))
        tag_faces(ret_l["verts"], 0)
        ret_band = bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=28, radius1=r * 1.015, radius2=r * 1.015, depth=h * 0.24, matrix=Matrix.Translation((0, 0, h * 0.42)))
        tag_faces(ret_band["verts"], 2)
        # Mini brass key resting across top lid
        tag_faces(add_beveled_box(bm, r * 1.15, 0.028, 0.014, (0, 0, h * 0.98), 0.003, 1), 1)

    else:  # tieu-phu-quoc-thot-not
        # Ribbed glass jar filled with caramelized palm-sugar nuts + crimson wax-sealed cap
        mats = [shared_mats["persimmon"], shared_mats["clear_glass"], shared_mats["crimson_lacquer"], shared_mats["gold_trim"]]
        h = h_fit * 0.90
        r = r_max * 0.85
        for k in range(20):
            layer = k // 6
            idx = k % 6
            ang = idx * (math.tau / 6.0) + layer * 0.5
            rr = 0.0 if idx == 0 else r * 0.44
            ret_n = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * 0.24, matrix=Matrix.Translation((math.cos(ang) * rr, math.sin(ang) * rr, h * (0.15 + layer * 0.18))))
            tag_faces(ret_n["verts"], 0)
        ret_g = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=18, radius1=r, radius2=r * 0.96, depth=h * 0.74, matrix=Matrix.Translation((0, 0, h * 0.37)))
        tag_faces(ret_g["verts"], 1)
        ret_c = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24, radius1=r * 0.84, radius2=r * 0.80, depth=h * 0.20, matrix=Matrix.Translation((0, 0, h * 0.83)))
        tag_faces(ret_c["verts"], 2)
        ret_r = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24, radius1=r * 0.86, radius2=r * 0.86, depth=0.015, matrix=Matrix.Translation((0, 0, h * 0.74)))
        tag_faces(ret_r["verts"], 3)

    create_smooth_obj(f"Mesh__{spec_id}", bm, mats, parent=holder)
    return holder


def build_edition(ed, render_detail_shots=False):
    t_ed_start = time.perf_counter()
    ed_id = ed["id"]
    print(f"[LX-V2-06A] Building edition '{ed_id}' ({ed['name']}, {len(ed['specialties'])} items, {ed['dims_cm']} cm)...")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.transmission_bounces = 6
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    try:
        scene.view_settings.view_transform = "AgX"
    except TypeError:
        scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = 0.08

    world = bpy.data.worlds.new(f"World_{ed_id}")
    scene.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.34, 0.26, 0.20, 1.0)
    bg.inputs["Strength"].default_value = 0.55

    # Generate packed PBR textures
    img_wa, img_wn, img_wr, img_lid, img_broc = generate_shared_product_textures(ed)

    # Core Edition Materials
    mat_weave = bpy.data.materials.new(f"M_{ed_id}_WovenBamboo")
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
    bw.inputs["Coat Weight"].default_value = 0.28
    bw.inputs["Coat Roughness"].default_value = 0.26

    mat_lacquer = make_pbr_mat(f"M_{ed_id}_LacquerFrame", ed["body_rgb"], metallic=0.0, roughness=0.24, coat=0.55)
    mat_sash = make_pbr_mat(f"M_{ed_id}_SilkSash", ed["sash_rgb"], metallic=0.0, roughness=0.38, sheen=0.75)
    mat_velvet = make_pbr_mat(f"M_{ed_id}_VelvetTray", ed["velvet_rgb"], metallic=0.0, roughness=0.88, sheen=0.85)
    mat_brass = make_pbr_mat(f"M_{ed_id}_BrushedBrass", ed["metal_rgb"], metallic=0.95, roughness=0.25)
    mat_jade = make_pbr_mat(f"M_{ed_id}_JadeMedallion", (0.045, 0.36, 0.24), metallic=0.05, roughness=0.14, coat=0.85)
    mat_tassel = make_pbr_mat(f"M_{ed_id}_SilkTassel", ed["tassel_rgb"], metallic=0.0, roughness=0.44, sheen=0.80)
    mat_knot = make_pbr_mat(f"M_{ed_id}_BowKnot", ed["knot_rgb"], metallic=0.0, roughness=0.45, sheen=0.75)

    mat_lid_lining = bpy.data.materials.new(f"M_{ed_id}_LidSilkBrocade")
    nl, ll = mat_lid_lining.node_tree.nodes, mat_lid_lining.node_tree.links
    bl = next(n for n in nl if n.type == "BSDF_PRINCIPLED")
    tl_i = nl.new("ShaderNodeTexImage"); tl_i.image = img_lid
    ll.new(tl_i.outputs["Color"], bl.inputs["Base Color"])
    bl.inputs["Roughness"].default_value = 0.44
    bl.inputs["Sheen Weight"].default_value = 0.55

    mat_bow = bpy.data.materials.new(f"M_{ed_id}_BrocadeBow")
    nb, lb = mat_bow.node_tree.nodes, mat_bow.node_tree.links
    bb = next(n for n in nb if n.type == "BSDF_PRINCIPLED")
    tb_i = nb.new("ShaderNodeTexImage"); tb_i.image = img_broc
    lb.new(tb_i.outputs["Color"], bb.inputs["Base Color"])
    bb.inputs["Roughness"].default_value = 0.42
    bb.inputs["Sheen Weight"].default_value = 0.65

    # Shared Specialty Materials Library
    shared_mats = {
        "gold_tin": make_pbr_mat("M_Spec_GoldTin", (0.86, 0.68, 0.28), metallic=0.92, roughness=0.27),
        "gold_trim": make_pbr_mat("M_Spec_GoldTrim", (0.94, 0.78, 0.36), metallic=0.96, roughness=0.20),
        "aged_copper": make_pbr_mat("M_Spec_AgedCopper", (0.72, 0.44, 0.20), metallic=0.90, roughness=0.30),
        "jade_tin": make_pbr_mat("M_Spec_JadeTin", (0.14, 0.44, 0.31), metallic=0.35, roughness=0.28, coat=0.45),
        "jade_silk": make_pbr_mat("M_Spec_JadeSilk", (0.09, 0.40, 0.33), metallic=0.0, roughness=0.46, sheen=0.78),
        "crimson_lacquer": make_pbr_mat("M_Spec_CrimsonLacquer", (0.64, 0.055, 0.065), metallic=0.0, roughness=0.18, coat=0.75),
        "crimson_label": make_pbr_mat("M_Spec_CrimsonLabel", (0.58, 0.05, 0.07), metallic=0.0, roughness=0.48),
        "tram_wood": make_pbr_mat("M_Spec_TramWood", (0.28, 0.13, 0.055), metallic=0.0, roughness=0.46, coat=0.18),
        "warm_wood": make_pbr_mat("M_Spec_WarmWood", (0.68, 0.48, 0.26), metallic=0.0, roughness=0.44),
        "clear_glass": make_pbr_mat("M_Spec_ClearGlass", (0.96, 0.96, 0.94), metallic=0.0, roughness=0.06, transmission=0.88, ior=1.51, alpha=0.34),
        "amber_honey": make_pbr_mat("M_Spec_AmberHoney", (0.82, 0.44, 0.06), metallic=0.0, roughness=0.14, coat=0.65),
        "lotus_seed": make_pbr_mat("M_Spec_LotusSeed", (0.90, 0.78, 0.48), metallic=0.0, roughness=0.52),
        "candied_ginger": make_pbr_mat("M_Spec_CandiedGinger", (0.92, 0.72, 0.24), metallic=0.0, roughness=0.38, coat=0.35),
        "persimmon": make_pbr_mat("M_Spec_Persimmon", (0.64, 0.24, 0.06), metallic=0.0, roughness=0.32, coat=0.40),
        "dark_stem": make_pbr_mat("M_Spec_DarkStem", (0.14, 0.07, 0.04), metallic=0.0, roughness=0.68),
        "celadon_ceramic": make_pbr_mat("M_Spec_Celadon", (0.24, 0.50, 0.43), metallic=0.0, roughness=0.16, coat=0.85),
        "do_paper": make_pbr_mat("M_Spec_DoPaper", (0.90, 0.83, 0.68), metallic=0.0, roughness=0.78),
    }

    # Physical dimensions scaled to Three.js viewer scale (1 Blender unit ≈ 16 cm so box width ~2.25..2.75 units!)
    # Matches exact real aspect ratio from catalog dimensionsCm!
    scale_cm = 1.0 / 16.0
    W = ed["dims_cm"][0] * scale_cm   # X width (36..44 cm -> 2.25..2.75)
    D = ed["dims_cm"][1] * scale_cm   # Y depth (28..34 cm -> 1.75..2.125)
    H = ed["dims_cm"][2] * scale_cm   # Z total height (12..14 cm -> 0.75..0.875)
    base_h = H * 0.68                 # Lower hollow hamper shell height
    lid_h = H * 0.32                  # Hinged hollow lid shell height
    wall = 0.085                      # Sturdy physical wall thickness (~1.35 cm)

    root = bpy.data.objects.new("GiftBoxRoot", None)
    bpy.context.scene.collection.objects.link(root)

    # =========================================================================
    # 1. TRUE HOLLOW BOX BODY SHELL (NO SOLID CUBE BLOCKING THE TRAY!)
    # =========================================================================
    body_empty = bpy.data.objects.new("BoxBody", None)
    bpy.context.scene.collection.objects.link(body_empty)
    body_empty.parent = root

    # Outer woven rattan side panels (front, back, left, right) + bottom board
    bm_w = bmesh.new()
    # Bottom panel
    add_beveled_box(bm_w, W - 0.02, D - 0.02, wall * 0.7, (0, 0, wall * 0.35), 0.008, 2)
    # Front woven panel (-Y is front facing viewer!)
    add_beveled_box(bm_w, W - 0.04, wall * 0.75, base_h - 0.04, (0, -D / 2 + wall * 0.38, base_h / 2), 0.008, 2)
    # Back woven panel (+Y is rear hinge side!)
    add_beveled_box(bm_w, W - 0.04, wall * 0.75, base_h - 0.04, (0, D / 2 - wall * 0.38, base_h / 2), 0.008, 2)
    # Left & right woven panels
    add_beveled_box(bm_w, wall * 0.75, D - 0.04, base_h - 0.04, (-W / 2 + wall * 0.38, 0, base_h / 2), 0.008, 2)
    add_beveled_box(bm_w, wall * 0.75, D - 0.04, base_h - 0.04, (W / 2 - wall * 0.38, 0, base_h / 2), 0.008, 2)
    make_box_uv_mesh("BoxBodyWovenShell", bm_w, mat_weave, scale_uv=1.15, parent=body_empty)

    # Smooth Lacquer Structural Corner Rails & Top/Bottom Beveled Rims (non-overlapping, zero z-fight!)
    bm_fr = bmesh.new()
    rim_t = 0.044
    # Top lip rim framing the open tray cleanly
    add_beveled_box(bm_fr, W + 0.014, wall * 1.04, rim_t, (0, -D / 2 + wall * 0.5, base_h - rim_t * 0.5), 0.009, 2)
    add_beveled_box(bm_fr, W + 0.014, wall * 1.04, rim_t, (0, D / 2 - wall * 0.5, base_h - rim_t * 0.5), 0.009, 2)
    add_beveled_box(bm_fr, wall * 1.04, D - wall * 2.02, rim_t, (-W / 2 + wall * 0.5, 0, base_h - rim_t * 0.5), 0.009, 2)
    add_beveled_box(bm_fr, wall * 1.04, D - wall * 2.02, rim_t, (W / 2 - wall * 0.5, 0, base_h - rim_t * 0.5), 0.009, 2)
    # Bottom corner rim & 4 vertical rounded corner bumpers stopping cleanly below top rim
    add_beveled_box(bm_fr, W + 0.014, D + 0.014, rim_t * 0.75, (0, 0, rim_t * 0.38), 0.009, 2)
    post_h = base_h - rim_t * 1.85
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_beveled_box(bm_fr, 0.056, 0.056, post_h, (sx * (W / 2 - 0.022), sy * (D / 2 - 0.022), rim_t * 0.75 + post_h / 2), 0.012, 2)
    make_box_uv_mesh("BoxBodyLacquerFrame", bm_fr, mat_lacquer, scale_uv=1.0, parent=body_empty)

    # Center Vertical Silk Sash / Smooth Lacquer Front Band
    bm_sash = bmesh.new()
    sash_w = W * 0.255
    add_beveled_box(bm_sash, sash_w, 0.016, base_h - 0.02, (0, -D / 2 - 0.004, base_h / 2), 0.006, 2)
    make_box_uv_mesh("BoxCenterSash", bm_sash, mat_sash, scale_uv=1.0, parent=body_empty)

    # Optional Braided Gold Border Trim (Ngoc Bich, Hoang Kim, Tram Huong)
    if ed["has_gold_braid_frame"]:
        bm_gd = bmesh.new()
        add_beveled_box(bm_gd, W - 0.09, 0.014, 0.022, (0, -D / 2 - 0.002, base_h - 0.055), 0.004, 1)
        add_beveled_box(bm_gd, W - 0.09, 0.014, 0.022, (0, -D / 2 - 0.002, 0.055), 0.004, 1)
        add_beveled_box(bm_gd, 0.022, 0.014, base_h - 0.09, (-W / 2 + 0.055, -D / 2 - 0.002, base_h / 2), 0.004, 1)
        add_beveled_box(bm_gd, 0.022, 0.014, base_h - 0.09, (W / 2 - 0.055, -D / 2 - 0.002, base_h / 2), 0.004, 1)
        make_box_uv_mesh("BoxGoldBraidTrim", bm_gd, mat_brass, scale_uv=1.0, parent=body_empty)

    # Front Lower Brass Clasp Plate + Sculpted 5-Petal Apricot Blossom Pins (Son Son)
    bm_hw_b = bmesh.new()
    add_beveled_box(bm_hw_b, 0.19, 0.028, 0.105, (0, -D / 2 - 0.012, base_h - 0.065), 0.006, 2)
    add_beveled_box(bm_hw_b, 0.072, 0.036, 0.044, (0, -D / 2 - 0.018, base_h - 0.065), 0.005, 2)
    if ed["has_blossom_pins"]:
        for bx, bz, bsc in [(W * 0.21, base_h * 0.56, 0.056), (W * 0.36, base_h * 0.72, 0.044)]:
            for p_i in range(5):
                ang = (p_i / 5.0) * math.tau + 0.3
                px = bx + math.cos(ang) * bsc * 0.78
                pz = bz + math.sin(ang) * bsc * 0.78
                bmesh.ops.create_icosphere(
                    bm_hw_b, subdivisions=1, radius=bsc * 0.58,
                    matrix=Matrix.Translation((px, -D / 2 - 0.016, pz)) @ Matrix.Diagonal((1.0, 0.28, 1.0, 1.0))
                )
            bmesh.ops.create_icosphere(bm_hw_b, subdivisions=1, radius=bsc * 0.32, matrix=Matrix.Translation((bx, -D / 2 - 0.022, bz)) @ Matrix.Diagonal((1, 0.35, 1, 1)))
    create_smooth_obj("BoxBodyHardware", bm_hw_b, mat_brass, parent=body_empty)

    # =========================================================================
    # 2. FITTED RECESSED COMPARTMENTALIZED VELVET TRAY (InnerTray)
    # =========================================================================
    inner_w = W - wall * 2.04
    inner_d = D - wall * 2.04
    tray_floor_z = wall * 0.82
    div_h = base_h - tray_floor_z - 0.045
    div_t = 0.030

    bm_tr = bmesh.new()
    # Plush velvet tray bottom liner & inner wall liners
    add_beveled_box(bm_tr, inner_w, inner_d, 0.024, (0, 0, tray_floor_z - 0.012), 0.003, 1)
    add_beveled_box(bm_tr, inner_w, 0.022, div_h, (0, -inner_d / 2 + 0.011, tray_floor_z + div_h / 2), 0.004, 1)
    add_beveled_box(bm_tr, inner_w, 0.022, div_h, (0, inner_d / 2 - 0.011, tray_floor_z + div_h / 2), 0.004, 1)
    add_beveled_box(bm_tr, 0.022, inner_d, div_h, (-inner_w / 2 + 0.011, 0, tray_floor_z + div_h / 2), 0.004, 1)
    add_beveled_box(bm_tr, 0.022, inner_d, div_h, (inner_w / 2 - 0.011, 0, tray_floor_z + div_h / 2), 0.004, 1)

    cols, rows = ed["cols"], ed["rows"]
    usable_w = inner_w - 0.044
    usable_d = inner_d - 0.044
    cell_w = (usable_w - div_t * (cols - 1)) / cols
    cell_d = (usable_d - div_t * (rows - 1)) / rows

    # Physical interior velvet dividers separating every specialty cleanly!
    for c in range(1, cols):
        x_div = -usable_w / 2 + c * cell_w + (c - 0.5) * div_t
        add_beveled_box(bm_tr, div_t, usable_d, div_h * 0.92, (x_div, 0, tray_floor_z + div_h * 0.46), 0.005, 1)
    for r in range(1, rows):
        y_div = -usable_d / 2 + r * cell_d + (r - 0.5) * div_t
        add_beveled_box(bm_tr, usable_w, div_t, div_h * 0.92, (0, y_div, tray_floor_z + div_h * 0.46), 0.005, 1)

    make_box_uv_mesh("InnerTray", bm_tr, mat_velvet, scale_uv=1.2, parent=root)

    # =========================================================================
    # 3. ALL EDITION SPECIALTY VESSELS SEATED INSIDE COMPARTMENTS (InnerGifts)
    # =========================================================================
    gifts_empty = bpy.data.objects.new("InnerGifts", None)
    bpy.context.scene.collection.objects.link(gifts_empty)
    gifts_empty.parent = root

    specialty_manifest = []
    # Arrange top row (rear, +Y) -> front row (-Y), left (-X) -> right (+X) matching opened-box.webp!
    for idx, spec_id in enumerate(ed["specialties"]):
        r = idx // cols
        c = idx % cols
        # r=0 is rear row (+Y), r=rows-1 is front row (-Y)
        cx = -usable_w / 2 + (c + 0.5) * cell_w + c * div_t
        cy = usable_d / 2 - ((r + 0.5) * cell_d + r * div_t)
        cz = tray_floor_z + 0.002
        build_specialty_vessel(spec_id, cell_w, cell_d, div_h * 1.08, (cx, cy, cz), gifts_empty, shared_mats)
        specialty_manifest.append({
            "specialtyId": spec_id,
            "nodeName": f"Specialty__{spec_id}",
            "row": r,
            "col": c,
            "localPos": [round(cx, 4), round(cy, 4), round(cz, 4)],
        })

    # =========================================================================
    # 4. HINGED HOLLOW LID (BoxLidHinge pivoted strictly at back hinge axis Y=+D/2, Z=base_h!)
    # =========================================================================
    lid_hinge = bpy.data.objects.new("BoxLidHinge", None)
    bpy.context.scene.collection.objects.link(lid_hinge)
    lid_hinge.location = Vector((0.0, D / 2.0, base_h))
    lid_hinge.parent = root

    # Local coordinates relative to BoxLidHinge: Y goes from 0 (back hinge) to -D (front edge), Z from 0 to +lid_h!
    bm_lid = bmesh.new()
    # Hollow lid roof slab sits cleanly ON TOP of the 4 walls (zero overlapping coplanar z-fighting!)
    roof_t = wall * 0.65
    wall_h = lid_h - roof_t
    add_beveled_box(bm_lid, W + 0.016, D + 0.016, roof_t, (0, -D / 2, lid_h - roof_t * 0.5), 0.014, 2)
    add_beveled_box(bm_lid, W + 0.012, wall * 0.90, wall_h, (0, -D + wall * 0.45, wall_h / 2), 0.008, 2)
    add_beveled_box(bm_lid, W + 0.012, wall * 0.90, wall_h, (0, -wall * 0.45, wall_h / 2), 0.008, 2)
    add_beveled_box(bm_lid, wall * 0.90, D - wall * 1.82, wall_h, (-W / 2 + wall * 0.45, -D / 2, wall_h / 2), 0.008, 2)
    add_beveled_box(bm_lid, wall * 0.90, D - wall * 1.82, wall_h, (W / 2 - wall * 0.45, -D / 2, wall_h / 2), 0.008, 2)
    make_box_uv_mesh("BoxLidShell", bm_lid, mat_lacquer, scale_uv=1.0, parent=lid_hinge)

    # Champagne-Gold Brocade Silk Inner Lid Lining (visible directly facing viewer when opened!)
    bm_lin = bmesh.new()
    lw_in = W - wall * 1.92
    ld_in = D - wall * 1.92
    z_lin = lid_h - wall * 0.74
    v0 = bm_lin.verts.new((-lw_in / 2, -D + wall * 0.96, z_lin))
    v1 = bm_lin.verts.new((lw_in / 2, -D + wall * 0.96, z_lin))
    v2 = bm_lin.verts.new((lw_in / 2, -wall * 0.96, z_lin))
    v3 = bm_lin.verts.new((-lw_in / 2, -wall * 0.96, z_lin))
    # Face pointing -Z (downward when closed, directly toward front viewer when lid swings open!)
    f_lin = bm_lin.faces.new((v0, v3, v2, v1))
    uv_l = bm_lin.loops.layers.uv.verify()
    # Orient UV so top of monogram is toward front handle (-Y) which rises to the TOP when lid opens!
    for loop, uv in zip(f_lin.loops, [(0.0, 1.0), (0.0, 0.0), (1.0, 0.0), (1.0, 1.0)]):
        loop[uv_l].uv = uv
    mesh_lin = bpy.data.meshes.new("BoxLidLining")
    bm_lin.to_mesh(mesh_lin)
    bm_lin.free()
    obj_lin = bpy.data.objects.new("BoxLidLining", mesh_lin)
    bpy.context.scene.collection.objects.link(obj_lin)
    obj_lin.data.materials.append(mat_lid_lining)
    obj_lin.parent = lid_hinge

    # Curved Solid Brass Ergonomic Handle + Rear Barrel Hinges + Upper Front Brass Clasp
    bm_hdl = bmesh.new()
    # Arch handle mounted cleanly on front edge of lid (projecting outward -Y when closed, arching UP +Z when open!)
    arc_rx = W * 0.22
    arc_ry = 0.36
    tube_r = 0.036
    arc_segs, tube_segs = 28, 14
    h_rings = []
    for i in range(arc_segs + 1):
        u_a = i / arc_segs
        theta = u_a * math.pi  # 0 (+X) -> pi (-X)
        cx = math.cos(theta) * arc_rx
        cy = -D - math.sin(theta) * arc_ry
        cz = lid_h * 0.52
        # Tangent along arch in XY plane
        tx, ty = -math.sin(theta) * arc_rx, -math.cos(theta) * arc_ry
        tl = math.hypot(tx, ty) + 1e-6
        nx, ny = ty / tl, -tx / tl  # outward normal in XY
        ring = []
        # Ergonomic slightly wider top grip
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
    # Handle mounting brackets
    for sgn in (-1, 1):
        add_beveled_box(bm_hdl, 0.088, 0.062, 0.072, (sgn * arc_rx, -D - 0.015, lid_h * 0.52), 0.008, 2)
    # Upper front brass clasp housing
    add_beveled_box(bm_hdl, 0.19, 0.034, 0.095, (0, -D - 0.015, lid_h * 0.36), 0.006, 2)
    # Twin rear brass barrel hinges along exact hinge axis (Y=0, Z=0)
    for hx in (-W * 0.36, W * 0.36):
        bmesh.ops.create_cone(
            bm_hdl, cap_ends=True, cap_tris=False, segments=14, radius1=0.026, radius2=0.026, depth=0.18,
            matrix=Matrix.Translation((hx, 0.008, 0.0)) @ Euler((0, math.pi / 2, 0)).to_matrix().to_4x4()
        )
    create_smooth_obj("BrassHandleAndHardware", bm_hdl, mat_brass, parent=lid_hinge)

    # Sculpted Layered Brocade Silk Bow at Top-Left Corner of Lid
    bow_x = -W * 0.32
    bow_y = -D - 0.035
    bow_z = lid_h * 0.45
    bm_bow = bmesh.new()
    uv_b = bm_bow.loops.layers.uv.verify()
    # Left & Right sculpted pinched ribbon bow loops (curved volumetric ribbon!)
    for sgn in (-1, 1):
        n_l = 16
        l_rows = []
        for k in range(n_l + 1):
            t = k / n_l
            ang = t * math.tau
            # Teardrop/figure-8 sculpted ribbon loop profile
            lx = sgn * (0.04 + (0.5 - 0.5 * math.cos(ang)) * 0.30)
            ly = -0.02 - math.sin(ang) * 0.055 * (1.0 - 0.3 * abs(math.cos(ang)))
            lz = math.sin(ang) * 0.115
            # Ribbon width flares outward from pinched knot
            rw = 0.045 + 0.085 * math.sin(t * math.pi)
            p_top = Vector((bow_x + lx, bow_y + ly, bow_z + lz + rw * 0.55))
            p_mid = Vector((bow_x + lx, bow_y + ly - 0.018, bow_z + lz))
            p_bot = Vector((bow_x + lx, bow_y + ly, bow_z + lz - rw * 0.55))
            l_rows.append((bm_bow.verts.new(p_top), bm_bow.verts.new(p_mid), bm_bow.verts.new(p_bot), t))
        for k in range(n_l):
            t0, m0, b0, u0 = l_rows[k]
            t1, m1, b1, u1 = l_rows[k + 1]
            for quad, uvs in [
                ((t0, t1, m1, m0), [(u0, 0.0), (u1, 0.0), (u1, 0.5), (u0, 0.5)]),
                ((m0, m1, b1, b0), [(u0, 0.5), (u1, 0.5), (u1, 1.0), (u0, 1.0)]),
            ]:
                f = bm_bow.faces.new(quad)
                f.material_index = 0; f.smooth = True
                for lp, uv in zip(f.loops, uvs):
                    lp[uv_b].uv = uv
    # Two gracefully trailing brocade bow tails draping slightly down front
    for sgn, tlen in [(-1, 0.28), (1, 0.25)]:
        t_rows = []
        for k in range(8):
            tk = k / 7.0
            tx = bow_x + sgn * (0.04 + tk * 0.16)
            ty = bow_y - 0.012 - math.sin(tk * math.pi) * 0.02
            tz = bow_z - 0.04 - tk * tlen
            hw = 0.042 + tk * 0.018
            t_rows.append((bm_bow.verts.new((tx - hw, ty, tz)), bm_bow.verts.new((tx + hw, ty, tz)), tk))
        for k in range(7):
            l0, r0, v0 = t_rows[k]
            l1, r1, v1 = t_rows[k + 1]
            f = bm_bow.faces.new((l0, l1, r1, r0))
            f.material_index = 0; f.smooth = True
            for lp, uv in zip(f.loops, [(0, v0), (0, v1), (1, v1), (1, v0)]):
                lp[uv_b].uv = uv
    # Center sculpted bow knot
    ret_kn = bmesh.ops.create_icosphere(bm_bow, subdivisions=2, radius=0.068, matrix=Matrix.Translation((bow_x, bow_y - 0.032, bow_z)) @ Matrix.Diagonal((0.95, 0.72, 1.08, 1.0)))
    for v in ret_kn["verts"]:
        for f in v.link_faces:
            f.material_index = 1
    create_smooth_obj("SilkBowRibbon", bm_bow, [mat_bow, mat_knot], parent=lid_hinge)

    # =========================================================================
    # 5. PENDULUM ARTISAN CHARM MEDALLION + MULTI-STRAND SILK TASSEL (JadeConicalCharm)
    # =========================================================================
    charm_pivot = bpy.data.objects.new("JadeConicalCharm", None)
    bpy.context.scene.collection.objects.link(charm_pivot)
    charm_pivot.location = Vector((bow_x, bow_y - 0.042, bow_z - 0.06))
    charm_pivot.parent = lid_hinge

    bm_ch = bmesh.new()
    # Hanging silk cord + gold bead
    ret_c = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=10, radius1=0.010, radius2=0.010, depth=0.14, matrix=Matrix.Translation((0, 0, -0.07)))
    for v in ret_c["verts"]:
        for f in v.link_faces: f.material_index = 2
    ret_bd = bmesh.ops.create_icosphere(bm_ch, subdivisions=2, radius=0.026, matrix=Matrix.Translation((0, 0, -0.10)))
    for v in ret_bd["verts"]:
        for f in v.link_faces: f.material_index = 0

    med_r = 0.21
    med_z = -0.34
    # Sculpted circular gold bezel frame (thick beveled ring, NOT a flat disk!)
    ret_bz = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=32, radius1=med_r, radius2=med_r, depth=0.046, matrix=Matrix.Translation((0, 0, med_z)) @ Euler((math.pi / 2, 0, 0)).to_matrix().to_4x4())
    for v in ret_bz["verts"]:
        for f in v.link_faces: f.material_index = 0

    if ed["medallion_kind"] == "jade-non-la":
        # Domed translucent jade disc + raised golden Vietnamese conical-hat / mountain ridge relief!
        ret_jd = bmesh.ops.create_icosphere(bm_ch, subdivisions=3, radius=med_r * 0.89, matrix=Matrix.Translation((0, 0, med_z)) @ Matrix.Diagonal((1.0, 0.24, 1.0, 1.0)))
        for v in ret_jd["verts"]:
            for f in v.link_faces: f.material_index = 1
        # Sculpted golden conical ridge line relief across jade face
        for k in range(11):
            t = (k / 10.0) * 2 - 1
            mx = t * med_r * 0.72
            mz = med_z - 0.02 + (1.0 - abs(t)) * med_r * 0.42
            ret_m = bmesh.ops.create_icosphere(bm_ch, subdivisions=1, radius=0.013, matrix=Matrix.Translation((mx, -0.046, mz)))
            for v in ret_m["verts"]:
                for f in v.link_faces: f.material_index = 0
    else:
        # Engraved Antique Bronze Dong Son Sun-Star Medallion!
        ret_ds = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=32, radius1=med_r * 0.90, radius2=med_r * 0.90, depth=0.052, matrix=Matrix.Translation((0, 0, med_z)) @ Euler((math.pi / 2, 0, 0)).to_matrix().to_4x4())
        for v in ret_ds["verts"]:
            for f in v.link_faces: f.material_index = 0
        for r_i in range(12):
            ang = (r_i / 12.0) * math.tau
            rx = math.cos(ang) * med_r * 0.42
            rz = med_z + math.sin(ang) * med_r * 0.42
            ret_ray = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=6, radius1=0.018, radius2=0.004, depth=med_r * 0.55, matrix=Matrix.Translation((rx, -0.028, rz)) @ Euler((0, -ang + math.pi / 2, 0)).to_matrix().to_4x4())
            for v in ret_ray["verts"]:
                for f in v.link_faces: f.material_index = 0

    # Lower gold bead + wrapped silk tassel collar + 22 sculpted hanging silk tassel strands!
    ret_b2 = bmesh.ops.create_icosphere(bm_ch, subdivisions=2, radius=0.024, matrix=Matrix.Translation((0, 0, med_z - med_r - 0.022)))
    for v in ret_b2["verts"]:
        for f in v.link_faces: f.material_index = 0
    tz_top = med_z - med_r - 0.068
    ret_col = bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=16, radius1=0.046, radius2=0.038, depth=0.072, matrix=Matrix.Translation((0, 0, tz_top)))
    for v in ret_col["verts"]:
        for f in v.link_faces: f.material_index = 2
    for s_i in range(20):
        ang = (s_i / 20.0) * math.tau
        rad_r = 0.022 if s_i % 2 == 0 else 0.040
        sx, sy = math.cos(ang) * rad_r, math.sin(ang) * rad_r
        ret_st = bmesh.ops.create_cone(
            bm_ch, cap_ends=True, cap_tris=False, segments=6, radius1=0.012, radius2=0.008, depth=0.40,
            matrix=Matrix.Translation((sx * 1.35, sy * 1.35, tz_top - 0.22)) @ Euler((sy * 2.2, -sx * 2.2, 0)).to_matrix().to_4x4()
        )
        for v in ret_st["verts"]:
            for f in v.link_faces: f.material_index = 2

    create_smooth_obj("ArtisanMedallionAndTassel", bm_ch, [mat_brass, mat_jade, mat_tassel], parent=charm_pivot)

    # =========================================================================
    # 6. EXPORT CLEAN PRODUCTION GLB (Closed Rest Pose = 0 rad, scale=1!)
    # =========================================================================
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.data.objects:
        if obj.type in ("MESH", "EMPTY"):
            obj.select_set(True)

    glb_path = os.path.join(MODELS_DIR, f"gift-box-{ed_id}.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )

    # Also update canonical legacy path gift-box-son-son -> loc-xuan-gift-box.glb? No, keep separate canonical
    # edition GLBs in assetRegistry so manifest is crystal clear; also compute mesh stats!
    total_verts = sum(len(o.data.vertices) for o in bpy.data.objects if o.type == "MESH")
    total_tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == "MESH")

    # =========================================================================
    # 7. STUDIO CYCLES RENDERS (Closed 3/4 + Opened 100% 3/4 + Detail Crops!)
    # =========================================================================
    def add_light(name, loc, target, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy; ld.size = size; ld.color = color
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    # Calibrated luxury e-commerce 3-point studio lighting (even softbox illumination, ZERO harsh hotspot!)
    add_light("SoftKey", (2.6, -3.4, 3.8), (0, 0, 0.45), 320, 3.0, (1.0, 0.95, 0.86))
    add_light("WarmFill", (-3.2, -2.6, 2.4), (0, 0, 0.40), 185, 3.4, (1.0, 0.90, 0.78))
    add_light("GoldRim", (0.4, 3.6, 3.2), (0, 0, 0.55), 210, 2.6, (1.0, 0.88, 0.62))

    cam_d = bpy.data.cameras.new("ProdCam")
    cam_d.lens = 58
    cam_o = bpy.data.objects.new("ProdCam", cam_d)
    scene.collection.objects.link(cam_o)
    scene.camera = cam_o

    def render_view(fname, loc, target, rx, ry, samples=32):
        bpy.context.view_layer.update()
        cam_o.location = Vector(loc)
        cam_o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.render.resolution_x = rx; scene.render.resolution_y = ry
        scene.cycles.samples = samples
        p = os.path.join(STAGING, fname)
        scene.render.filepath = p
        bpy.ops.render.render(write_still=True)
        return p

    # Pose 1: Open 100% — pull camera slightly back & aim at 0.96 so full brass handle arch + lid + tray fit 100%!
    lid_hinge.rotation_euler = Euler((math.radians(-98.0), 0.0, 0.0), "XYZ")
    charm_pivot.rotation_euler = Euler((math.radians(98.0), 0.0, 0.0), "XYZ")
    dist_scale = W / 2.25
    render_view(f"{ed_id}_opened.png", (1.85 * dist_scale, -5.25 * dist_scale, 3.45 * dist_scale), (0.0, 0.08, 0.98), 840, 840, samples=22)

    # Pose 2: Closed 3/4 view (for contact sheet verification)
    lid_hinge.rotation_euler = Euler((0.0, 0.0, 0.0), "XYZ")
    charm_pivot.rotation_euler = Euler((0.0, 0.0, 0.0), "XYZ")
    render_view(f"{ed_id}_closed_3q.png", (1.60 * dist_scale, -4.45 * dist_scale, 2.25 * dist_scale), (0.0, -0.1, 0.36), 600, 520, samples=18)

    if render_detail_shots:
        lid_hinge.rotation_euler = Euler((math.radians(-98.0), 0.0, 0.0), "XYZ")
        charm_pivot.rotation_euler = Euler((math.radians(98.0), 0.0, 0.0), "XYZ")
        render_view(f"{ed_id}_open_top.png", (0.0, -1.35 * dist_scale, 5.1 * dist_scale), (0.0, 0.0, 0.35), 600, 520, samples=18)
        render_view(f"{ed_id}_detail_vessels.png", (0.95 * dist_scale, -2.35 * dist_scale, 1.95 * dist_scale), (0.0, -0.12, 0.38), 600, 460, samples=20)

    print(f"[LX-V2-06A] Edition '{ed_id}' DONE in {time.perf_counter()-t_ed_start:.1f}s | verts={total_verts} tris={total_tris} glb={os.path.getsize(glb_path)} bytes")
    return {
        "id": ed_id,
        "name": ed["name"],
        "file": f"asset/models/gift-box-{ed_id}.glb",
        "bytes": os.path.getsize(glb_path),
        "vertices": total_verts,
        "triangles": total_tris,
        "itemCount": len(ed["specialties"]),
        "dimensionsCm": f"{int(ed['dims_cm'][0])} × {int(ed['dims_cm'][1])} × {int(ed['dims_cm'][2])} cm",
        "lidHingeAxis": "x",
        "closedRad": 0.0,
        "openRad": -1.78,  # Note: glTF Y-up conversion maps Blender +X hinge lift to glTF -X open rotation!
        "specialties": specialty_manifest,
    }


if __name__ == "__main__":
    t_all = time.perf_counter()
    results = []
    for i, ed in enumerate(EDITIONS):
        res = build_edition(ed, render_detail_shots=(i == 0))
        results.append(res)
    manifest_out = os.path.join(STAGING, "manifest_06a.json")
    with open(manifest_out, "w", encoding="utf-8") as f:
        json.dump({"version": "2.3.0", "generator": "scripts/blender/build_gift_boxes.py", "editions": results}, f, indent=2, ensure_ascii=False)
    print(f"[LX-V2-06A] ALL 4 EDITIONS COMPLETE in {time.perf_counter()-t_all:.1f}s")
