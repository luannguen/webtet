// Phase 3B: Disposable copy GLB roundtrip audit through native Forma + static perch fixture trial.
// NEVER replaces or alters the canonical phoenix GLB.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evalFormaScript, lintFormaScript } from './forma-adapter.mjs';
import { parseGlb, auditGlbGeometry } from './glb-inspector.mjs';
import { prepare, audit } from '../../phoenix-full-motion-265/full-motion.mjs';
import { reliefPoint, modelToWorld } from '../../phoenix-roof-registration-265/roof-registration.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const PREP = resolve(ROOT, '..');
const SRC = join(ROOT, 'sources');
const CAND = join(ROOT, 'candidates');
const EV = join(ROOT, 'evidence');
const TMP = join(ROOT, '.tmp-phoenix-rt');
mkdirSync(SRC, { recursive: true });
mkdirSync(CAND, { recursive: true });
mkdirSync(EV, { recursive: true });
mkdirSync(TMP, { recursive: true });

const origGlbPath = join(PREP, 'phoenix-junction-correction-266/phoenix-junction-corrected-266.glb');
const restPath = join(PREP, 'phoenix-legs-265/rest-joints.json');
const fitPath = join(PREP, 'phoenix-ankle-clearance-265/fit.json');

function summarizeGltfRich(glbPath) {
  const raw = parseGlb(glbPath);
  const geom = auditGlbGeometry(glbPath);
  const j = raw.json;
  const invBindCount = (j.skins || []).filter((s) => s.inverseBindMatrices !== undefined).length;
  const alphaModes = [...new Set((j.materials || []).map((m) => m.alphaMode || 'OPAQUE'))];
  const doubleSidedCount = (j.materials || []).filter((m) => m.doubleSided).length;
  const texRefMats = (j.materials || []).filter(
    (m) => m.pbrMetallicRoughness?.baseColorTexture || m.normalTexture || m.pbrMetallicRoughness?.metallicRoughnessTexture
  ).length;
  const totalAnimChannels = (j.animations || []).reduce((s, a) => s + (a.channels || []).length, 0);
  const totalAnimSamplers = (j.animations || []).reduce((s, a) => s + (a.samplers || []).length, 0);
  return {
    byteLength: raw.byteLength,
    sha256: raw.sha256,
    generator: geom.generator,
    nodes: geom.nodes,
    meshes: geom.meshes,
    primitives: geom.primitives,
    totalVertices: geom.totalVertices,
    totalTriangles: geom.totalTriangles,
    bboxMin: geom.bboxMin,
    bboxMax: geom.bboxMax,
    bboxSize: geom.size,
    skins: geom.skins,
    skinJointCounts: geom.skinJointCounts,
    inverseBindMatricesAccessors: invBindCount,
    attributesPresent: geom.attributesPresent,
    animationsCount: geom.animations.length,
    animationNames: geom.animations.map((a) => a.name),
    totalAnimChannels,
    totalAnimSamplers,
    materialsCount: geom.materials.length,
    materialsWithTextureRefs: texRefMats,
    texturesCount: geom.textures,
    imagesCount: geom.images,
    alphaModes,
    doubleSidedMaterials: doubleSidedCount,
    uvBounds: geom.uvBounds,
  };
}

try {
  const copyGlb = join(TMP, 'phoenix-disposable-copy.glb');
  copyFileSync(origGlbPath, copyGlb);

  const loadScriptPath = join(TMP, 'roundtrip.forma');
  const posixCopy = copyGlb.replace(/\\/g, '/');
  writeFileSync(loadScriptPath, `# Disposable roundtrip audit\nphx = load("${posixCopy}")\n`, 'utf-8');

  const rtStrictGlb = join(TMP, 'phoenix-rt-strict.glb');
  const rtStrict = evalFormaScript(loadScriptPath, { strict: true, out: rtStrictGlb });

  const rtNonStrictGlb = join(TMP, 'phoenix-rt-nonstrict.glb');
  const rtNonStrict = evalFormaScript(loadScriptPath, { strict: false, out: rtNonStrictGlb });

  const before = summarizeGltfRich(copyGlb);
  const after = rtNonStrict.ok ? summarizeGltfRich(rtNonStrictGlb) : null;

  const losses = [];
  if (after) {
    if (before.skins !== after.skins) losses.push(`skins: ${before.skins} -> ${after.skins}`);
    if (before.inverseBindMatricesAccessors !== after.inverseBindMatricesAccessors)
      losses.push(`inverseBindMatrices: ${before.inverseBindMatricesAccessors} -> ${after.inverseBindMatricesAccessors}`);
    if (before.attributesPresent.JOINTS_0 && !after.attributesPresent.JOINTS_0) losses.push('JOINTS_0: lost');
    if (before.attributesPresent.WEIGHTS_0 && !after.attributesPresent.WEIGHTS_0) losses.push('WEIGHTS_0: lost');
    if (before.animationsCount !== after.animationsCount)
      losses.push(`animations: ${before.animationsCount} (${before.totalAnimChannels} channels) -> ${after.animationsCount}`);
    if (before.texturesCount !== after.texturesCount) losses.push(`textures: ${before.texturesCount} -> ${after.texturesCount}`);
    if (before.imagesCount !== after.imagesCount) losses.push(`images: ${before.imagesCount} -> ${after.imagesCount}`);
    if (before.materialsWithTextureRefs !== after.materialsWithTextureRefs)
      losses.push(`texturedMaterials: ${before.materialsWithTextureRefs} -> ${after.materialsWithTextureRefs}`);
    if (before.doubleSidedMaterials !== after.doubleSidedMaterials)
      losses.push(`doubleSidedMaterials: ${before.doubleSidedMaterials} -> ${after.doubleSidedMaterials}`);
    if (before.nodes !== after.nodes) losses.push(`nodeHierarchy: ${before.nodes} nodes -> ${after.nodes} node (flattened)`);
    if (
      before.uvBounds && after.uvBounds &&
      (Math.abs(before.uvBounds.maxU - after.uvBounds.maxU) > 0.05 || Math.abs(before.uvBounds.minU - after.uvBounds.minU) > 0.05)
    ) {
      losses.push(`TEXCOORD_0: overwritten by triplanar UVs ([${before.uvBounds.minU.toFixed(3)}..${before.uvBounds.maxU.toFixed(3)}] -> [${after.uvBounds.minU.toFixed(3)}..${after.uvBounds.maxU.toFixed(3)}])`);
    }
    if (before.totalVertices !== after.totalVertices || before.totalTriangles !== after.totalTriangles) {
      losses.push(`meshTopology: V=${before.totalVertices},T=${before.totalTriangles} -> V=${after.totalVertices},T=${after.totalTriangles} (welded/repacked)`);
    }
  }

  // Static offline perch collision fixture: 8 measured talon contact pads at t=0 + perch cradle reference
  const rest = JSON.parse(readFileSync(restPath, 'utf-8'));
  const fit = JSON.parse(readFileSync(fitPath, 'utf-8'));
  const glbBytes = readFileSync(origGlbPath);
  const perchWorld = reliefPoint(fit, ...fit.perchPixel);
  const { g, read } = prepare(glbBytes, rest);
  const legNode = g.nodes.find((n) => n.name === 'PhoenixLegs_Candidate');
  const legMesh = g.meshes[legNode.mesh];
  const legSkin = g.skins[legNode.skin];
  const talonPrim = legMesh.primitives[1];
  const J = read(talonPrim.attributes.JOINTS_0);
  const talonIds = [...new Set(read(talonPrim.indices).flat())];
  const byToe = new Map();
  talonIds.forEach((id, localIdx) => {
    const bname = g.nodes[legSkin.joints[J[id][0]]].name;
    if (!byToe.has(bname)) byToe.set(bname, []);
    byToe.get(bname).push(localIdx);
  });

  const toeAnchorsRel = {};
  audit(glbBytes, rest, {
    keyStride: 1920,
    timeRange: [0, 0.01],
    onPose(_t, groups) {
      const pts = groups.find((x) => x.name === legMesh.name + ':1').points;
      for (const [toe, idxs] of byToe) {
        // Lowest-Y vertex of each talon at t=0 (contact tip relative to perchWorld)
        let lowest = null;
        for (const i of idxs) {
          const wp = modelToWorld(fit, pts[i]);
          const rel = wp.map((v, k) => v - perchWorld[k]);
          if (!lowest || rel[1] < lowest[1]) lowest = rel;
        }
        toeAnchorsRel[toe] = lowest;
      }
    },
  });

  const fmt = (n) => Number(n.toFixed(5));
  const padLines = Object.entries(toeAnchorsRel).map(([toe, rel]) => {
    const safe = toe.replace('.', '_').toLowerCase();
    // Forma Z-up: (relX, -relZ, relY)
    return `pad_${safe} = cyl(0.006, 0.006, segs=16, at=(${fmt(rel[0])}, ${fmt(-rel[2])}, ${fmt(rel[1] + 0.004)})) | mat("talon_pad_${safe.endsWith('r') ? 'r' : 'l'}", color=(${safe.endsWith('r') ? '0.88, 0.30, 0.18' : '0.20, 0.62, 0.86'}), metallic=0.2, roughness=0.4)`;
  });

  const fixtureSource = [
    '# LX-FORMA-01 Phase 3B: Static Phoenix Perch Talon Reference Fixture (t=0 measured tips, local origin=perchWorld)',
    '# Diagnostic fixture only; never replaces rigged/animated phoenix GLB.',
    'perch_cradle = box(0.65, 0.48, 0.05, at=(0, 0, -0.125)) | bevel(top_rim, 0.010, segs=1) | mat("cradle_ref", color=(0.52, 0.46, 0.40), metallic=0.1, roughness=0.7)',
    ...padLines,
    'clearance(perch_cradle, pad_toe4_r)',
    'clearance(perch_cradle, pad_toe4_l)',
    '',
  ].join('\n');

  const fixSrcPath = join(SRC, 'phoenix-static-fixture.forma');
  const fixGlbPath = join(CAND, 'phoenix-perch-collision-fixture.glb');
  writeFileSync(fixSrcPath, fixtureSource, 'utf-8');
  const fixEval = evalFormaScript(fixSrcPath, { strict: true, scene: true, out: fixGlbPath });
  const fixLint = lintFormaScript(fixSrcPath, { json: true });
  const fixAudit = fixEval.ok ? auditGlbGeometry(fixGlbPath) : null;

  const diffReport = {
    checkpoint: 'LX-FORMA-01-PHASE-3B',
    gate: 'HOLD',
    verdict: 'RIG_ROUNDTRIP_UNSUPPORTED_KEEP_CANONICAL_GLB',
    canonicalGlbPreserved: true,
    canonicalInputPath: 'phoenix-junction-correction-266/phoenix-junction-corrected-266.glb',
    strictImportResult: {
      ok: rtStrict.ok,
      exitCode: rtStrict.exitCode,
      elapsedMs: rtStrict.elapsedMs,
      stderr: rtStrict.stderr.trim(),
      stdoutHead: rtStrict.stdout.trim().split('\n').slice(0, 6),
    },
    nonStrictImportResult: {
      ok: rtNonStrict.ok,
      exitCode: rtNonStrict.exitCode,
      elapsedMs: rtNonStrict.elapsedMs,
      stderr: rtNonStrict.stderr.trim(),
      stdoutHead: rtNonStrict.stdout.trim().split('\n').slice(0, 6),
    },
    before,
    after,
    dataLosses: losses,
    staticFixtureTrial: {
      sourcePath: 'sources/phoenix-static-fixture.forma',
      candidatePath: 'candidates/phoenix-perch-collision-fixture.glb',
      ok: fixEval.ok,
      elapsedMs: fixEval.elapsedMs,
      lintClean: fixLint.report?.clean ?? null,
      lintFindings: fixLint.report?.findings ?? null,
      parts: fixAudit?.meshes ?? 0,
      triangles: fixAudit?.totalTriangles ?? 0,
      watertight: fixAudit?.weldedTopology.watertight ?? false,
      measuredTalonTipsT0RelPerch: toeAnchorsRel,
      formaStdout: fixEval.stdout.trim(),
    },
  };

  writeFileSync(join(EV, 'phoenix-roundtrip-diff.json'), JSON.stringify(diffReport, null, 2) + '\n');
  console.log(JSON.stringify({
    verdict: diffReport.verdict,
    strictExit: rtStrict.exitCode,
    nonStrictExit: rtNonStrict.exitCode,
    lossCount: losses.length,
    losses,
    fixtureOk: fixEval.ok,
    fixtureWatertight: fixAudit?.weldedTopology.watertight,
  }, null, 2));
} finally {
  rmSync(TMP, { recursive: true, force: true });
}
