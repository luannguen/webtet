# Phase 4 Visual Proof: Headless Blender 5.3 Cycles CPU 4-panel close-up render of
# Phoenix right-leg (Toe4.R) vs proximal right tail plume (19:6:9:10:255) at peak t=2.4833s
# (Baseline penetration vs Surgical flight-only Toe4 curl clearance).
import json
import math
import os
import sys
from pathlib import Path
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if len(argv) < 3:
    raise SystemExit("Usage: blender -b --factory-startup -P render_leg_tail_closeup.py -- <baseline.json> <patched.json> <out.png>")

base_json = Path(argv[0]).resolve()
patch_json = Path(argv[1]).resolve()
out_png = Path(argv[2]).resolve()
tmp_dir = out_png.parent / ".tmp-blender-panels"
tmp_dir.mkdir(parents=True, exist_ok=True)

TOE4R_COMP = "35:93:95:96:445"
TAIL_COMP = "19:6:9:10:255"

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def make_mat(name, rgba, metallic=0.1, roughness=0.45, emission=0.0, alpha=1.0):
    m = bpy.data.materials.new(name=name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission > 0.0:
        bsdf.inputs["Emission Color"].default_value = rgba
        bsdf.inputs["Emission Strength"].default_value = emission
    return m

def gltf_to_blender(p):
    # glTF Y-up (x, y, z) -> Blender Z-up (x, -z, y)
    return (p[0], -p[2], p[1])

def build_pose_scene(snap_path, highlight_hit_tris=None):
    clear_scene()
    data = json.loads(snap_path.read_text(encoding="utf-8"))

    # Studio lighting (Cycles CPU, zero GPU required)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 800
    scene.render.resolution_y = 600
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.06, 0.05, 0.06, 1.0)
    bg.inputs["Strength"].default_value = 0.85

    def add_light(name, loc, energy, size=2.0, color=(1.0, 0.96, 0.90)):
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = loc
        direction = Vector((0.0, 0.0, 0.55)) - Vector(loc)
        lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lo)

    add_light("Key", (-1.4, 2.6, 1.8), 160.0, 2.2, (1.0, 0.94, 0.86))
    add_light("Fill", (1.6, 2.2, -0.8), 95.0, 2.4, (0.82, 0.90, 1.0))
    add_light("Rim", (0.2, -2.2, 2.2), 85.0, 1.8, (1.0, 0.84, 0.65))

    mats = {
        "body": make_mat("BodyMuted", (0.36, 0.24, 0.20, 1.0), 0.1, 0.62),
        "tail_other": make_mat("TailOther", (0.58, 0.30, 0.14, 1.0), 0.15, 0.48),
        "tail_hit_comp": make_mat("TailHitComp", (0.95, 0.62, 0.12, 1.0), 0.12, 0.35, emission=0.25, alpha=0.82),
        "leg_other": make_mat("LegOther", (0.35, 0.45, 0.58, 1.0), 0.2, 0.45),
        "toe4r": make_mat("Toe4R", (0.05, 0.88, 0.98, 1.0), 0.2, 0.25, emission=0.55),
        "toe4l": make_mat("Toe4L", (0.25, 0.90, 0.45, 1.0), 0.2, 0.30, emission=0.30),
        "hit_tri": make_mat("HitTri", (1.0, 0.08, 0.14, 1.0), 0.05, 0.25, emission=2.4),
    }

    hit_set = set(highlight_hit_tris or [])
    toe4r_pts = []
    tail_hit_pts = []

    for part in data["parts"]:
        verts = [gltf_to_blender(v) for v in part["verts"]]
        buckets = {k: [] for k in mats}
        for tr in part["tris"]:
            key_tri = (part["name"], tuple(tr["ids"]))
            comp = tr["comp"]
            reg = tr["region"]
            if key_tri in hit_set:
                buckets["hit_tri"].append(tr["local"])
            elif comp == TOE4R_COMP:
                buckets["toe4r"].append(tr["local"])
                for vi in tr["local"]:
                    toe4r_pts.append(Vector(verts[vi]))
            elif comp == TAIL_COMP:
                buckets["tail_hit_comp"].append(tr["local"])
                for vi in tr["local"]:
                    tail_hit_pts.append(Vector(verts[vi]))
            elif reg == "leg.L" and part["name"].endswith(":1"):
                buckets["toe4l"].append(tr["local"])
            elif reg.startswith("leg"):
                buckets["leg_other"].append(tr["local"])
            elif reg == "tail":
                buckets["tail_other"].append(tr["local"])
            else:
                buckets["body"].append(tr["local"])

        for bname, faces in buckets.items():
            if not faces:
                continue
            me = bpy.data.meshes.new(f"{part['name']}_{bname}")
            me.from_pydata(verts, [], faces)
            me.update()
            ob = bpy.data.objects.new(f"{part['name']}_{bname}", me)
            ob.data.materials.append(mats[bname])
            scene.collection.objects.link(ob)

    center = sum(toe4r_pts, Vector((0, 0, 0))) / max(1, len(toe4r_pts))
    return scene, center

def render_cam(scene, loc, target, lens, filepath):
    cd = bpy.data.cameras.new("Cam")
    cd.lens = lens
    cd.clip_start = 0.005
    cd.clip_end = 50.0
    co = bpy.data.objects.new("Cam", cd)
    co.location = loc
    co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(co)
    scene.camera = co
    scene.render.filepath = str(filepath)
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(co, do_unlink=True)

# Highlight top intersecting triangles in Baseline panel
hit_tris = [
    ("PhoenixMesh:1", (267, 271, 270)),
    ("PhoenixMesh:1", (267, 268, 271)),
    ("Phoenix_ProceduralLegs_Candidate:1", (428, 429, 438)),
    ("Phoenix_ProceduralLegs_Candidate:1", (427, 428, 437)),
    ("Phoenix_ProceduralLegs_Candidate:1", (425, 426, 435)),
    ("Phoenix_ProceduralLegs_Candidate:1", (424, 425, 434)),
    ("Phoenix_ProceduralLegs_Candidate:1", (426, 427, 436)),
    ("Phoenix_ProceduralLegs_Candidate:1", (429, 430, 439)),
]

# Render Panels 1, 2, 3 from Baseline t=2.4833s (unobstructed right +Y and ventral -Z views)
sc, ctr = build_pose_scene(base_json, highlight_hit_tris=hit_tris)
p1 = (tmp_dir / "p1_full.png").resolve()
p2 = (tmp_dir / "p2_macro_side.png").resolve()
p3 = (tmp_dir / "p3_macro_rear.png").resolve()
render_cam(sc, (0.20, 3.85, 0.85), (0.15, 0.10, 0.88), 45, p1)
render_cam(sc, (-0.28, 0.44, 0.44), (-0.02, 0.14, 0.52), 72, p2)
render_cam(sc, (0.04, 0.36, 0.24), (-0.02, 0.14, 0.54), 68, p3)

# Render Panel 4 from Patched t=2.4833s with IDENTICAL macro side camera
sc2, ctr2 = build_pose_scene(patch_json, highlight_hit_tris=None)
p4 = (tmp_dir / "p4_patched_macro.png").resolve()
render_cam(sc2, (-0.28, 0.44, 0.44), (-0.02, 0.14, 0.52), 72, p4)

print("PANELS_OK", p1, p2, p3, p4)
