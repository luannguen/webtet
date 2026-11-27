"""
Quick LX-V2-01 QA Polish Pass (Iteration 1 of max 2):
Fixes two visual QA findings spotted on contact sheet inspection:
  1. Palace Lantern: replace beaded ribs with continuous sculpted curved golden bronze ribs,
     and calibrate rich crimson-vermilion translucent silk shader with glowing warm amber inner core
     (avoiding AgX high-emission whiteout).
  2. Volumetric Auspicious Cloud: replace dotted swirl spheres with continuous lofted gilded van-may
     scrolls and rich warm imperial-gold shading with soft sunlit cream highlights.
"""
import math
import os
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
STAGING = os.path.join(ROOT, ".staging", "lx-v2", "env")


def add_continuous_tube(bm, pts, radii, segs=10, mat_index=0):
    rings = []
    n = len(pts)
    for i in range(n):
        p = pts[i]
        t = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        ref = Vector((0, 1, 0)) if abs(t.dot(Vector((0, 0, 1)))) > 0.88 else Vector((0, 0, 1))
        s = t.cross(ref).normalized()
        u = s.cross(t).normalized()
        r = radii[i]
        rings.append([bm.verts.new(p + (s * math.cos(j / segs * math.tau) + u * math.sin(j / segs * math.tau)) * r) for j in range(segs)])
    for i in range(n - 1):
        for j in range(segs):
            j1 = (j + 1) % segs
            f = bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][j1], rings[i][j1]))
            f.material_index = mat_index; f.smooth = True


def init_cycles(samples=24):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    try:
        sc.view_settings.view_transform = "AgX"
    except TypeError:
        sc.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("W")
    sc.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.28, 0.08, 0.05, 1.0)
    bg.inputs["Strength"].default_value = 0.32
    return sc


def add_light(sc, name, loc, target, energy, size, color):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy = energy; ld.size = size; ld.color = color
    lo = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(lo)
    lo.location = Vector(loc)
    lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def polish_lantern():
    sc = init_cycles(24)

    mat_gold = bpy.data.materials.new("M_LanternBronzeGold")
    bg = next(n for n in mat_gold.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bg.inputs["Base Color"].default_value = (0.88, 0.68, 0.24, 1.0)
    bg.inputs["Metallic"].default_value = 0.94
    bg.inputs["Roughness"].default_value = 0.26

    # Deep ceremonial crimson-vermilion silk with glowing golden amber core (never washed out!)
    mat_silk = bpy.data.materials.new("M_LanternCrimsonSilk")
    ns, ls = mat_silk.node_tree.nodes, mat_silk.node_tree.links
    bs = next(n for n in ns if n.type == "BSDF_PRINCIPLED")
    geom = ns.new("ShaderNodeNewGeometry")
    sep = ns.new("ShaderNodeSeparateXYZ")
    ls.new(geom.outputs["Position"], sep.inputs["Vector"])
    # Radial distance from inner flame core (x=0, z=0)
    comb = ns.new("ShaderNodeCombineXYZ")
    ls.new(sep.outputs["X"], comb.inputs["X"])
    ls.new(sep.outputs["Z"], comb.inputs["Z"])
    vlen = ns.new("ShaderNodeVectorMath"); vlen.operation = "LENGTH"
    ls.new(comb.outputs["Vector"], vlen.inputs[0])
    mp = ns.new("ShaderNodeMapRange")
    mp.inputs["From Min"].default_value = 0.0
    mp.inputs["From Max"].default_value = 0.45
    ls.new(vlen.outputs["Value"], mp.inputs["Value"])

    ramp_c = ns.new("ShaderNodeValToRGB")
    ramp_c.color_ramp.elements[0].position = 0.0
    ramp_c.color_ramp.elements[0].color = (1.0, 0.62, 0.14, 1.0)
    em1 = ramp_c.color_ramp.elements.new(0.45)
    em1.color = (0.78, 0.10, 0.05, 1.0)
    ramp_c.color_ramp.elements[1].position = 0.92
    ramp_c.color_ramp.elements[1].color = (0.38, 0.025, 0.03, 1.0)
    ls.new(mp.outputs["Result"], ramp_c.inputs["Fac"])
    ls.new(ramp_c.outputs["Color"], bs.inputs["Base Color"])

    # Warm amber inner candle emission strongest in center, soft crimson on ribs
    ramp_e = ns.new("ShaderNodeValToRGB")
    ramp_e.color_ramp.elements[0].position = 0.0
    ramp_e.color_ramp.elements[0].color = (1.0, 0.56, 0.10, 1.0)
    ramp_e.color_ramp.elements[1].position = 0.85
    ramp_e.color_ramp.elements[1].color = (0.45, 0.04, 0.02, 1.0)
    ls.new(mp.outputs["Result"], ramp_e.inputs["Fac"])
    ls.new(ramp_e.outputs["Color"], bs.inputs["Emission Color"])
    bs.inputs["Emission Strength"].default_value = 1.05
    bs.inputs["Roughness"].default_value = 0.46
    bs.inputs["Sheen Weight"].default_value = 0.55

    mat_tas = bpy.data.materials.new("M_LanternTassel")
    bt = next(n for n in mat_tas.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bt.inputs["Base Color"].default_value = (0.64, 0.045, 0.06, 1.0)
    bt.inputs["Roughness"].default_value = 0.40
    bt.inputs["Sheen Weight"].default_value = 0.72

    # Frame: cord + stepped octagonal caps + 8 CONTINUOUS curved golden ribs!
    bm_f = bmesh.new()
    bmesh.ops.create_cone(bm_f, cap_ends=True, cap_tris=False, segments=12, radius1=0.014, radius2=0.014, depth=0.62, matrix=Matrix.Translation((0, 0, 0.78)))
    for zc, r1, r2, h in [(0.45, 0.22, 0.14, 0.08), (0.40, 0.27, 0.24, 0.055), (-0.40, 0.24, 0.27, 0.055), (-0.45, 0.14, 0.22, 0.08)]:
        bmesh.ops.create_cone(bm_f, cap_ends=True, cap_tris=False, segments=8, radius1=r1, radius2=r2, depth=h, matrix=Matrix.Translation((0, 0, zc)))
    for i in range(8):
        ang = (i / 8.0) * math.tau + math.pi / 8.0
        ca, sa = math.cos(ang), math.sin(ang)
        rib_pts = []
        rib_rads = []
        for k in range(20):
            t = k / 19.0
            phi = (t - 0.5) * math.pi * 0.94
            rr = 0.215 + math.cos(phi) * 0.225
            zz = math.sin(phi) * 0.405
            rib_pts.append(Vector((ca * rr, sa * rr, zz)))
            rib_rads.append(0.013)
        add_continuous_tube(bm_f, rib_pts, rib_rads, segs=8, mat_index=0)
    bmesh.ops.recalc_face_normals(bm_f, faces=bm_f.faces)
    m_f = bpy.data.meshes.new("LanternFrame"); bm_f.to_mesh(m_f); bm_f.free()
    for p in m_f.polygons: p.use_smooth = True
    obj_f = bpy.data.objects.new("LanternFrame", m_f); sc.collection.objects.link(obj_f); obj_f.data.materials.append(mat_gold)

    # Smooth scalloped crimson silk lantern body
    bm_s = bmesh.new()
    nu, nv = 40, 22
    grid = []
    for iv in range(nv):
        phi = (iv / (nv - 1) - 0.5) * math.pi * 0.95
        z = math.sin(phi) * 0.395
        br = 0.205 + math.cos(phi) * 0.215
        row = []
        for iu in range(nu):
            ang = (iu / nu) * math.tau
            r = br * (1.0 + 0.032 * abs(math.cos((ang - math.pi / 8.0) * 4.0)))
            row.append(bm_s.verts.new((math.cos(ang) * r, math.sin(ang) * r, z)))
        grid.append(row)
    for iv in range(nv - 1):
        for iu in range(nu):
            iu1 = (iu + 1) % nu
            bm_s.faces.new((grid[iv][iu], grid[iv][iu1], grid[iv + 1][iu1], grid[iv + 1][iu]))
    bmesh.ops.recalc_face_normals(bm_s, faces=bm_s.faces)
    m_s = bpy.data.meshes.new("LanternSilk"); bm_s.to_mesh(m_s); bm_s.free()
    for p in m_s.polygons: p.use_smooth = True
    obj_s = bpy.data.objects.new("LanternSilk", m_s); sc.collection.objects.link(obj_s); obj_s.data.materials.append(mat_silk)

    # Multi-strand silk tassel + gold bead
    bm_t = bmesh.new()
    bmesh.ops.create_icosphere(bm_t, subdivisions=2, radius=0.040, matrix=Matrix.Translation((0, 0, -0.52)))
    bmesh.ops.create_cone(bm_t, cap_ends=True, cap_tris=False, segments=16, radius1=0.048, radius2=0.040, depth=0.075, matrix=Matrix.Translation((0, 0, -0.59)))
    for i in range(20):
        ang = (i / 20.0) * math.tau
        rad_ring = 0.022 if i % 2 == 0 else 0.040
        sx, sy = math.cos(ang) * rad_ring, math.sin(ang) * rad_ring
        bmesh.ops.create_cone(
            bm_t, cap_ends=True, cap_tris=False, segments=6, radius1=0.009, radius2=0.006, depth=0.45,
            matrix=Matrix.Translation((sx * 1.25, sy * 1.25, -0.85)) @ Euler((sy * 1.5, -sx * 1.5, 0)).to_matrix().to_4x4()
        )
    bmesh.ops.recalc_face_normals(bm_t, faces=bm_t.faces)
    m_t = bpy.data.meshes.new("TasselPivot"); bm_t.to_mesh(m_t); bm_t.free()
    for p in m_t.polygons: p.use_smooth = True
    obj_t = bpy.data.objects.new("TasselPivot", m_t); sc.collection.objects.link(obj_t); obj_t.data.materials.append(mat_tas)

    add_light(sc, "LKey", (1.6, -2.4, 1.4), (0, 0, 0), 160, 1.5, (1.0, 0.90, 0.70))
    add_light(sc, "LRim", (-1.8, 1.6, 0.8), (0, 0, 0), 110, 1.2, (1.0, 0.78, 0.42))

    cd = bpy.data.cameras.new("C"); cd.type = "ORTHO"; cd.ortho_scale = 2.35
    co = bpy.data.objects.new("C", cd); sc.collection.objects.link(co)
    co.location = (0, -3.0, -0.02); co.rotation_euler = (math.radians(90), 0, 0); sc.camera = co
    sc.render.resolution_x = 320; sc.render.resolution_y = 640

    sc.render.filepath = os.path.join(STAGING, "lantern_full_v2.png")
    bpy.ops.render.render(write_still=True)
    obj_t.hide_render = True
    body_png = os.path.join(STAGING, "lantern_body_v2.png")
    sc.render.filepath = body_png; bpy.ops.render.render(write_still=True)
    obj_t.hide_render = False; obj_f.hide_render = True; obj_s.hide_render = True
    tas_png = os.path.join(STAGING, "lantern_tassel_v2.png")
    sc.render.filepath = tas_png; bpy.ops.render.render(write_still=True)

    obj_f.hide_render = False; obj_s.hide_render = False
    bpy.ops.object.select_all(action="DESELECT")
    for o in (obj_f, obj_s, obj_t): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, "asset", "models", "palace-lantern.glb"), export_format="GLB", use_selection=True)
    return body_png, tas_png


def polish_cloud():
    sc = init_cycles(24)
    mat_c = bpy.data.materials.new("M_CloudGold")
    ns, ls = mat_c.node_tree.nodes, mat_c.node_tree.links
    bs = next(n for n in ns if n.type == "BSDF_PRINCIPLED")
    geom = ns.new("ShaderNodeNewGeometry")
    sep = ns.new("ShaderNodeSeparateXYZ")
    ls.new(geom.outputs["Position"], sep.inputs["Vector"])
    mp = ns.new("ShaderNodeMapRange"); mp.inputs["From Min"].default_value = -0.32; mp.inputs["From Max"].default_value = 0.50
    ls.new(sep.outputs["Z"], mp.inputs["Value"])
    ramp = ns.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[0].color = (0.58, 0.28, 0.05, 1.0)
    e1 = ramp.color_ramp.elements.new(0.48); e1.color = (0.92, 0.68, 0.24, 1.0)
    ramp.color_ramp.elements[1].position = 0.92; ramp.color_ramp.elements[1].color = (1.0, 0.92, 0.68, 1.0)
    ls.new(mp.outputs["Result"], ramp.inputs["Fac"])
    ls.new(ramp.outputs["Color"], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = 0.56
    bs.inputs["Subsurface Weight"].default_value = 0.35
    bs.inputs["Subsurface Scale"].default_value = 0.06
    bs.inputs["Sheen Weight"].default_value = 0.45

    mat_scroll = bpy.data.materials.new("M_CloudScrollGold")
    bsc = next(n for n in mat_scroll.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsc.inputs["Base Color"].default_value = (0.96, 0.78, 0.30, 1.0)
    bsc.inputs["Metallic"].default_value = 0.85
    bsc.inputs["Roughness"].default_value = 0.28

    bm = bmesh.new()
    # Sculpted billowing cloud silhouette
    puffs = [
        (-1.18, 0.0, -0.08, 0.38, 0.24, 0.25), (-0.78, -0.04, 0.07, 0.46, 0.28, 0.34),
        (-0.30, -0.06, 0.20, 0.54, 0.32, 0.42), (0.22, -0.04, 0.22, 0.56, 0.34, 0.43),
        (0.74, 0.0, 0.08, 0.46, 0.29, 0.34), (1.16, 0.04, -0.07, 0.36, 0.24, 0.25),
        (-0.55, 0.10, -0.10, 0.50, 0.28, 0.22), (0.0, 0.12, -0.12, 0.68, 0.30, 0.24),
        (0.58, 0.08, -0.10, 0.52, 0.28, 0.22),
    ]
    for px, py, pz, sx, sy, sz in puffs:
        ret = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0, matrix=Matrix.Translation((px, py, pz)) @ Matrix.Diagonal((sx, sy, sz, 1)))
        for v in ret["verts"]:
            for f in v.link_faces: f.material_index = 0; f.smooth = True

    # Smooth CONTINUOUS gilded Vietnamese van-may scroll tubes hugging the front cloud face!
    for cx, cz, sc_r, flip in [(-0.62, 0.02, 0.25, 1), (0.02, 0.11, 0.31, 1), (0.68, 0.03, 0.26, -1)]:
        pts, rads = [], []
        for k in range(36):
            t = k / 35.0
            theta = t * math.pi * 2.55
            r = sc_r * (1.0 - t * 0.78)
            x = cx + math.cos(theta) * r * flip
            z = cz + math.sin(theta) * r * 0.78
            pts.append(Vector((x, -0.34, z)))
            rads.append(0.026 * (1.0 - t * 0.65))
        add_continuous_tube(bm, pts, rads, segs=8, mat_index=1)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new("CloudMesh"); bm.to_mesh(m); bm.free()
    o = bpy.data.objects.new("Cloud", m); sc.collection.objects.link(o)
    o.data.materials.append(mat_c); o.data.materials.append(mat_scroll)

    add_light(sc, "CK", (1.2, -3.5, 2.8), (0, 0, 0), 220, 2.5, (1.0, 0.92, 0.74))
    add_light(sc, "CR", (0.0, 2.5, 2.2), (0, 0, 0), 180, 2.5, (1.0, 0.80, 0.40))
    add_light(sc, "CU", (0.0, -2.0, -2.2), (0, 0, 0), 95, 2.0, (0.85, 0.24, 0.12))

    cd = bpy.data.cameras.new("CC"); cd.type = "ORTHO"; cd.ortho_scale = 3.25
    co = bpy.data.objects.new("CC", cd); sc.collection.objects.link(co)
    co.location = (0, -4.0, 0.06); co.rotation_euler = (math.radians(90), 0, 0); sc.camera = co
    sc.render.resolution_x = 640; sc.render.resolution_y = 260
    c_png = os.path.join(STAGING, "cloud_volumetric_v2.png")
    sc.render.filepath = c_png; bpy.ops.render.render(write_still=True)
    return c_png


if __name__ == "__main__":
    lb, lt = polish_lantern()
    cv = polish_cloud()
    print("[LX-V2-01 POLISH] Done:", lb, lt, cv)
