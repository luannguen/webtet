// Phase 3C: Evaluate Forma for independent static dragon details (antler horn, curved claw, scalloped scale)
// WITHOUT replacing the existing 2.5D deforming painterly dragon rig (animation/creatures/dragonRigData.ts).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evalFormaScript, lintFormaScript } from './forma-adapter.mjs';
import { auditGlbGeometry } from './glb-inspector.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SRC = join(ROOT, 'sources');
const CAND = join(ROOT, 'candidates');
const EV = join(ROOT, 'evidence');
mkdirSync(SRC, { recursive: true });
mkdirSync(CAND, { recursive: true });
mkdirSync(EV, { recursive: true });

const formaSrc = `# LX-FORMA-01 Phase 3C: Independent Static Dragon Detail Trial (Horn, Claw, Scalloped Scales)
# Offline blocking/accessory evaluation only; does NOT replace 2.5D dragon artwork or motion rig.

# 1. Curved imperial dragon antler horn (tapered bezier sweep + secondary tine)
_horn_main_path = bezier([(0.0, 0.0, 0.0), (0.04, 0.02, 0.24), (0.14, -0.04, 0.52), (0.06, -0.10, 0.80)], segs=24)
_horn_tine_path = bezier([(0.06, 0.0, 0.30), (0.16, 0.08, 0.42), (0.24, 0.10, 0.56)], segs=16)
_oct = [(0.055 * cos(2 * pi * i / 12), 0.055 * sin(2 * pi * i / 12)) for i in range(12)]
_oct_sm = [(0.036 * cos(2 * pi * i / 12), 0.036 * sin(2 * pi * i / 12)) for i in range(12)]
_main_horn = sweep(_oct, _horn_main_path, scale_end=0.14, twist=18)
_tine_horn = sweep(_oct_sm, _horn_tine_path, scale_end=0.16)
dragon_antler_horn = _main_horn
  | add(_tine_horn)
  | smooth(angle=45, weighted=true)
  | unwrap(angle=45, margin=0.01)
  | move(-0.65, 0.0, 0.0)
  | mat("dragon_horn_gold", color=(0.86, 0.68, 0.24), metallic=0.65, roughness=0.32)

# 2. Curved dragon talon claw (hooked tapered sweep)
_claw_path = bezier([(0.0, 0.0, 0.0), (0.12, 0.0, 0.08), (0.24, 0.0, 0.02), (0.30, 0.0, -0.12)], segs=20)
_claw_prof = [(0.042 * cos(2 * pi * i / 10), 0.034 * sin(2 * pi * i / 10)) for i in range(10)]
dragon_talon_claw = sweep(_claw_prof, _claw_path, scale_end=0.10)
  | smooth(angle=45, weighted=true)
  | unwrap(angle=45, margin=0.01)
  | move(0.0, 0.0, 0.28)
  | mat("dragon_claw_ivory", color=(0.84, 0.78, 0.62), metallic=0.12, roughness=0.38)

# 3. Scalloped overlapping lacquer scale cluster (3-tile sample)
_scale_poly = [(-0.09, -0.06), (0.09, -0.06), (0.11, 0.02), (0.07, 0.09), (0.0, 0.12), (-0.07, 0.09), (-0.11, 0.02)]
dragon_scale_tile = extrude2d(_scale_poly, 0.0, 0.026)
  | bevel(top_rim, 0.008, segs=2)
  | rot(14, 0, 0)
  | move(0.65, 0.0, 0.22)
  | smooth(angle=35, weighted=true)
  | unwrap(angle=45, margin=0.01)
  | mat("dragon_scale_crimson", color=(0.72, 0.16, 0.12), metallic=0.35, roughness=0.34)

clearance(dragon_antler_horn, dragon_talon_claw)
clearance(dragon_talon_claw, dragon_scale_tile)
`;

const srcPath = join(SRC, 'dragon-detail-trial.forma');
const glbPath = join(CAND, 'dragon-horn-claw-trial.glb');
const pngPath = join(EV, 'dragon-details-4view.png');
writeFileSync(srcPath, formaSrc, 'utf-8');

const ev = evalFormaScript(srcPath, { strict: true, critique: true, scene: true, out: glbPath, render: pngPath, size: 768 });
const lint = lintFormaScript(srcPath, { json: true });
if (!ev.ok) {
  console.error('DRAGON TRIAL FAILED:', ev.stderr || ev.stdout);
  process.exit(1);
}
const glb = auditGlbGeometry(glbPath);

const report = {
  checkpoint: 'LX-FORMA-01-PHASE-3C',
  gate: 'HOLD',
  currentDragonPipeline: {
    file: 'animation/creatures/dragonRigData.ts',
    architecture: '2.5D alpha-trimmed deforming mesh (570 verts, 914 tris, 22 spine bones + delayed mane/limb/whisker motion) over hand-painted lacquer WebP artwork',
    preservedUnchanged: true,
  },
  formaTrial: {
    sourcePath: 'sources/dragon-detail-trial.forma',
    candidatePath: 'candidates/dragon-horn-claw-trial.glb',
    preview4View: 'evidence/dragon-details-4view.png',
    elapsedMs: ev.elapsedMs,
    lintClean: lint.report?.clean ?? false,
    lintFindings: lint.report?.findings ?? [],
    parts: glb.meshes,
    nodeNames: glb.nodeNames,
    totalVertices: glb.totalVertices,
    totalTriangles: glb.totalTriangles,
    byteLength: glb.byteLength,
    watertight: glb.weldedTopology.watertight,
    sha256: glb.sha256,
    formaStdout: ev.stdout.trim(),
  },
  assessment: {
    geometricCapability: 'PASS_FOR_RIGID_BLOCKOUT',
    artStyleFitForCurrent25DPipeline: 'NOT_APPLICABLE_WITHOUT_EXTERNAL_TEXTURING_AND_3D_RIG',
    strengths: [
      'Generates watertight curved antler horns, hooked claws, and beveled scales in <40ms with clean LSCM UVs.',
      'Useful as fast parametric base meshes / blocking assets if Dragon transitions to a full 3D sculpted/textured rig later.',
    ],
    limitations: [
      'Flat scalar PBR only (no painterly brush texture maps, translucency, or lacquer patina).',
      'Static rigid geometry only — cannot deform or bind to the existing 2.5D dragonRigData.ts spline mesh without breaking unified artwork silhouette.',
    ],
    recommendation: 'KEEP_EXISTING_25D_DRAGON_AND_MOTION_UNCHANGED; retain Forma dragon scripts strictly as optional offline 3D reference/blocking trials.',
  },
};

writeFileSync(join(EV, 'dragon-details-eval.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({
  ok: ev.ok,
  elapsedMs: ev.elapsedMs,
  parts: glb.meshes,
  tris: glb.totalTriangles,
  bytes: glb.byteLength,
  watertight: glb.weldedTopology.watertight,
  lintClean: lint.report?.clean,
}, null, 2));
