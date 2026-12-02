"""
LX-V2-HERO-VISUAL-RECOVERY-01 Stage B — Low Wide Antique Dong Son Bronze Drum Plinth
(Derived directly from supplied production sources `02-drum-face-crop.png` & `04-drum-relief-crop.png`).

Cleanly strips white source margins, centers the exact bronze face disc, creates a seamless 360-deg
Dong Son boat & Lac bird sidewall wrap (ZERO white seam!), and adds hammered antique cast-bronze
micro-roughness so the pedestal matches Concept 16's low monumental golden-bronze silhouette.
"""

import json
import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC_DIR = os.path.join(ROOT, "docs", "art-references", "loc-xuan-v2", "production-sources", "bronze-drum")
FACE_SRC = os.path.join(SRC_DIR, "02-drum-face-crop.png")
RELIEF_SRC = os.path.join(SRC_DIR, "04-drum-relief-crop.png")
STAGING = os.path.join(ROOT, ".staging", "lx-v2", "recovery-263")
MODELS_DIR = os.path.join(ROOT, "asset", "models")
os.makedirs(STAGING, exist_ok=True)
os.makedirs(MODELS_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    scene.cycles.samples = 36
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = -0.08

    world = bpy.data.worlds.new("BronzePlinthWorld")
    scene.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.12, 0.045, 0.016, 1.0)
    bg.inputs["Strength"].default_value = 0.24
    return scene


def prepare_clean_bronze_textures():
    """
    Loads `02-drum-face-crop.png` & `04-drum-relief-crop.png` into numpy via Blender image API,
    trims white border pixels cleanly (zero white edge or seam!), centers the circular face disc,
    and blends a 36px horizontal seamless overlap on the sidewall relief strip.
    """
    def load_rgba(path):
        im = bpy.data.images.load(path)
        w, h = im.size
        arr = np.array(im.pixels[:], dtype=np.float32).reshape((h, w, 4))
        bpy.data.images.remove(im)
        return arr

    def save_rgba_img(name, arr, out_path):
        h, w, _ = arr.shape
        im = bpy.data.images.new(name, width=w, height=h, alpha=False)
        im.colorspace_settings.name = "sRGB"
        im.pixels.foreach_set(np.clip(arr, 0.0, 1.0).ravel())
        im.filepath_raw = out_path
        im.file_format = "PNG"
        im.save()
        im.pack()
        return im

    # 1. Clean circular Dong Son face (detect exact non-white bronze disc bbox & crop tightly inside!)
    face = load_rgba(FACE_SRC)
    lum_f = face[..., 0] * 0.299 + face[..., 1] * 0.587 + face[..., 2] * 0.114
    mask_f = lum_f < 0.90
    ys, xs = np.where(mask_f)
    y0, y1 = int(ys.min()), int(ys.max())
    x0, x1 = int(xs.min()), int(xs.max())
    # Inset by 10px so 100% of perimeter is solid bronze, ZERO white halo!
    inset = 10
    cy = (y0 + y1) * 0.5
    cx = (x0 + x1) * 0.5
    rad = int(min(x1 - x0, y1 - y0) * 0.5) - inset
    face_sq = face[int(cy - rad):int(cy + rad), int(cx - rad):int(cx + rad)].copy()
    # Replace any lingering bright corner pixels outside inscribed circle with warm dark bronze
    fh, fw, _ = face_sq.shape
    yy, xx = np.mgrid[0:fh, 0:fw].astype(np.float32)
    rr = np.sqrt(((xx - fw * 0.5) / (fw * 0.49)) ** 2 + ((yy - fh * 0.5) / (fh * 0.49)) ** 2)
    outside = (rr > 0.96) & ((face_sq[..., 0] > 0.80) & (face_sq[..., 1] > 0.80))
    face_sq[outside, 0] = 0.48
    face_sq[outside, 1] = 0.28
    face_sq[outside, 2] = 0.08
    img_face = save_rgba_img("T_DongSonFaceClean", face_sq, os.path.join(STAGING, "dong_son_face_clean.png"))

    # 2. Clean seamless Dong Son sidewall relief (trim white crop margins + 36px cosine cross-fade wrap!)
    rel = load_rgba(RELIEF_SRC)
    lum_r = rel[..., 0] * 0.299 + rel[..., 1] * 0.587 + rel[..., 2] * 0.114
    # Find rows and cols that are predominantly bronze (not white border)
    row_ok = np.where(np.mean(lum_r < 0.92, axis=1) > 0.85)[0]
    col_ok = np.where(np.mean(lum_r < 0.92, axis=0) > 0.85)[0]
    ry0, ry1 = int(row_ok.min()) + 6, int(row_ok.max()) - 6
    rx0, rx1 = int(col_ok.min()) + 10, int(col_ok.max()) - 10
    rel_c = rel[ry0:ry1, rx0:rx1].copy()
    # Make horizontally seamless via 40px cosine cross-fade
    ov = 40
    rh, rw, _ = rel_c.shape
    seamless = np.zeros((rh, rw - ov, 4), dtype=np.float32)
    seamless[:, :, :] = rel_c[:, :rw - ov, :]
    t = (0.5 - 0.5 * np.cos(np.linspace(0.0, math.pi, ov, dtype=np.float32)))[None, :, None]
    seamless[:, :ov, :] = rel_c[:, rw - ov:, :] * (1.0 - t) + rel_c[:, :ov, :] * t
    seamless[..., 3] = 1.0
    img_relief = save_rgba_img("T_DongSonReliefClean", seamless, os.path.join(STAGING, "dong_son_relief_clean.png"))
    return img_face, img_relief


def make_bronze_textured_material(name, img, metallic=0.84, base_rough=0.38, bump_strength=0.16):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.extension = "REPEAT"

    # Rich antique golden-amber bronze grade matching Concept 16 (zero pale/washed highlight!)
    hsv = nt.nodes.new("ShaderNodeHueSaturation")
    hsv.inputs["Hue"].default_value = 0.502
    hsv.inputs["Saturation"].default_value = 1.24
    hsv.inputs["Value"].default_value = 0.78

    mult = nt.nodes.new("ShaderNodeMix")
    mult.data_type = "RGBA"
    mult.blend_type = "MULTIPLY"
    mult.inputs["Factor"].default_value = 1.0
    mult.inputs["B"].default_value = (1.10, 0.84, 0.44, 1.0)

    rgb2bw = nt.nodes.new("ShaderNodeRGBToBW")
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.008

    map_r = nt.nodes.new("ShaderNodeMapRange")
    map_r.inputs["From Min"].default_value = 0.15
    map_r.inputs["From Max"].default_value = 0.85
    map_r.inputs["To Min"].default_value = min(0.68, base_rough + 0.18)
    map_r.inputs["To Max"].default_value = max(0.32, base_rough - 0.08)

    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Coat Weight"].default_value = 0.0
    bsdf.inputs["Coat Roughness"].default_value = 0.40

    nt.links.new(tex.outputs["Color"], hsv.inputs["Color"])
    nt.links.new(hsv.outputs["Color"], mult.inputs["A"])
    nt.links.new(mult.outputs["Result"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], rgb2bw.inputs["Color"])
    nt.links.new(rgb2bw.outputs["Val"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(rgb2bw.outputs["Val"], map_r.inputs["Value"])
    nt.links.new(map_r.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m


def make_cast_bronze_rim_mat(name):
    """Hammered antique cast-bronze rim material with fine procedural patina & noise breakup."""
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 28.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.65

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.34, 0.20, 0.055, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.76, 0.49, 0.14, 1.0)

    map_r = nt.nodes.new("ShaderNodeMapRange")
    map_r.inputs["From Min"].default_value = 0.2
    map_r.inputs["From Max"].default_value = 0.8
    map_r.inputs["To Min"].default_value = 0.28
    map_r.inputs["To Max"].default_value = 0.48

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.10
    bump.inputs["Distance"].default_value = 0.005

    bsdf.inputs["Metallic"].default_value = 0.88
    bsdf.inputs["Coat Weight"].default_value = 0.08
    bsdf.inputs["Coat Roughness"].default_value = 0.32

    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(noise.outputs["Fac"], map_r.inputs["Value"])
    nt.links.new(map_r.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m


def build_low_wide_plinth():
    img_face, img_relief = prepare_clean_bronze_textures()

    mat_face = make_bronze_textured_material("M_DongSonFace", img_face, metallic=0.72, base_rough=0.48, bump_strength=0.22)
    mat_side = make_bronze_textured_material("M_DongSonRelief", img_relief, metallic=0.82, base_rough=0.36, bump_strength=0.20)
    mat_rim = make_cast_bronze_rim_mat("M_DongSonGoldRim")

    # Concept 16 monumental low wide circular bronze drum pedestal: R = 1.12m, H = 0.44m
    R = 1.12
    H = 0.44
    segs = 96

    profile = [
        (0.000, 0.000, 2, 0.0),
        (1.135, 0.000, 2, 0.0),
        (1.148, 0.025, 2, 0.0),
        (1.122, 0.050, 2, 0.0),
        (1.095, 0.064, 1, 0.02),
        (1.076, 0.145, 1, 0.28),
        (1.078, 0.230, 1, 0.54),
        (1.098, 0.310, 1, 0.78),
        (1.120, 0.376, 1, 0.98),
        (1.144, 0.398, 2, 0.0),
        (1.138, 0.430, 2, 0.0),
        (1.098, 0.440, 2, 0.0),
        (1.080, 0.436, 0, 0.0),
        (0.000, 0.438, 0, 0.0),
    ]

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    rings = []
    for r, z, mat_idx, v_side in profile:
        if r < 1e-4:
            rings.append([bm.verts.new((0.0, 0.0, z))])
        else:
            ring = []
            for s in range(segs):
                ang = (s / segs) * math.tau
                ring.append(bm.verts.new((math.cos(ang) * r, math.sin(ang) * r, z)))
            rings.append(ring)

    relief_repeats = 3.0

    for i in range(len(profile) - 1):
        r0, z0, m0, v0 = profile[i]
        r1, z1, m1, v1 = profile[i + 1]
        ring0 = rings[i]
        ring1 = rings[i + 1]
        mat_i = 1 if (m0 == 1 and m1 == 1) else (0 if (m0 == 0 and m1 == 0) else 2)

        if len(ring0) == 1:
            c_v = ring0[0]
            for s in range(segs):
                s1 = (s + 1) % segs
                f = bm.faces.new((c_v, ring1[s1], ring1[s]))
                f.material_index = mat_i
                for loop in f.loops:
                    loop[uv_layer].uv = (0.5, 0.5)
        elif len(ring1) == 1:
            c_v = ring1[0]
            for s in range(segs):
                s1 = (s + 1) % segs
                f = bm.faces.new((ring0[s], ring0[s1], c_v))
                f.material_index = 0
                for loop in f.loops:
                    co = loop.vert.co
                    # Map cleanly inside inscribed circle (radius 0.475 UV) -> ZERO edge white!
                    u_f = 0.5 + (co.x / 1.080) * 0.475
                    v_f = 0.5 + (co.y / 1.080) * 0.475
                    loop[uv_layer].uv = (u_f, v_f)
        else:
            for s in range(segs):
                s1 = (s + 1) % segs
                f = bm.faces.new((ring0[s], ring0[s1], ring1[s1], ring1[s]))
                f.material_index = mat_i
                u0 = (s / segs) * relief_repeats
                u1 = ((s + 1) / segs) * relief_repeats
                if mat_i == 1:
                    for loop, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                        loop[uv_layer].uv = uv
                elif mat_i == 0:
                    for loop in f.loops:
                        co = loop.vert.co
                        loop[uv_layer].uv = (0.5 + (co.x / 1.080) * 0.475, 0.5 + (co.y / 1.080) * 0.475)
                else:
                    for loop in f.loops:
                        loop[uv_layer].uv = (u0, 0.5)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()

    mesh = bpy.data.meshes.new("DongSonBronzePlinthLow")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("DongSonBronzePlinthLow", mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat_face)
    obj.data.materials.append(mat_side)
    obj.data.materials.append(mat_rim)
    for p in mesh.polygons:
        p.use_smooth = True

    obj.rotation_euler = Euler((0.0, 0.0, math.radians(-22.0)), "XYZ")
    bpy.context.view_layer.update()
    return obj, R, H


def project_point_blender(cam_loc, cam_tgt, lens_mm, res_x, res_y, pt):
    forward = (Vector(cam_tgt) - Vector(cam_loc)).normalized()
    up_ref = Vector((0.0, 0.0, 1.0))
    right = forward.cross(up_ref).normalized()
    up = right.cross(forward).normalized()
    rel = Vector(pt) - Vector(cam_loc)
    vx, vy, vz = rel.dot(right), rel.dot(up), rel.dot(forward)
    sensor_w = 36.0
    sensor_h = sensor_w * (res_y / res_x)
    tan_x = (sensor_w * 0.5) / lens_mm
    tan_y = (sensor_h * 0.5) / lens_mm
    return ((vx / (vz * tan_x) + 1.0) * 0.5, (1.0 - vy / (vz * tan_y)) * 0.5)


def main():
    scene = reset_scene()
    obj, R, H = build_low_wide_plinth()

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    glb_path = os.path.join(MODELS_DIR, "dong-son-bronze-plinth.glb")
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

    def add_area(name, loc, tgt, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    # Angled side-back golden dawn lighting so top face shows rich bronze engraving (ZERO white specular glare!)
    add_area("DawnKeySide", (3.8, -1.6, 2.5), (0.0, 0.0, 0.25), 340, 2.0, (1.0, 0.86, 0.52))
    add_area("WarmFrontFill", (-3.2, -3.4, 1.3), (0.0, 0.0, 0.20), 210, 2.6, (1.0, 0.80, 0.48))
    add_area("BackDawnRim", (0.4, 3.8, 1.9), (0.0, 0.0, 0.40), 380, 2.4, (1.0, 0.82, 0.40))
    add_area("SideGlowLow", (0.0, -3.6, 0.35), (0.0, 0.0, 0.22), 140, 2.2, (1.0, 0.78, 0.42))

    res_x, res_y = 960, 440
    lens_mm = 56.0
    cam_loc = (0.0, -4.68, 1.56)
    cam_tgt = (0.0, 0.0, 0.23)

    cam_d = bpy.data.cameras.new("PlinthCam")
    cam_d.lens = lens_mm
    cam_d.sensor_width = 36.0
    cam_o = bpy.data.objects.new("PlinthCam", cam_d)
    scene.collection.objects.link(cam_o)
    cam_o.location = Vector(cam_loc)
    cam_o.rotation_euler = (Vector(cam_tgt) - Vector(cam_loc)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_o

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    out_png = os.path.join(STAGING, "bronze-plinth-low.png")
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)

    top_back = project_point_blender(cam_loc, cam_tgt, lens_mm, res_x, res_y, (0.0, 1.14, 0.44))
    top_center = project_point_blender(cam_loc, cam_tgt, lens_mm, res_x, res_y, (0.0, 0.0, 0.438))
    top_front = project_point_blender(cam_loc, cam_tgt, lens_mm, res_x, res_y, (0.0, -1.14, 0.43))
    bot_front = project_point_blender(cam_loc, cam_tgt, lens_mm, res_x, res_y, (0.0, -1.14, 0.0))

    metrics = {
        "imageSize": [res_x, res_y],
        "aspectRatio": round(res_x / res_y, 4),
        "glbBytes": os.path.getsize(glb_path),
        "tympanumBackNormY": round(top_back[1], 4),
        "tympanumCenterNormY": round(top_center[1], 4),
        "tympanumFrontLipNormY": round(top_front[1], 4),
        "baseFrontNormY": round(bot_front[1], 4),
    }
    with open(os.path.join(STAGING, "bronze-plinth-metrics.json"), "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
    print("[BRONZE-LOW] DONE:", json.dumps(metrics))


if __name__ == "__main__":
    main()
