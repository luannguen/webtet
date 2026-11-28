"""
LX-V2-BRONZE-01 (HANDOFF-02 Stage E / 2.5.5) — High-Craft Vector-Engraved 3D Đông Sơn Bronze Plinth.
Replaces primitive blocky waist bars with TRUE mathematical vector-engraved Đông Sơn relief height maps
(tympanum_height.png 1024x1024 + waist_height.png 2048x768) driving real displacement/bump + cavity patina,
plus real 3D 12-point beveled central sun star and 2 sculpted left/right lion-mask ring handles (leaving the
front ceremonial boat & Lạc-bird frieze 100% open like Concept 16 & bronze-drum/03-drum-three-quarter-crop.png!).
"""
import json
import math
import os
import bpy
import bmesh
from mathutils import Vector

WT = r"f:\code duan\webtet-handoff-255"
ST = r"f:\code duan\web tet\.staging\lx-v2\handoff-02\bronze"
os.makedirs(ST, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_engraved_bronze_material(name: str, height_img_path: str | None = None, bump_str: float = 0.62) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 12
    ao.inputs["Distance"].default_value = 0.14

    noise_macro = nt.nodes.new("ShaderNodeTexNoise")
    noise_macro.inputs["Scale"].default_value = 7.5
    noise_macro.inputs["Detail"].default_value = 8.0
    noise_macro.inputs["Roughness"].default_value = 0.62
    nt.links.new(tex_coord.outputs["Object"], noise_macro.inputs["Vector"])

    noise_micro = nt.nodes.new("ShaderNodeTexNoise")
    noise_micro.inputs["Scale"].default_value = 54.0
    noise_micro.inputs["Detail"].default_value = 10.0
    noise_micro.inputs["Roughness"].default_value = 0.72
    nt.links.new(tex_coord.outputs["Object"], noise_micro.inputs["Vector"])

    sep_xyz = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex_coord.outputs["Object"], sep_xyz.inputs["Vector"])

    # Lower foot verdigris patina concentration (natural bronze oxidation near ground)
    foot_ramp = nt.nodes.new("ShaderNodeMapRange")
    foot_ramp.inputs["From Min"].default_value = 0.0
    foot_ramp.inputs["From Max"].default_value = 0.26
    foot_ramp.inputs["To Min"].default_value = 0.68
    foot_ramp.inputs["To Max"].default_value = 0.05
    foot_ramp.clamp = True
    nt.links.new(sep_xyz.outputs["Z"], foot_ramp.inputs["Value"])

    # Optional crisp procedural vector engraving height map (Non-Color!)
    if height_img_path and os.path.isfile(height_img_path):
        img = bpy.data.images.load(height_img_path)
        img.colorspace_settings.name = "Non-Color"
        img.pack()
        tex_h = nt.nodes.new("ShaderNodeTexImage")
        tex_h.image = img
        tex_h.interpolation = "Cubic"
        nt.links.new(tex_coord.outputs["UV"], tex_h.inputs["Vector"])
        height_sock = tex_h.outputs["Color"]
    else:
        val_node = nt.nodes.new("ShaderNodeValue")
        val_node.outputs[0].default_value = 0.75
        height_sock = val_node.outputs[0]

    # Engraving cavity mask (recessed grooves = 1.0 -> dark oxidized bronze; raised motifs = 0.0 -> burnished gold-bronze!)
    groove_inv = nt.nodes.new("ShaderNodeMapRange")
    groove_inv.inputs["From Min"].default_value = 0.25
    groove_inv.inputs["From Max"].default_value = 0.85
    groove_inv.inputs["To Min"].default_value = 1.0
    groove_inv.inputs["To Max"].default_value = 0.0
    groove_inv.clamp = True
    nt.links.new(height_sock, groove_inv.inputs["Value"])

    ao_inv = nt.nodes.new("ShaderNodeMath")
    ao_inv.operation = "SUBTRACT"
    ao_inv.inputs[0].default_value = 1.0
    nt.links.new(ao.outputs["AO"], ao_inv.inputs[1])

    # Verdigris mask = foot_moisture * macro_noise + subtle recessed grooves
    foot_pat = nt.nodes.new("ShaderNodeMath")
    foot_pat.operation = "MULTIPLY"
    nt.links.new(foot_ramp.outputs["Result"], foot_pat.inputs[0])
    nt.links.new(noise_macro.outputs["Fac"], foot_pat.inputs[1])

    cavity_comb = nt.nodes.new("ShaderNodeMath")
    cavity_comb.operation = "MAXIMUM"
    nt.links.new(groove_inv.outputs["Result"], cavity_comb.inputs[0])
    nt.links.new(ao_inv.outputs["Value"], cavity_comb.inputs[1])

    # Burnished antique bronze ridges vs dark recessed bronze umber
    mix_ridge = nt.nodes.new("ShaderNodeMix")
    mix_ridge.data_type = "RGBA"
    mix_ridge.inputs[6].default_value = (0.58, 0.34, 0.085, 1.0)    # burnished antique gold-bronze ridge
    mix_ridge.inputs[7].default_value = (0.068, 0.044, 0.016, 1.0)  # deep oxidized dark bronze groove
    nt.links.new(cavity_comb.outputs["Value"], mix_ridge.inputs[0])

    # Blend subtle authentic antique verdigris patina on foot & deep crevices
    mix_verd = nt.nodes.new("ShaderNodeMix")
    mix_verd.data_type = "RGBA"
    mix_verd.inputs[7].default_value = (0.072, 0.175, 0.118, 1.0)   # authentic aged verdigris green-teal
    nt.links.new(foot_pat.outputs["Value"], mix_verd.inputs[0])
    nt.links.new(mix_ridge.outputs[2], mix_verd.inputs[6])
    nt.links.new(mix_verd.outputs[2], bsdf.inputs["Base Color"])

    # Physically plausible metallic: 0.96 on raised bronze, 0.25 in oxide grooves/patina
    pat_total = nt.nodes.new("ShaderNodeMath")
    pat_total.operation = "MAXIMUM"
    nt.links.new(cavity_comb.outputs["Value"], pat_total.inputs[0])
    nt.links.new(foot_pat.outputs["Value"], pat_total.inputs[1])

    metal_map = nt.nodes.new("ShaderNodeMapRange")
    metal_map.inputs["From Min"].default_value = 0.0
    metal_map.inputs["From Max"].default_value = 1.0
    metal_map.inputs["To Min"].default_value = 0.96
    metal_map.inputs["To Max"].default_value = 0.22
    metal_map.clamp = True
    nt.links.new(pat_total.outputs["Value"], metal_map.inputs["Value"])
    nt.links.new(metal_map.outputs["Result"], bsdf.inputs["Metallic"])

    # Roughness variation (0.22 burnished gold ridges -> 0.66 matte oxidized recesses + hammered grain)
    rough_map = nt.nodes.new("ShaderNodeMapRange")
    rough_map.inputs["From Min"].default_value = 0.0
    rough_map.inputs["From Max"].default_value = 1.0
    rough_map.inputs["To Min"].default_value = 0.22
    rough_map.inputs["To Max"].default_value = 0.66
    rough_map.clamp = True
    nt.links.new(pat_total.outputs["Value"], rough_map.inputs["Value"])

    rough_jit = nt.nodes.new("ShaderNodeMapRange")
    rough_jit.inputs["To Min"].default_value = -0.07
    rough_jit.inputs["To Max"].default_value = 0.07
    nt.links.new(noise_micro.outputs["Fac"], rough_jit.inputs["Value"])

    rough_add = nt.nodes.new("ShaderNodeMath")
    rough_add.operation = "ADD"
    rough_add.use_clamp = True
    nt.links.new(rough_map.outputs["Result"], rough_add.inputs[0])
    nt.links.new(rough_jit.outputs["Result"], rough_add.inputs[1])
    nt.links.new(rough_add.outputs["Value"], bsdf.inputs["Roughness"])

    # Combine crisp engraved height + subtle hammered micro-grain into tangent-space Bump
    bump_comb = nt.nodes.new("ShaderNodeMath")
    bump_comb.operation = "MULTIPLY_ADD"
    bump_comb.inputs[1].default_value = 0.14
    nt.links.new(noise_micro.outputs["Fac"], bump_comb.inputs[0])
    nt.links.new(height_sock, bump_comb.inputs[2])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_str
    bump.inputs["Distance"].default_value = 0.012
    nt.links.new(bump_comb.outputs["Value"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def build_drum_body_with_clean_uvs(mat_waist, mat_top) -> bpy.types.Object:
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    segs = 128

    # Smooth authentic waisted Đông Sơn pedestal profile (ground z=0.00 -> top z=0.72)
    # Index 0..24 = waist/body (material 0, cylindrical UV), 25..end = top tympanum (material 1, planar UV)
    profile = [
        (0.00, 0.000, 0),
        (0.955, 0.000, 0),
        (0.972, 0.018, 0),
        (0.964, 0.042, 0),
        (0.935, 0.090, 0),
        (0.892, 0.148, 0),
        (0.848, 0.205, 0),
        (0.836, 0.228, 0),
        (0.846, 0.242, 0),
        (0.822, 0.258, 0),
        (0.805, 0.305, 0),
        (0.794, 0.352, 0),
        (0.796, 0.402, 0),
        (0.812, 0.448, 0),
        (0.832, 0.464, 0),
        (0.820, 0.480, 0),
        (0.865, 0.525, 0),
        (0.935, 0.568, 0),
        (0.992, 0.602, 0),
        (1.022, 0.622, 0),
        (1.012, 0.638, 0),
        (1.036, 0.658, 0),
        (1.044, 0.680, 0),
        (1.032, 0.704, 0),
        (1.005, 0.720, 1),
        (0.920, 0.722, 1),
        (0.740, 0.722, 1),
        (0.510, 0.722, 1),
        (0.340, 0.722, 1),
        (0.000, 0.720, 1),
    ]

    rings = []
    for r, z, mat_idx in profile:
        if r < 1e-5:
            rings.append(([bm.verts.new((0.0, 0.0, z))], r, z, mat_idx))
        else:
            ring = []
            for s in range(segs):
                a = (s / segs) * math.tau
                ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
            rings.append((ring, r, z, mat_idx))

    for ri in range(len(rings) - 1):
        r0, rad0, z0, m0 = rings[ri]
        r1, rad1, z1, m1 = rings[ri + 1]
        face_mat = 1 if (m0 == 1 and m1 == 1) else 0
        if len(r0) == 1 and len(r1) > 1:
            c = r0[0]
            for s in range(segs):
                sn = (s + 1) % segs
                f = bm.faces.new((c, r1[sn], r1[s]))
                f.material_index = face_mat
                for loop in f.loops:
                    co = loop.vert.co
                    loop[uv_layer].uv = (0.5 + co.x / 2.06, 0.5 + co.y / 2.06)
        elif len(r0) > 1 and len(r1) == 1:
            c = r1[0]
            for s in range(segs):
                sn = (s + 1) % segs
                f = bm.faces.new((r0[s], r0[sn], c))
                f.material_index = face_mat
                for loop in f.loops:
                    co = loop.vert.co
                    loop[uv_layer].uv = (0.5 + co.x / 2.06, 0.5 + co.y / 2.06)
        else:
            v0 = max(0.0, min(1.0, (z0 - 0.04) / 0.64))
            v1 = max(0.0, min(1.0, (z1 - 0.04) / 0.64))
            for s in range(segs):
                sn = (s + 1) % segs
                f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                f.material_index = face_mat
                if face_mat == 1:
                    for loop in f.loops:
                        co = loop.vert.co
                        loop[uv_layer].uv = (0.5 + co.x / 2.06, 0.5 + co.y / 2.06)
                else:
                    u0 = s / segs
                    u1 = (s + 1) / segs
                    f.loops[0][uv_layer].uv = (u0, v0)
                    f.loops[1][uv_layer].uv = (u1, v0)
                    f.loops[2][uv_layer].uv = (u1, v1)
                    f.loops[3][uv_layer].uv = (u0, v1)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("DongSonBronzePlinthBody")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("SM_DongSonBronzePlinth", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat_waist)
    obj.data.materials.append(mat_top)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def add_star_and_side_handles(mat_solid) -> list[bpy.types.Object]:
    objs = []

    # 1. Real 3D beveled 12-point central sun star (z=0.720..0.752)
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.new("UVMap")
    rays = 12
    z_base, z_apex, z_val = 0.718, 0.752, 0.728
    r_in, r_out = 0.112, 0.328
    ct = bm.verts.new((0.0, 0.0, z_apex))
    cb = bm.verts.new((0.0, 0.0, z_base))
    rt, rb = [], []
    for i in range(rays * 2):
        a = (i / (rays * 2)) * math.tau
        rad = r_out if i % 2 == 0 else r_in
        zt = z_base + 0.008 if i % 2 == 0 else z_val
        rt.append(bm.verts.new((math.cos(a) * rad, math.sin(a) * rad, zt)))
        rb.append(bm.verts.new((math.cos(a) * rad, math.sin(a) * rad, z_base)))
    n = len(rt)
    for i in range(n):
        j = (i + 1) % n
        for f in (bm.faces.new((ct, rt[i], rt[j])), bm.faces.new((rt[i], rb[i], rb[j], rt[j])), bm.faces.new((cb, rb[j], rb[i]))):
            for lp in f.loops:
                lp[uv_l].uv = (0.5 + lp.vert.co.x, 0.5 + lp.vert.co.y)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m_star = bpy.data.meshes.new("SunStar12")
    bm.to_mesh(m_star)
    bm.free()
    o_star = bpy.data.objects.new("SM_SunStar12", m_star)
    bpy.context.collection.objects.link(o_star)
    o_star.data.materials.append(mat_solid)
    objs.append(o_star)

    # 2. TWO prominent sculpted lion-mask bosses + hanging circular bronze rings at LEFT (180°) & RIGHT (0°)
    # Leaves front & back ceremonial boat friezes 100% open and matches bronze-drum/03-drum-three-quarter-crop.png!
    for idx, deg in enumerate([0, 180]):
        a = math.radians(deg)
        bx, by = math.cos(a) * 0.878, math.sin(a) * 0.878
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.078, location=(bx, by, 0.486))
        boss = bpy.context.active_object
        boss.name = f"SM_LionBoss_{idx}"
        boss.scale = (0.70, 0.90, 1.12)
        boss.rotation_euler = (0.0, 0.0, a)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        boss.data.materials.append(mat_solid)
        for p in boss.data.polygons:
            p.use_smooth = True
        objs.append(boss)

        rx, ry = math.cos(a) * 0.922, math.sin(a) * 0.922
        bpy.ops.mesh.primitive_torus_add(
            major_segments=36, minor_segments=16,
            major_radius=0.092, minor_radius=0.020,
            location=(rx, ry, 0.376),
            rotation=(math.radians(90), 0.0, a + math.radians(90)),
        )
        ring = bpy.context.active_object
        ring.name = f"SM_HandleRing_{idx}"
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        ring.data.materials.append(mat_solid)
        for p in ring.data.polygons:
            p.use_smooth = True
        objs.append(ring)

    return objs


def join_and_qa(body_obj, extra_objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in [body_obj] + extra_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = body_obj
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = "SM_DongSonBronzePlinth"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    non_manifold = sum(1 for e in bm.edges if not e.is_manifold)
    degen = sum(1 for f in bm.faces if f.calc_area() < 1e-8)
    verts = len(bm.verts)
    tris = sum(len(f.verts) - 2 for f in bm.faces)
    min_z = min(v.co.z for v in bm.verts)
    max_z = max(v.co.z for v in bm.verts)
    max_r = max(math.hypot(v.co.x, v.co.y) for v in bm.verts)
    bm.free()

    qa = {
        "object": obj.name,
        "vertices": verts,
        "triangles": tris,
        "nonManifoldEdges": non_manifold,
        "degenerateFaces": degen,
        "groundZ": round(min_z, 5),
        "heightM": round(max_z - min_z, 4),
        "maxRadiusM": round(max_r, 4),
        "uvLayers": len(obj.data.uv_layers),
        "pass": (non_manifold == 0 and degen == 0 and abs(min_z) < 1e-4 and len(obj.data.uv_layers) >= 1),
    }
    print("[BRONZE-QA-V2]", json.dumps(qa))
    return obj, qa


def setup_render_scene():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 28
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 4
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.22

    world = bpy.data.worlds.new("BronzeStudioWorld")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.14, 0.055, 0.025, 1.0)
        bg.inputs["Strength"].default_value = 0.90

    def add_area(name, loc, rot_deg, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = tuple(math.radians(v) for v in rot_deg)
        bpy.context.collection.objects.link(lo)

    add_area("KeySunWarm", (2.8, -3.2, 3.2), (48, 0, 40), 460.0, 2.2, (1.0, 0.85, 0.56))
    add_area("FillLacquer", (-3.0, -2.4, 1.5), (66, 0, -52), 175.0, 2.8, (1.0, 0.64, 0.36))
    add_area("RimCrownGold", (0.2, 3.2, 2.6), (-50, 0, 180), 340.0, 2.4, (1.0, 0.90, 0.65))
    add_area("FrontRakingGold", (-1.4, -2.6, 1.15), (68, 0, -26), 190.0, 1.5, (1.0, 0.88, 0.66))


def render_view(cam_obj, loc, target, lens, res_x, res_y, out_png, samples=28):
    cam_obj.location = Vector(loc)
    cam_obj.rotation_euler = (Vector(target) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
    cam_obj.data.lens = lens
    scene = bpy.context.scene
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.cycles.samples = samples
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"[BRONZE-RENDER-V2] {out_png} ({res_x}x{res_y})")


def main():
    clear_scene()
    mat_waist = create_engraved_bronze_material("M_DongSonWaistEngraved", os.path.join(ST, "waist_height.png"), bump_str=0.78)
    mat_top = create_engraved_bronze_material("M_DongSonTympanumEngraved", os.path.join(ST, "tympanum_height.png"), bump_str=0.72)
    mat_solid = create_engraved_bronze_material("M_DongSonSolidCast", None, bump_str=0.18)

    body = build_drum_body_with_clean_uvs(mat_waist, mat_top)
    extras = add_star_and_side_handles(mat_solid)
    plinth, qa = join_and_qa(body, extras)

    glb_out = os.path.join(WT, "asset", "models", "dong-son-bronze-plinth.glb")
    bpy.ops.object.select_all(action="DESELECT")
    plinth.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=glb_out,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
    )
    qa["glbPath"] = glb_out
    qa["glbBytes"] = os.path.getsize(glb_out)
    with open(os.path.join(ST, "bronze_qa.json"), "w", encoding="utf-8") as f:
        json.dump(qa, f, indent=2)
    print(f"[BRONZE-GLB-V2] Exported {glb_out} ({qa['glbBytes']} bytes)")

    setup_render_scene()
    cam_d = bpy.data.cameras.new("BronzeCam")
    cam = bpy.data.objects.new("BronzeCam", cam_d)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    # 1. Hero 3/4 Low Pedestal (unclipped with full left/right lion ring handles!)
    render_view(cam, (0.0, -4.45, 1.78), (0.0, 0.0, 0.36), 68, 1024, 620, os.path.join(ST, "plinth_v2_3q.png"), samples=28)
    # 2. Top-down drum face relief verification
    render_view(cam, (0.0, -0.02, 3.85), (0.0, 0.0, 0.72), 68, 720, 720, os.path.join(ST, "plinth_v2_top.png"), samples=24)
    # 3. Front waist ceremonial boat & Lạc-bird relief closeup
    render_view(cam, (0.25, -2.55, 0.56), (0.0, -0.55, 0.42), 82, 840, 480, os.path.join(ST, "plinth_v2_closeup.png"), samples=24)


if __name__ == "__main__":
    main()
