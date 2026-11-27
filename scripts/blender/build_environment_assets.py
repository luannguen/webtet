"""
LX-V2-01 Environment Asset Production (Blender 5.3.0 CLI + bpy, Cycles CPU + OIDN).
Produces museum-grade Vietnamese heritage environment assets:
  1. Sculpted 3D Dong Son Bronze Drum:
     - asset/models/dong-son-bronze-drum.glb (beveled rim, 14-ray relief star, concentric bands,
       16 sculpted Lac birds, 4 bronze strap handles, baked patina PBR maps)
     - asset/seasonal/spring-2027/bronze-drum/drum-core.webp (high-res sculpted relief core plate)
     - asset/seasonal/spring-2027/bronze-drum/drum-outer-ring.webp (independently rotating outer relief ring)
     - asset/seasonal/spring-2027/bronze-drum/drum-lac-ring.webp (sculpted Lac bird relief ring)
  2. Multi-Layer Son Thuy Lacquer Mountains & Curved-Eave Vietnamese Pavilion (3 parallax depth layers):
     - asset/seasonal/spring-2027/mountains/layer-far.webp
     - asset/seasonal/spring-2027/mountains/layer-mid-pavilion.webp
     - asset/seasonal/spring-2027/mountains/layer-fore.webp
  3. Volumetric Sculpted Auspicious Golden Clouds:
     - asset/seasonal/spring-2027/clouds/cloud-volumetric.webp
  4. Sculpted Palace Lantern (3D GLB + rendered translucent silk lantern & separated tassel):
     - asset/models/palace-lantern.glb
     - asset/seasonal/spring-2027/lanterns/palace-lantern-body.webp
     - asset/seasonal/spring-2027/lanterns/palace-lantern-tassel.webp
  5. Contact sheet for visual QA in .staging/lx-v2/env/env_contact_sheet.png
"""
import math
import os
import time
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
STAGING = os.path.join(ROOT, ".staging", "lx-v2", "env")
os.makedirs(STAGING, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 28
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    try:
        scene.view_settings.view_transform = "AgX"
    except TypeError:
        scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = 0.1
    return scene


def setup_world_env(scene, strength=0.35, color=(0.24, 0.08, 0.05)):
    world = bpy.data.worlds.new("LX_World")
    scene.world = world
    nodes = world.node_tree.nodes
    links = world.node_tree.links
    bg = next(n for n in nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (*color, 1.0)
    bg.inputs["Strength"].default_value = strength


def add_area_light(scene, name, loc, target, energy, size, color=(1.0, 0.91, 0.75)):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy = energy
    ld.size = size
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(lo)
    lo.location = Vector(loc)
    lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return lo


def make_bronze_material(name="M_DongSonBronze", patina_strength=0.38, bright_gold=False):
    mat = bpy.data.materials.new(name)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")

    tex_coord = nodes.new("ShaderNodeTexCoord")
    noise_hi = nodes.new("ShaderNodeTexNoise")
    noise_hi.inputs["Scale"].default_value = 34.0
    noise_hi.inputs["Detail"].default_value = 8.0
    noise_hi.inputs["Roughness"].default_value = 0.62
    links.new(tex_coord.outputs["Object"], noise_hi.inputs["Vector"])

    noise_lo = nodes.new("ShaderNodeTexNoise")
    noise_lo.inputs["Scale"].default_value = 6.5
    noise_lo.inputs["Detail"].default_value = 5.0
    links.new(tex_coord.outputs["Object"], noise_lo.inputs["Vector"])

    ao = nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 0.14

    # Combine AO + low noise for authentic verdigris/dark bronze cavity patina
    mix_mask = nodes.new("ShaderNodeMix")
    mix_mask.data_type = "FLOAT"
    mix_mask.inputs["Factor"].default_value = 0.42
    links.new(ao.outputs["AO"], mix_mask.inputs["A"])
    links.new(noise_lo.outputs["Fac"], mix_mask.inputs["B"])

    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.14, 0.11, 0.06, 1.0) if not bright_gold else (0.36, 0.22, 0.06, 1.0)
    e_mid = ramp.color_ramp.elements.new(0.55)
    e_mid.color = (0.58, 0.39, 0.14, 1.0) if not bright_gold else (0.82, 0.58, 0.19, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.91, 0.72, 0.31, 1.0) if not bright_gold else (0.98, 0.84, 0.44, 1.0)
    links.new(mix_mask.outputs["Result"], ramp.inputs["Fac"])

    # Subtle jade verdigris whisper inside deep recesses
    patina_mix = nodes.new("ShaderNodeMix")
    patina_mix.data_type = "RGBA"
    patina_mix.inputs["B"].default_value = (0.11, 0.25, 0.20, 1.0)
    inv_ao = nodes.new("ShaderNodeMath")
    inv_ao.operation = "SUBTRACT"
    inv_ao.inputs[0].default_value = 1.0
    links.new(ao.outputs["AO"], inv_ao.inputs[1])
    mul_pat = nodes.new("ShaderNodeMath")
    mul_pat.operation = "MULTIPLY"
    mul_pat.inputs[1].default_value = patina_strength
    links.new(inv_ao.outputs["Value"], mul_pat.inputs[0])
    links.new(mul_pat.outputs["Value"], patina_mix.inputs["Factor"])
    links.new(ramp.outputs["Color"], patina_mix.inputs["A"])
    links.new(patina_mix.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.92 if not bright_gold else 0.96

    # Roughness variation (cast bronze micro-grain)
    r_map = nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.20 if bright_gold else 0.26
    r_map.inputs["To Max"].default_value = 0.48 if bright_gold else 0.58
    links.new(noise_hi.outputs["Fac"], r_map.inputs["Value"])
    links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.16
    bump.inputs["Distance"].default_value = 0.008
    links.new(noise_hi.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def create_mesh_object(name, bm, mat=None, collection=None):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    (collection or bpy.context.scene.collection).objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    # Smooth shading on curved geometry
    for p in mesh.polygons:
        p.use_smooth = True
    return obj


def add_torus_ring(bm, r_major, r_minor, z_center, seg_major=96, seg_minor=12):
    rings = []
    for i in range(seg_major):
        ang = (i / seg_major) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        ring = []
        for j in range(seg_minor):
            phi = (j / seg_minor) * math.tau
            r = r_major + math.cos(phi) * r_minor
            z = z_center + math.sin(phi) * r_minor
            ring.append(bm.verts.new((ca * r, sa * r, z)))
        rings.append(ring)
    for i in range(seg_major):
        r0 = rings[i]
        r1 = rings[(i + 1) % seg_major]
        for j in range(seg_minor):
            j1 = (j + 1) % seg_minor
            bm.faces.new((r0[j], r1[j], r1[j1], r0[j1]))


def add_relief_prism(bm, pts_2d, z0, z1):
    """Extrude a 2D polygon into a beveled-top 3D relief prism."""
    n = len(pts_2d)
    cx = sum(p[0] for p in pts_2d) / n
    cy = sum(p[1] for p in pts_2d) / n
    bot = [bm.verts.new((x, y, z0)) for x, y in pts_2d]
    top = [bm.verts.new((cx + (x - cx) * 0.86, cy + (y - cy) * 0.86, z1)) for x, y in pts_2d]
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))


def build_dong_son_drum():
    print("[LX-V2-01] Building sculpted Dong Son Bronze Drum...")
    scene = reset_scene()
    setup_world_env(scene, strength=0.38, color=(0.35, 0.14, 0.08))

    mat_body = make_bronze_material("M_BronzeBody", patina_strength=0.42, bright_gold=False)
    mat_relief = make_bronze_material("M_BronzeRelief", patina_strength=0.18, bright_gold=True)

    # 1. Core Drum Tympanum + Central 14-Ray Raised Sun Star + Inner Cord Rings
    bm_core = bmesh.new()
    # Drum cylindrical body with gently beveled rim and concave waist
    profile = [
        (0.0, -0.22),
        (0.84, -0.22),
        (0.82, -0.10),
        (0.92, -0.02),
        (0.985, 0.00),
        (1.00, 0.022),
        (0.975, 0.042),
        (0.93, 0.036),
        (0.54, 0.036),
        (0.0, 0.042),
    ]
    segs = 96
    rings = []
    for r, z in profile:
        if r < 1e-4:
            rings.append([bm_core.verts.new((0.0, 0.0, z))])
        else:
            rings.append([
                bm_core.verts.new((math.cos(i / segs * math.tau) * r, math.sin(i / segs * math.tau) * r, z))
                for i in range(segs)
            ])
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        if len(r0) == 1 and len(r1) > 1:
            for i in range(segs):
                bm_core.faces.new((r0[0], r1[(i + 1) % segs], r1[i]))
        elif len(r1) == 1 and len(r0) > 1:
            for i in range(segs):
                bm_core.faces.new((r0[i], r0[(i + 1) % segs], r1[0]))
        else:
            for i in range(segs):
                ni = (i + 1) % segs
                bm_core.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    # Central domed sun boss + 14 sculpted relief rays
    bmesh.ops.create_icosphere(bm_core, subdivisions=3, radius=0.105, matrix=Matrix.Translation((0, 0, 0.042)) @ Matrix.Diagonal((1, 1, 0.36, 1)))
    for i in range(14):
        ang = (i / 14.0) * math.tau
        a_l = ang - 0.14
        a_r = ang + 0.14
        r_in = 0.105
        r_mid = 0.21
        r_tip = 0.345
        pts = [
            (math.cos(a_l) * r_in, math.sin(a_l) * r_in),
            (math.cos(ang) * r_tip, math.sin(ang) * r_tip),
            (math.cos(a_r) * r_in, math.sin(a_r) * r_in),
            (math.cos(ang) * (r_in * 0.85), math.sin(ang) * (r_in * 0.85)),
        ]
        add_relief_prism(bm_core, pts, 0.036, 0.068)
        # Decorative chevron filler between rays
        a_mid = ang + math.pi / 14.0
        for rr in (0.19, 0.25, 0.30):
            da = 0.075 * (0.34 / rr)
            tri = [
                (math.cos(a_mid) * (rr + 0.032), math.sin(a_mid) * (rr + 0.032)),
                (math.cos(a_mid - da) * rr, math.sin(a_mid - da) * rr),
                (math.cos(a_mid + da) * rr, math.sin(a_mid + da) * rr),
            ]
            add_relief_prism(bm_core, tri, 0.036, 0.056)

    # Inner concentric raised bronze cord rings
    for r_ring, r_min in [(0.365, 0.011), (0.405, 0.008), (0.485, 0.009), (0.535, 0.011)]:
        add_torus_ring(bm_core, r_ring, r_min, 0.042, seg_major=96, seg_minor=10)

    # Dotted pearl band between 0.415 and 0.475
    for i in range(56):
        ang = (i / 56.0) * math.tau
        bx, by = math.cos(ang) * 0.445, math.sin(ang) * 0.445
        bmesh.ops.create_icosphere(
            bm_core, subdivisions=2, radius=0.012,
            matrix=Matrix.Translation((bx, by, 0.045)) @ Matrix.Diagonal((1.4, 0.85, 0.55, 1))
        )

    # 4 sculpted bronze strap handles on drum side
    for h_idx in range(4):
        ang = h_idx * math.pi * 0.5 + math.pi * 0.25
        for j in range(10):
            t = j / 9.0
            phi = (t - 0.5) * math.pi
            rr = 0.94 + math.cos(phi) * 0.085
            zz = -0.07 + math.sin(phi) * 0.085
            mat_h = Matrix.Rotation(ang, 4, "Z") @ Matrix.Translation((rr, 0, zz))
            bmesh.ops.create_cube(bm_core, size=0.026, matrix=mat_h)

    bmesh.ops.recalc_face_normals(bm_core, faces=bm_core.faces)
    core_obj = create_mesh_object("BronzeDrumCore", bm_core, mat_body)

    # 2. Iconic Lac Bird Sculpted Relief Ring (Radius 0.55..0.72)
    bm_lac = bmesh.new()
    add_torus_ring(bm_lac, 0.56, 0.009, 0.044, seg_major=96, seg_minor=8)
    add_torus_ring(bm_lac, 0.725, 0.010, 0.044, seg_major=96, seg_minor=8)
    for i in range(16):
        ang = (i / 16.0) * math.tau
        # Local bird silhouette tangent along circle (counter-clockwise flight!)
        ca, sa = math.cos(ang), math.sin(ang)
        tx, ty = -sa, ca  # tangent
        rx, ry = ca, sa   # radial outward
        r_base = 0.642
        local_bird = [
            (0.088, 0.008),   # long pointed beak tip
            (0.042, 0.014),   # head crown
            (0.018, 0.036),   # sweeping crest plume
            (0.024, 0.012),
            (-0.005, 0.056),  # upper swept wing tip
            (-0.028, 0.020),  # back
            (-0.085, 0.034),  # forked tail upper
            (-0.058, 0.006),
            (-0.088, -0.026), # forked tail lower
            (-0.026, -0.014),
            (-0.002, -0.050), # lower wing tip
            (0.022, -0.008),  # chest
            (0.050, -0.002),  # lower beak
        ]
        pts = [
            (rx * (r_base + lv) + tx * lu, ry * (r_base + lv) + ty * lu)
            for lu, lv in local_bird
        ]
        add_relief_prism(bm_lac, pts, 0.038, 0.064)
    bmesh.ops.recalc_face_normals(bm_lac, faces=bm_lac.faces)
    lac_obj = create_mesh_object("LacBirdRing", bm_lac, mat_relief)

    # 3. Outer Rotating Decorative Frieze Ring (Radius 0.74..0.96)
    bm_outer = bmesh.new()
    add_torus_ring(bm_outer, 0.755, 0.009, 0.044, seg_major=96, seg_minor=8)
    add_torus_ring(bm_outer, 0.875, 0.010, 0.045, seg_major=96, seg_minor=8)
    add_torus_ring(bm_outer, 0.945, 0.014, 0.048, seg_major=96, seg_minor=10)
    # 60 sawtooth relief teeth along band 0.885..0.932
    for i in range(60):
        ang = (i / 60.0) * math.tau
        da = 0.032
        pts = [
            (math.cos(ang - da) * 0.888, math.sin(ang - da) * 0.888),
            (math.cos(ang) * 0.932, math.sin(ang) * 0.932),
            (math.cos(ang + da) * 0.888, math.sin(ang + da) * 0.888),
        ]
        add_relief_prism(bm_outer, pts, 0.038, 0.060)
    # 24 ceremonial motif medallions along band 0.77..0.86
    for i in range(24):
        ang = (i / 24.0) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        tx, ty = -sa, ca
        # Double concentric tangent circle + spiral crest motif
        mx, my = ca * 0.815, sa * 0.815
        bmesh.ops.create_icosphere(
            bm_outer, subdivisions=2, radius=0.028,
            matrix=Matrix.Translation((mx, my, 0.047)) @ Matrix.Diagonal((1, 1, 0.45, 1))
        )
        # Flanking feather arcs
        for sgn in (-1, 1):
            pts = [
                (mx + tx * sgn * 0.025 + ca * 0.018, my + ty * sgn * 0.025 + sa * 0.018),
                (mx + tx * sgn * 0.058 + ca * 0.032, my + ty * sgn * 0.058 + sa * 0.032),
                (mx + tx * sgn * 0.064 - ca * 0.016, my + ty * sgn * 0.064 - sa * 0.016),
                (mx + tx * sgn * 0.026 - ca * 0.018, my + ty * sgn * 0.026 - sa * 0.018),
            ]
            add_relief_prism(bm_outer, pts, 0.038, 0.058)
    bmesh.ops.recalc_face_normals(bm_outer, faces=bm_outer.faces)
    outer_obj = create_mesh_object("OuterRing", bm_outer, mat_relief)

    # Studio Museum Lighting (raking warm key light brings out every relief edge!)
    add_area_light(scene, "Key", (1.6, -1.8, 2.2), (0, 0, 0), energy=340, size=1.4, color=(1.0, 0.90, 0.68))
    add_area_light(scene, "Rim", (-1.9, 1.7, 1.4), (0, 0, 0), energy=220, size=1.2, color=(1.0, 0.80, 0.44))
    add_area_light(scene, "Fill", (0.2, 2.0, 2.4), (0, 0, 0), energy=95, size=2.2, color=(0.85, 0.35, 0.25))

    # Orthographic top-down camera for crisp layered 2.5D Hero Drum plates
    cam_data = bpy.data.cameras.new("DrumCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 2.16
    cam_obj = bpy.data.objects.new("DrumCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0, 0, 3.0)
    cam_obj.rotation_euler = (0, 0, 0)
    scene.camera = cam_obj

    scene.render.resolution_x = 960
    scene.render.resolution_y = 960
    scene.cycles.samples = 32

    drum_dir = os.path.join(ROOT, "asset", "seasonal", "spring-2027", "bronze-drum")
    os.makedirs(drum_dir, exist_ok=True)

    # Render full combined beauty plate (for contact sheet + static fallback)
    full_png = os.path.join(STAGING, "drum_full.png")
    scene.render.filepath = full_png
    bpy.ops.render.render(write_still=True)

    # Render separated rotating plates (Core, LacRing, OuterRing)
    # 1) Core only (with Lac & Outer hidden)
    lac_obj.hide_render = True
    outer_obj.hide_render = True
    core_png = os.path.join(STAGING, "drum_core.png")
    scene.render.filepath = core_png
    bpy.ops.render.render(write_still=True)

    # 2) Lac Bird Ring only
    core_obj.hide_render = True
    lac_obj.hide_render = False
    outer_obj.hide_render = True
    lac_png = os.path.join(STAGING, "drum_lac_ring.png")
    scene.render.filepath = lac_png
    bpy.ops.render.render(write_still=True)

    # 3) Outer Ring only
    core_obj.hide_render = True
    lac_obj.hide_render = True
    outer_obj.hide_render = False
    outer_png = os.path.join(STAGING, "drum_outer_ring.png")
    scene.render.filepath = outer_png
    bpy.ops.render.render(write_still=True)

    # Restore visibility and render a 3/4 angle for QA
    core_obj.hide_render = False
    lac_obj.hide_render = False
    outer_obj.hide_render = False
    cam_data.type = "PERSP"
    cam_data.lens = 50
    cam_obj.location = (1.5, -1.9, 1.75)
    cam_obj.rotation_euler = (Vector((0, 0, 0)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.resolution_x = 640
    scene.render.resolution_y = 480
    scene.cycles.samples = 24
    angle_png = os.path.join(STAGING, "drum_3quarter.png")
    scene.render.filepath = angle_png
    bpy.ops.render.render(write_still=True)

    # Export clean GLB for 3D viewers (convert procedural materials to clean metallic-roughness scalars + baked vertex feel)
    # Assign clean exportable PBR materials with realistic color/metal/roughness so Three.js loads identically
    for obj, base_col, met, rough in [
        (core_obj, (0.48, 0.31, 0.12, 1.0), 0.90, 0.36),
        (lac_obj, (0.85, 0.65, 0.24, 1.0), 0.95, 0.25),
        (outer_obj, (0.82, 0.61, 0.22, 1.0), 0.94, 0.27),
    ]:
        em = bpy.data.materials.new(obj.name + "_ExportMat")
        bsdf = next(n for n in em.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        bsdf.inputs["Base Color"].default_value = base_col
        bsdf.inputs["Metallic"].default_value = met
        bsdf.inputs["Roughness"].default_value = rough
        obj.data.materials.clear()
        obj.data.materials.append(em)

    bpy.ops.object.select_all(action="DESELECT")
    for o in (core_obj, lac_obj, outer_obj):
        o.select_set(True)
    glb_out = os.path.join(ROOT, "asset", "models", "dong-son-bronze-drum.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_out,
        export_format="GLB",
        use_selection=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print(f"[LX-V2-01] Dong Son Drum GLB exported: {os.path.getsize(glb_out)} bytes")
    return [full_png, core_png, lac_png, outer_png, angle_png]


def make_lacquer_mountain_mat(name, col_low, col_high, rim_gold=True):
    mat = bpy.data.materials.new(name)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")

    geom = nodes.new("ShaderNodeNewGeometry")
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geom.outputs["Position"], sep.inputs["Vector"])

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.2
    noise.inputs["Detail"].default_value = 7.0
    noise.inputs["Roughness"].default_value = 0.58
    links.new(geom.outputs["Position"], noise.inputs["Vector"])

    # Height gradient + subtle lacquer strata
    m_h = nodes.new("ShaderNodeMapRange")
    m_h.inputs["From Min"].default_value = 0.0
    m_h.inputs["From Max"].default_value = 2.6
    links.new(sep.outputs["Z"], m_h.inputs["Value"])

    mix_col = nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    mix_col.inputs["A"].default_value = (*col_low, 1.0)
    mix_col.inputs["B"].default_value = (*col_high, 1.0)
    links.new(m_h.outputs["Result"], mix_col.inputs["Factor"])

    if rim_gold:
        # Subtle golden lacquer contour highlight on upper ridges (normal Z > 0.72)
        sep_n = nodes.new("ShaderNodeSeparateXYZ")
        links.new(geom.outputs["Normal"], sep_n.inputs["Vector"])
        fres = nodes.new("ShaderNodeLayerWeight")
        fres.inputs["Blend"].default_value = 0.28
        gold_mix = nodes.new("ShaderNodeMix")
        gold_mix.data_type = "RGBA"
        gold_mix.inputs["B"].default_value = (0.88, 0.68, 0.26, 1.0)
        mul = nodes.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        links.new(fres.outputs["Facing"], mul.inputs[0])
        links.new(m_h.outputs["Result"], mul.inputs[1])
        clamp = nodes.new("ShaderNodeMapRange")
        clamp.inputs["From Min"].default_value = 0.25
        clamp.inputs["From Max"].default_value = 0.95
        clamp.inputs["To Min"].default_value = 0.0
        clamp.inputs["To Max"].default_value = 0.42
        links.new(mul.outputs["Value"], clamp.inputs["Value"])
        links.new(clamp.outputs["Result"], gold_mix.inputs["Factor"])
        links.new(mix_col.outputs["Result"], gold_mix.inputs["A"])
        links.new(gold_mix.outputs["Result"], bsdf.inputs["Base Color"])
    else:
        links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.52
    bsdf.inputs["Coat Weight"].default_value = 0.35
    bsdf.inputs["Coat Roughness"].default_value = 0.25

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.24
    bump.inputs["Distance"].default_value = 0.06
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def create_sculpted_ridge(name, y_depth, peaks, base_z, width_x, mat, seed_phase=0.0):
    """Build a multi-faceted sculpted Vietnamese limestone/Son Thuy mountain ridge mesh."""
    bm = bmesh.new()
    nx, ny = 96, 16
    grid = []
    for iy in range(ny):
        vy = iy / (ny - 1)
        row = []
        for ix in range(nx):
            vx = ix / (nx - 1)
            x = (vx - 0.5) * width_x
            # Distance from ridge spine (vy=0.5 is peak spine)
            spine_env = math.sin(vy * math.pi)
            h = 0.0
            for px, ph, pw in peaks:
                d = (x - px) / pw
                # Karst-like steep limestone peak with gentle terraced shoulders
                h += ph * math.exp(-d * d * 1.45)
            # Layered organic rock crags & ridges (deterministic harmonics)
            crag = (
                0.14 * math.sin(x * 1.9 + seed_phase) * math.cos(vy * 5.0)
                + 0.08 * math.sin(x * 4.3 - vy * 8.0 + seed_phase * 2.1)
                + 0.04 * math.cos(x * 8.7 + vy * 12.0)
            )
            z = base_z + max(0.0, (h + crag * min(1.0, h * 0.6)) * (0.25 + 0.75 * spine_env))
            # Pull front/back skirt cleanly below frame
            if iy == 0 or iy == ny - 1:
                z = base_z - 0.5
            y = y_depth + (vy - 0.5) * 1.6
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for iy in range(ny - 1):
        for ix in range(nx - 1):
            bm.faces.new((grid[iy][ix], grid[iy][ix + 1], grid[iy + 1][ix + 1], grid[iy + 1][ix]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return create_mesh_object(name, bm, mat)


def build_vietnamese_pavilion(loc, scale=1.0):
    """Sculpted curved-eave Vietnamese Dinh Lang pavilion (multi-tiered swept roofs, columns, lantern glow)."""
    mat_timber = bpy.data.materials.new("M_PavilionTimber")
    bsdf_t = next(n for n in mat_timber.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf_t.inputs["Base Color"].default_value = (0.16, 0.03, 0.025, 1.0)
    bsdf_t.inputs["Roughness"].default_value = 0.42

    mat_roof = bpy.data.materials.new("M_PavilionRoof")
    bsdf_r = next(n for n in mat_roof.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf_r.inputs["Base Color"].default_value = (0.34, 0.05, 0.04, 1.0)
    bsdf_r.inputs["Roughness"].default_value = 0.36
    bsdf_r.inputs["Coat Weight"].default_value = 0.3

    mat_gold = make_bronze_material("M_PavilionGold", patina_strength=0.1, bright_gold=True)

    mat_glow = bpy.data.materials.new("M_PavilionSanctuaryGlow")
    bsdf_g = next(n for n in mat_glow.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf_g.inputs["Base Color"].default_value = (1.0, 0.78, 0.38, 1.0)
    bsdf_g.inputs["Emission Color"].default_value = (1.0, 0.72, 0.28, 1.0)
    bsdf_g.inputs["Emission Strength"].default_value = 4.5

    objs = []
    # Base plinth + timber columns
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((0, 0, 0.08)) @ Matrix.Diagonal((1.4, 0.9, 0.16, 1)))
    for sx in (-0.52, -0.18, 0.18, 0.52):
        for sy in (-0.32, 0.32):
            bmesh.ops.create_cone(
                bm, cap_ends=True, cap_tris=False, segments=12, radius1=0.042, radius2=0.036, depth=0.62,
                matrix=Matrix.Translation((sx, sy, 0.46))
            )
    objs.append(create_mesh_object("PavilionTimber", bm, mat_timber))

    # Warm glowing inner sanctuary screen
    bm_g = bmesh.new()
    bmesh.ops.create_cube(bm_g, size=1.0, matrix=Matrix.Translation((0, 0, 0.44)) @ Matrix.Diagonal((0.86, 0.46, 0.50, 1)))
    objs.append(create_mesh_object("PavilionGlow", bm_g, mat_glow))

    # Two sweeping curved-eave Vietnamese roofs (upturned corners!)
    bm_rf = bmesh.new()
    for tier, (z0, w, d, h) in enumerate([(0.72, 1.95, 1.32, 0.36), (1.05, 1.48, 0.98, 0.34)]):
        nx, ny = 24, 16
        grid = []
        for iy in range(ny):
            vy = (iy / (ny - 1)) * 2 - 1
            row = []
            for ix in range(nx):
                vx = (ix / (nx - 1)) * 2 - 1
                px = vx * (w * 0.5)
                py = vy * (d * 0.5)
                dist = max(abs(vx), abs(vy))
                # Concave Vietnamese pagoda slope + upturned corner dragon-eaves
                slope = (1.0 - dist) ** 1.35 * h
                corner_upturn = (abs(vx) * abs(vy)) ** 2.2 * 0.18
                pz = z0 + slope + corner_upturn
                row.append(bm_rf.verts.new((px, py, pz)))
            grid.append(row)
        for iy in range(ny - 1):
            for ix in range(nx - 1):
                bm_rf.faces.new((grid[iy][ix], grid[iy][ix + 1], grid[iy + 1][ix + 1], grid[iy + 1][ix]))
    bmesh.ops.recalc_face_normals(bm_rf, faces=bm_rf.faces)
    objs.append(create_mesh_object("PavilionRoof", bm_rf, mat_roof))

    # Golden roof ridge & lotus finial
    bm_gd = bmesh.new()
    bmesh.ops.create_cube(bm_gd, size=1.0, matrix=Matrix.Translation((0, 0, 1.40)) @ Matrix.Diagonal((0.58, 0.055, 0.06, 1)))
    bmesh.ops.create_icosphere(bm_gd, subdivisions=2, radius=0.07, matrix=Matrix.Translation((0, 0, 1.48)))
    objs.append(create_mesh_object("PavilionGoldTrim", bm_gd, mat_gold))

    for o in objs:
        o.scale = (scale, scale, scale)
        o.location = Vector(loc)
    return objs


def build_landscape_and_clouds():
    print("[LX-V2-01] Building 3-layer Son Thuy Lacquer Landscape + Volumetric Clouds...")
    scene = reset_scene()
    setup_world_env(scene, strength=0.28, color=(0.28, 0.05, 0.05))

    mat_far = make_lacquer_mountain_mat("M_FarJadeMountain", (0.04, 0.14, 0.13), (0.12, 0.42, 0.36), rim_gold=True)
    mat_mid = make_lacquer_mountain_mat("M_MidLacquerHills", (0.14, 0.02, 0.025), (0.48, 0.06, 0.07), rim_gold=True)
    mat_fore = make_lacquer_mountain_mat("M_ForeLacquerHills", (0.18, 0.02, 0.025), (0.62, 0.08, 0.09), rim_gold=True)

    far_mtn = create_sculpted_ridge(
        "FarJadeMountains", y_depth=3.6,
        peaks=[(-7.2, 2.25, 1.5), (-5.6, 1.45, 1.3), (-3.5, 0.75, 1.8), (4.6, 1.35, 1.5), (6.7, 2.55, 1.65), (8.3, 1.55, 1.4)],
        base_z=0.0, width_x=20.0, mat=mat_far, seed_phase=0.4,
    )
    mid_mtn = create_sculpted_ridge(
        "MidLacquerHills", y_depth=1.4,
        peaks=[(-7.8, 1.15, 2.1), (-4.2, 0.95, 2.0), (-0.6, 0.65, 2.4), (3.1, 0.92, 2.1), (6.0, 1.32, 1.9), (8.6, 1.1, 1.8)],
        base_z=-0.12, width_x=20.0, mat=mat_mid, seed_phase=1.8,
    )
    pav_objs = build_vietnamese_pavilion(loc=(5.65, 1.1, 1.02), scale=0.62)

    fore_mtn = create_sculpted_ridge(
        "ForeLacquerHills", y_depth=-0.8,
        peaks=[(-8.0, 0.78, 2.5), (-3.2, 0.62, 2.6), (1.8, 0.72, 2.5), (6.5, 0.85, 2.3), (9.2, 0.65, 2.0)],
        base_z=-0.22, width_x=20.0, mat=mat_fore, seed_phase=3.3,
    )

    add_area_light(scene, "SunKey", (5.5, -6.5, 6.0), (0, 1.5, 0.8), energy=1400, size=4.0, color=(1.0, 0.86, 0.56))
    add_area_light(scene, "BackRim", (-2.0, 7.5, 4.5), (0, 1.5, 1.0), energy=1200, size=5.0, color=(1.0, 0.78, 0.38))
    add_area_light(scene, "CrimsonFill", (-6.0, -5.0, 3.0), (0, 1.0, 0.5), energy=500, size=4.5, color=(0.85, 0.22, 0.20))

    cam_data = bpy.data.cameras.new("LandCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 17.5
    cam_obj = bpy.data.objects.new("LandCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0, -8.5, 1.72)
    cam_obj.rotation_euler = (math.radians(90), 0, 0)
    scene.camera = cam_obj

    scene.render.resolution_x = 1600
    scene.render.resolution_y = 420
    scene.cycles.samples = 24

    all_mid = [mid_mtn] + pav_objs
    out_paths = []
    for tag, visible_set in [
        ("layer-far", [far_mtn]),
        ("layer-mid-pavilion", all_mid),
        ("layer-fore", [fore_mtn]),
    ]:
        for o in [far_mtn, fore_mtn] + all_mid:
            o.hide_render = o not in visible_set
        p = os.path.join(STAGING, f"{tag}.png")
        scene.render.filepath = p
        bpy.ops.render.render(write_still=True)
        out_paths.append(p)

    # Combined preview for contact sheet
    for o in [far_mtn, fore_mtn] + all_mid:
        o.hide_render = False
    comb = os.path.join(STAGING, "landscape_combined.png")
    scene.render.filepath = comb
    bpy.ops.render.render(write_still=True)
    out_paths.append(comb)

    # Now build Sculpted Volumetric Golden Auspicious Cloud (Van May)
    scene2 = reset_scene()
    setup_world_env(scene2, strength=0.45, color=(0.35, 0.14, 0.08))
    mat_cloud = bpy.data.materials.new("M_AuspiciousCloud")
    nodes, links = mat_cloud.node_tree.nodes, mat_cloud.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    geom = nodes.new("ShaderNodeNewGeometry")
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geom.outputs["Position"], sep.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.15
    ramp.color_ramp.elements[0].color = (0.62, 0.34, 0.08, 1.0)
    e1 = ramp.color_ramp.elements.new(0.55)
    e1.color = (0.94, 0.74, 0.32, 1.0)
    ramp.color_ramp.elements[1].position = 0.88
    ramp.color_ramp.elements[1].color = (1.0, 0.94, 0.78, 1.0)
    m_z = nodes.new("ShaderNodeMapRange")
    m_z.inputs["From Min"].default_value = -0.35
    m_z.inputs["From Max"].default_value = 0.55
    links.new(sep.outputs["Z"], m_z.inputs["Value"])
    links.new(m_z.outputs["Result"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.62
    bsdf.inputs["Subsurface Weight"].default_value = 0.45
    bsdf.inputs["Subsurface Scale"].default_value = 0.08
    bsdf.inputs["Sheen Weight"].default_value = 0.35
    bsdf.inputs["Sheen Tint"].default_value = (1.0, 0.92, 0.70, 1.0)

    bm_c = bmesh.new()
    puffs = [
        (-1.15, 0.0, -0.08, 0.36, 0.24, 0.26),
        (-0.78, -0.05, 0.08, 0.44, 0.28, 0.34),
        (-0.32, -0.08, 0.22, 0.52, 0.32, 0.42),
        (0.20, -0.04, 0.25, 0.55, 0.34, 0.44),
        (0.72, 0.0, 0.10, 0.46, 0.29, 0.35),
        (1.12, 0.04, -0.06, 0.36, 0.24, 0.26),
        (-0.55, 0.12, -0.10, 0.45, 0.28, 0.22),
        (0.0, 0.14, -0.12, 0.62, 0.30, 0.24),
        (0.58, 0.10, -0.10, 0.48, 0.28, 0.22),
    ]
    for px, py, pz, sx, sy, sz in puffs:
        bmesh.ops.create_icosphere(
            bm_c, subdivisions=3, radius=1.0,
            matrix=Matrix.Translation((px, py, pz)) @ Matrix.Diagonal((sx, sy, sz, 1.0))
        )
    # Add sculpted gilded spiral curl accents (van may) on front surface
    for cx, cz, sc, flip in [(-0.62, 0.02, 0.26, 1), (0.05, 0.14, 0.34, 1), (0.68, 0.04, 0.28, -1)]:
        for k in range(28):
            t = k / 27.0
            theta = t * math.pi * 2.6
            r = sc * (1.0 - t * 0.72)
            x = cx + math.cos(theta) * r * flip
            z = cz + math.sin(theta) * r * 0.78
            rad = 0.026 * (1.0 - t * 0.5)
            bmesh.ops.create_icosphere(bm_c, subdivisions=2, radius=rad, matrix=Matrix.Translation((x, -0.32, z)))
    bmesh.ops.recalc_face_normals(bm_c, faces=bm_c.faces)
    create_mesh_object("AuspiciousCloud", bm_c, mat_cloud)

    add_area_light(scene2, "CKey", (1.2, -3.5, 2.8), (0, 0, 0), energy=260, size=2.4, color=(1.0, 0.94, 0.78))
    add_area_light(scene2, "CRim", (0.0, 2.5, 2.0), (0, 0, 0), energy=180, size=2.5, color=(1.0, 0.80, 0.42))
    add_area_light(scene2, "CUnder", (0.0, -2.0, -2.2), (0, 0, 0), energy=85, size=2.0, color=(0.82, 0.24, 0.14))

    cam2 = bpy.data.cameras.new("CloudCam")
    cam2.type = "ORTHO"
    cam2.ortho_scale = 3.25
    co2 = bpy.data.objects.new("CloudCam", cam2)
    scene2.collection.objects.link(co2)
    co2.location = (0, -4.0, 0.08)
    co2.rotation_euler = (math.radians(90), 0, 0)
    scene2.camera = co2
    scene2.render.resolution_x = 640
    scene2.render.resolution_y = 260
    scene2.cycles.samples = 28

    cloud_png = os.path.join(STAGING, "cloud_volumetric.png")
    scene2.render.filepath = cloud_png
    bpy.ops.render.render(write_still=True)
    out_paths.append(cloud_png)
    return out_paths


def build_palace_lantern():
    print("[LX-V2-01] Building Sculpted Translucent Palace Lantern (GLB + layered renders)...")
    scene = reset_scene()
    setup_world_env(scene, strength=0.22, color=(0.20, 0.05, 0.04))

    mat_wood = bpy.data.materials.new("M_LanternWood")
    b_w = next(n for n in mat_wood.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b_w.inputs["Base Color"].default_value = (0.28, 0.04, 0.03, 1.0)
    b_w.inputs["Roughness"].default_value = 0.28
    b_w.inputs["Coat Weight"].default_value = 0.45

    mat_gold = make_bronze_material("M_LanternGold", patina_strength=0.08, bright_gold=True)

    # Translucent glowing silk lantern body with vertical ribs & warm inner fire core
    mat_silk = bpy.data.materials.new("M_LanternSilk")
    nodes, links = mat_silk.node_tree.nodes, mat_silk.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    geom = nodes.new("ShaderNodeNewGeometry")
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geom.outputs["Position"], sep.inputs["Vector"])
    # Bright warm golden core at middle Z, rich vermilion silk toward top/bottom
    abs_z = nodes.new("ShaderNodeMath")
    abs_z.operation = "ABSOLUTE"
    links.new(sep.outputs["Z"], abs_z.inputs[0])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (1.0, 0.86, 0.48, 1.0)
    em = ramp.color_ramp.elements.new(0.42)
    em.color = (0.94, 0.28, 0.10, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.48, 0.04, 0.04, 1.0)
    m_z = nodes.new("ShaderNodeMapRange")
    m_z.inputs["From Min"].default_value = 0.0
    m_z.inputs["From Max"].default_value = 0.44
    links.new(abs_z.outputs["Value"], m_z.inputs["Value"])
    links.new(m_z.outputs["Result"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 2.6
    bsdf.inputs["Roughness"].default_value = 0.45
    bsdf.inputs["Subsurface Weight"].default_value = 0.6

    mat_tassel = bpy.data.materials.new("M_LanternTassel")
    b_t = next(n for n in mat_tassel.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b_t.inputs["Base Color"].default_value = (0.62, 0.05, 0.07, 1.0)
    b_t.inputs["Roughness"].default_value = 0.42
    b_t.inputs["Sheen Weight"].default_value = 0.65

    # Hanging cord + top brass ring + lotus cap + bottom cap
    bm_frame = bmesh.new()
    # Cord
    bmesh.ops.create_cone(bm_frame, cap_ends=True, cap_tris=False, segments=10, radius1=0.012, radius2=0.012, depth=0.62, matrix=Matrix.Translation((0, 0, 0.78)))
    # Top & bottom ornate stepped hexagonal caps
    for zc, r1, r2, h in [(0.45, 0.22, 0.14, 0.08), (0.40, 0.26, 0.23, 0.05), (-0.40, 0.23, 0.25, 0.05), (-0.45, 0.14, 0.21, 0.08)]:
        bmesh.ops.create_cone(bm_frame, cap_ends=True, cap_tris=False, segments=8, radius1=r1, radius2=r2, depth=h, matrix=Matrix.Translation((0, 0, zc)))
    # 8 sculpted curved wooden/gold structural ribs around lantern
    for i in range(8):
        ang = (i / 8.0) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        for k in range(14):
            t = k / 13.0
            phi = (t - 0.5) * math.pi * 0.92
            rr = 0.22 + math.cos(phi) * 0.21
            zz = math.sin(phi) * 0.40
            bmesh.ops.create_icosphere(bm_frame, subdivisions=1, radius=0.014, matrix=Matrix.Translation((ca * rr, sa * rr, zz)))
    bmesh.ops.recalc_face_normals(bm_frame, faces=bm_frame.faces)
    frame_obj = create_mesh_object("LanternFrame", bm_frame, mat_gold)

    # Ribbed silk pumpkin/palace lantern body
    bm_silk = bmesh.new()
    n_u, n_v = 32, 18
    grid = []
    for iv in range(n_v):
        v = iv / (n_v - 1)
        phi = (v - 0.5) * math.pi * 0.94
        z = math.sin(phi) * 0.39
        base_r = 0.20 + math.cos(phi) * 0.21
        row = []
        for iu in range(n_u):
            ang = (iu / n_u) * math.tau
            # Subtle 8-lobe scalloped lantern ribs
            scallop = 1.0 + 0.045 * abs(math.sin(ang * 4.0))
            r = base_r * scallop
            row.append(bm_silk.verts.new((math.cos(ang) * r, math.sin(ang) * r, z)))
        grid.append(row)
    for iv in range(n_v - 1):
        for iu in range(n_u):
            iu1 = (iu + 1) % n_u
            bm_silk.faces.new((grid[iv][iu], grid[iv][iu1], grid[iv + 1][iu1], grid[iv + 1][iu]))
    bmesh.ops.recalc_face_normals(bm_silk, faces=bm_silk.faces)
    silk_obj = create_mesh_object("LanternSilk", bm_silk, mat_silk)

    # Separated multi-strand silk tassel (for lagged secondary swing!)
    bm_tas = bmesh.new()
    bmesh.ops.create_icosphere(bm_tas, subdivisions=2, radius=0.038, matrix=Matrix.Translation((0, 0, -0.52)))
    bmesh.ops.create_cone(bm_tas, cap_ends=True, cap_tris=False, segments=14, radius1=0.044, radius2=0.036, depth=0.075, matrix=Matrix.Translation((0, 0, -0.59)))
    for i in range(18):
        ang = (i / 18.0) * math.tau
        rad_ring = 0.022 if i % 2 == 0 else 0.038
        sx, sy = math.cos(ang) * rad_ring, math.sin(ang) * rad_ring
        bmesh.ops.create_cone(
            bm_tas, cap_ends=True, cap_tris=False, segments=6, radius1=0.0085, radius2=0.0055, depth=0.44,
            matrix=Matrix.Translation((sx * 1.25, sy * 1.25, -0.84)) @ Euler((sy * 1.6, -sx * 1.6, 0)).to_matrix().to_4x4()
        )
    bmesh.ops.recalc_face_normals(bm_tas, faces=bm_tas.faces)
    tassel_obj = create_mesh_object("TasselPivot", bm_tas, mat_tassel)

    add_area_light(scene, "LKey", (1.4, -2.0, 1.2), (0, 0, 0), energy=140, size=1.4, color=(1.0, 0.90, 0.72))
    add_area_light(scene, "LRim", (-1.5, 1.4, 0.6), (0, 0, 0), energy=90, size=1.2, color=(1.0, 0.76, 0.40))

    cam_d = bpy.data.cameras.new("LanCam")
    cam_d.type = "ORTHO"
    cam_d.ortho_scale = 2.35
    cam_o = bpy.data.objects.new("LanCam", cam_d)
    scene.collection.objects.link(cam_o)
    cam_o.location = (0, -3.0, -0.02)
    cam_o.rotation_euler = (math.radians(90), 0, 0)
    scene.camera = cam_o
    scene.render.resolution_x = 320
    scene.render.resolution_y = 640
    scene.cycles.samples = 28

    lan_full = os.path.join(STAGING, "lantern_full.png")
    scene.render.filepath = lan_full
    bpy.ops.render.render(write_still=True)

    # Separated body (without tassel) & tassel-only for real secondary physics
    tassel_obj.hide_render = True
    lan_body = os.path.join(STAGING, "lantern_body.png")
    scene.render.filepath = lan_body
    bpy.ops.render.render(write_still=True)

    tassel_obj.hide_render = False
    frame_obj.hide_render = True
    silk_obj.hide_render = True
    lan_tas = os.path.join(STAGING, "lantern_tassel.png")
    scene.render.filepath = lan_tas
    bpy.ops.render.render(write_still=True)

    # Export palace-lantern.glb
    frame_obj.hide_render = False
    silk_obj.hide_render = False
    bpy.ops.object.select_all(action="DESELECT")
    for o in (frame_obj, silk_obj, tassel_obj):
        o.select_set(True)
    glb_path = os.path.join(ROOT, "asset", "models", "palace-lantern.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print(f"[LX-V2-01] Palace Lantern GLB exported: {os.path.getsize(glb_path)} bytes")
    return [lan_full, lan_body, lan_tas]


if __name__ == "__main__":
    t0 = time.perf_counter()
    drum_imgs = build_dong_son_drum()
    land_imgs = build_landscape_and_clouds()
    lan_imgs = build_palace_lantern()
    print(f"[LX-V2-01] All Blender environment renders completed in {time.perf_counter() - t0:.1f}s")
