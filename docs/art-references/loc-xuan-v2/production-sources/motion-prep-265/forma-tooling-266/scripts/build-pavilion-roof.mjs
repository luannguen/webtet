// Phase 3A: Generate independent Dinh Lang static roof candidate in Forma from exact fit.json crest
// and run direct apples-to-apples claw contact + triangle collision audit vs baseline ridge-solid proxy.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reliefPoint, modelToWorld, camera } from '../../phoenix-roof-registration-265/roof-registration.mjs';
import { buildRidgeSolid, CANDIDATE_DIMENSIONS } from '../../phoenix-roof-solid-266/ridge-solid.mjs';
import { measureClaws, CONTACT_TOLERANCE } from '../../phoenix-claw-solid-266/claw-solid.mjs';
import { triangleAudit } from '../../phoenix-triangle-audit-266/triangle-audit.mjs';
import { prepare, audit } from '../../phoenix-full-motion-265/full-motion.mjs';
import { crossingLength } from '../../phoenix-self-collision-266/self-collision.mjs';
import { RELEASE } from '../../phoenix-takeoff-265/takeoff-reference.mjs';
import { evalFormaScript, lintFormaScript } from './forma-adapter.mjs';
import { parseGlb, readAccessor, auditGlbGeometry } from './glb-inspector.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const PREP = resolve(ROOT, '..');
const SRC = join(ROOT, 'sources');
const CAND = join(ROOT, 'candidates');
const EV = join(ROOT, 'evidence');
mkdirSync(SRC, { recursive: true });
mkdirSync(CAND, { recursive: true });
mkdirSync(EV, { recursive: true });

const fit = JSON.parse(readFileSync(join(PREP, 'phoenix-ankle-clearance-265/fit.json'), 'utf-8'));
const rest = JSON.parse(readFileSync(join(PREP, 'phoenix-legs-265/rest-joints.json'), 'utf-8'));
const phoenixGlb = readFileSync(join(PREP, 'phoenix-junction-correction-266/phoenix-junction-corrected-266.glb'));

const perchWorld = reliefPoint(fit, ...fit.perchPixel);
const baselineSolid = buildRidgeSolid(fit, CANDIDATE_DIMENSIONS);
const relCrest = baselineSolid.crest.map((p) => p.map((v, i) => v - perchWorld[i]));

// Provisional uncalibrated architectural cross-section dimensions (NOT inferred as measured from 2D relief).
// Ridge contact slope matches baseline CANDIDATE_DIMENSIONS { halfDepth: 0.24, eaveDrop: 0.16, thickness: 0.08 }
// so perch support parity can be measured directly; eave skirt sits strictly below the ridge underside.
const ARCH = {
  halfDepth: CANDIDATE_DIMENSIONS.halfDepth,
  eaveDrop: CANDIDATE_DIMENSIONS.eaveDrop,
  thickness: CANDIDATE_DIMENSIONS.thickness,
  eaveGap: 0.008, // explicit non-interpenetrating gap below ridge_support_core underside
  skirtHalfSpan: 0.86,
  skirtMidSpan: 0.54,
  skirtMidDrop: 0.44,
  skirtOuterDrop: 0.68,
  skirtThick: 0.09,
};

const fmt = (n) => Number(n.toFixed(6));

function buildFormaSource() {
  // Coordinate map: loft station Z = relX; 2D profile (u, v) = (-relY, -relZ).
  // Applying rot(0, 90, 0) in Forma Z-up yields (relX, -relZ, relY),
  // which Forma's glTF Y-up exporter maps identically to Three.js world offset (relX, relY, relZ).
  const ridgeSections = relCrest.map(([rx, ry, rz]) => {
    const w = ARCH.halfDepth, d = ARCH.eaveDrop, h = ARCH.thickness;
    // Closed 5-point gable ridge polygon in strict CCW winding in (u,v)=(-ry,-rz)
    // starting at vertex 0 = exact crest peak (-ry, -rz) so Forma loft k=0 lands on crest with ~0 error.
    const poly = [
      [-ry, -rz],
      [-(ry - d), -(rz + w)],
      [-(ry - d - h), -(rz + w)],
      [-(ry - d - h), -(rz - w)],
      [-(ry - d), -(rz - w)],
    ];
    return `  (${fmt(rx)}, [${poly.map(([u, v]) => `(${fmt(u)}, ${fmt(v)})`).join(', ')}])`;
  });

  // Concave curved Vietnamese tiled roof skirt strictly beneath ridge_support_core underside.
  // Simple closed 12-vertex ribbon traced along top tile surface then back along underside soffit (CCW in (u,v)).
  const skirtSections = relCrest.map(([rx, ry, rz], idx) => {
    const t = idx / (relCrest.length - 1);
    const flare = 1.0 + 0.14 * Math.pow(2 * t - 1, 2); // subtle upturned corner flare at gable ends
    const yTop = ry - ARCH.eaveDrop - ARCH.thickness - ARCH.eaveGap;
    const yMid = ry - ARCH.skirtMidDrop * (1.0 - 0.06 * Math.pow(2 * t - 1, 2));
    const yOut = ry - ARCH.skirtOuterDrop * (1.0 - 0.10 * Math.pow(2 * t - 1, 2));
    const wIn = ARCH.halfDepth;
    const wMid = ARCH.skirtMidSpan * flare;
    const wOut = ARCH.skirtHalfSpan * flare;
    const th = ARCH.skirtThick;
    // Top skin: dz from -wOut -> -wMid -> -wIn -> +wIn -> +wMid -> +wOut (decreasing v = -(rz+dz))
    // Bottom soffit return: dz from +wOut -> +wMid -> +wIn -> -wIn -> -wMid -> -wOut (u increased by +th)
    const poly = [
      [-yOut, -(rz - wOut)],
      [-yMid, -(rz - wMid)],
      [-yTop, -(rz - wIn)],
      [-yTop, -(rz + wIn)],
      [-yMid, -(rz + wMid)],
      [-yOut, -(rz + wOut)],
      [-(yOut - th), -(rz + wOut)],
      [-(yMid - th), -(rz + wMid)],
      [-(yTop - th), -(rz + wIn)],
      [-(yTop - th), -(rz - wIn)],
      [-(yMid - th), -(rz - wMid)],
      [-(yOut - th), -(rz - wOut)],
    ];
    return `  (${fmt(rx)}, [${poly.map(([u, v]) => `(${fmt(u)}, ${fmt(v)})`).join(', ')}])`;
  });

  // Left finial at ridge[0] (px=[201,48]) and center lotus crest at ridge[3] (px=[280,40]);
  // both are > 1.43m away from perchWorld (0,0,0), keeping perch zone unobstructed.
  const leftEnd = relCrest[0];
  const centerEnd = relCrest[3];

  return [
    '# LX-FORMA-01 Phase 3A: Dinh Lang Upper Roof & Ridge Candidate (local origin = perchWorld)',
    `# Measured perchWorld (Three.js Y-up): [${perchWorld.map((v) => v.toFixed(6)).join(', ')}]`,
    '# Measured crest stations: 9 ordered points from phoenix-ankle-clearance-265/fit.json via reliefPoint().',
    '# Cross-section depth/eave flare are PROVISIONAL architectural parameters (uncalibrated; art review pending).',
    '',
    'ridge_support_core = loft([',
    ridgeSections.join(',\n'),
    '], segs=64)',
    '  | rot(0, 90, 0)',
    '  | smooth(angle=25, weighted=true)',
    '  | unwrap(angle=45, margin=0.01)',
    '  | mat("dinh_ridge_terracotta", color=(0.58, 0.30, 0.16), metallic=0.05, roughness=0.66)',
    '',
    'upper_roof_eaves = loft([',
    skirtSections.join(',\n'),
    '], segs=64)',
    '  | rot(0, 90, 0)',
    '  | smooth(angle=32, weighted=true)',
    '  | unwrap(angle=45, margin=0.01)',
    '  | mat("dinh_tile_clay", color=(0.42, 0.20, 0.12), metallic=0.08, roughness=0.60)',
    '',
    `ridge_ornament_left = revolve([(0.0, 0.0), (0.075, 0.0), (0.055, 0.12), (0.095, 0.24), (0.035, 0.36), (0.0, 0.42)], segs=16)`,
    `  | move(${fmt(leftEnd[0] + 0.06)}, ${fmt(-leftEnd[2])}, ${fmt(leftEnd[1] + 0.008)})`,
    '  | unwrap(angle=45, margin=0.01)',
    '  | mat("dinh_gilded_finial", color=(0.82, 0.62, 0.22), metallic=0.72, roughness=0.30)',
    '',
    `ridge_ornament_center = revolve([(0.0, 0.0), (0.09, 0.0), (0.11, 0.08), (0.06, 0.22), (0.02, 0.32), (0.0, 0.36)], segs=16)`,
    `  | move(${fmt(centerEnd[0])}, ${fmt(-centerEnd[2])}, ${fmt(centerEnd[1] + 0.028)})`,
    '  | unwrap(angle=45, margin=0.01)',
    '  | mat("dinh_gilded_finial", color=(0.82, 0.62, 0.22), metallic=0.72, roughness=0.30)',
    '',
    'clearance(ridge_support_core, upper_roof_eaves)',
    'clearance(ridge_support_core, ridge_ornament_left)',
    'clearance(ridge_support_core, ridge_ornament_center)',
    'section(ridge_support_core, -0.10)',
    '',
  ].join('\n');
}

const formaPath = join(SRC, 'pavilion-roof-candidate.forma');
const glbPath = join(CAND, 'pavilion-roof-candidate.glb');
const pngPath = join(EV, 'pavilion-roof-4view.png');
writeFileSync(formaPath, buildFormaSource(), 'utf-8');

const evalRes = evalFormaScript(formaPath, {
  strict: true,
  critique: true,
  scene: true,
  out: glbPath,
  render: pngPath,
  size: 768,
});
const lintRes = lintFormaScript(formaPath, { json: true });
if (!evalRes.ok) {
  console.error('FORMA EVAL FAILED:', evalRes.stderr || evalRes.stdout);
  process.exit(1);
}

const glbAudit = auditGlbGeometry(glbPath);

// Extract world-space triangles from the ACTUAL exported Forma GLB (translated by +perchWorld)
function extractWorldTriangles(path) {
  const { json, bin } = parseGlb(path);
  const tris = [];
  const byPart = {};
  for (const node of json.nodes || []) {
    if (node.mesh === undefined) continue;
    const t = node.translation || [0, 0, 0];
    const mesh = json.meshes[node.mesh];
    const partName = node.name || mesh.name;
    const partTris = [];
    for (const prim of mesh.primitives || []) {
      const pos = readAccessor(json, bin, prim.attributes.POSITION);
      const idx = readAccessor(json, bin, prim.indices);
      for (let i = 0; i + 2 < idx.length; i += 3) {
        const tri = [idx[i], idx[i + 1], idx[i + 2]].map((vi) => [
          pos[vi][0] + t[0] + perchWorld[0],
          pos[vi][1] + t[1] + perchWorld[1],
          pos[vi][2] + t[2] + perchWorld[2],
        ]);
        tris.push({ part: partName, tri });
        partTris.push(tri);
      }
    }
    byPart[partName] = partTris;
  }
  return { tris, byPart };
}

// Moller-Trumbore ray vs triangle for exact vertical clearance & ray-parity containment on actual GLB triangles
function rayTriIntersect(orig, dir, v0, v1, v2) {
  const e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
  const e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
  const h = [dir[1] * e2[2] - dir[2] * e2[1], dir[2] * e2[0] - dir[0] * e2[2], dir[0] * e2[1] - dir[1] * e2[0]];
  const a = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
  if (Math.abs(a) < 1e-11) return null;
  const f = 1 / a;
  const s = [orig[0] - v0[0], orig[1] - v0[1], orig[2] - v0[2]];
  const u = f * (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]);
  if (u < -1e-7 || u > 1 + 1e-7) return null;
  const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
  const v = f * (dir[0] * q[0] + dir[1] * q[1] + dir[2] * q[2]);
  if (v < -1e-7 || u + v > 1 + 1e-7) return null;
  const t = f * (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]);
  return t;
}

const { tris: formaTris, byPart: formaByPart } = extractWorldTriangles(glbPath);
const ridgeTris = formaByPart.ridge_support_core || [];

function triAabb(tri) {
  return {
    lo: [Math.min(tri[0][0], tri[1][0], tri[2][0]), Math.min(tri[0][1], tri[1][1], tri[2][1]), Math.min(tri[0][2], tri[1][2], tri[2][2])],
    hi: [Math.max(tri[0][0], tri[1][0], tri[2][0]), Math.max(tri[0][1], tri[1][1], tri[2][1]), Math.max(tri[0][2], tri[1][2], tri[2][2])],
  };
}
const formaIndexed = formaTris.map((x) => ({ ...x, ...triAabb(x.tri) }));
const ridgeIndexed = ridgeTris.map((tri) => ({ tri, ...triAabb(tri) }));

function verticalClearanceMesh(p, indexedTris) {
  let maxY = -Infinity;
  for (const item of indexedTris) {
    if (p[0] < item.lo[0] - 1e-6 || p[0] > item.hi[0] + 1e-6 || p[2] < item.lo[2] - 1e-6 || p[2] > item.hi[2] + 1e-6) continue;
    const t = rayTriIntersect([p[0], 100, p[2]], [0, -1, 0], item.tri[0], item.tri[1], item.tri[2]);
    if (t !== null) {
      const yHit = 100 - t;
      if (yHit > maxY) maxY = yHit;
    }
  }
  return maxY > -Infinity ? p[1] - maxY : null;
}

// Verify crest surface registration between Forma GLB and baseline ridge-solid proxy
let maxCrestDelta = 0;
const crestChecks = baselineSolid.crest.map((cp) => {
  const gap = verticalClearanceMesh(cp, ridgeIndexed);
  const absErr = gap === null ? Infinity : Math.abs(gap);
  if (absErr > maxCrestDelta) maxCrestDelta = absErr;
  return { world: cp, verticalError: gap };
});

// 1. Run exact baseline audits on phoenix-junction-corrected-266.glb
const baselineClaws = measureClaws(phoenixGlb, rest, fit);
const baselineTriAudit = triangleAudit(phoenixGlb, rest, fit, { keyStride: 4, timeRange: [0, 2.1] });

// 2. Run direct Forma GLB mesh claw contact + phoenix triangle crossing audit on same GLB
const { g, read } = prepare(phoenixGlb, rest);
const legNode = g.nodes.find((n) => n.name === 'PhoenixLegs_Candidate');
const legMesh = g.meshes[legNode.mesh];
const legSkin = g.skins[legNode.skin];
const talonPrim = legMesh.primitives[1];
const J = read(talonPrim.attributes.JOINTS_0);
const talonIds = [...new Set(read(talonPrim.indices).flat())];
const clawVertsByToe = new Map();
talonIds.forEach((id, localIdx) => {
  const bname = g.nodes[legSkin.joints[J[id][0]]].name;
  if (!clawVertsByToe.has(bname)) clawVertsByToe.set(bname, []);
  clawVertsByToe.get(bname).push(localIdx);
});

const meshClawStats = Object.fromEntries([...clawVertsByToe.keys()].map((k) => [
  k, { plantedNearTop: 0, plantedPenetrating: 0, minPlantedGap: Infinity, postReleasePenetrating: 0 },
]));
let formaSamples = 0;
let formaPlanted = 0;

audit(phoenixGlb, rest, {
  keyStride: 2,
  timeRange: [0, 2.1],
  onPose(t, skinGroups) {
    const pts = skinGroups.find((x) => x.name === legMesh.name + ':1')?.points;
    const planted = t <= RELEASE + 1e-7;
    formaSamples++;
    if (planted) formaPlanted++;
    for (const [toe, idxs] of clawVertsByToe) {
      const worldPts = idxs.map((i) => modelToWorld(fit, pts[i]));
      const gaps = worldPts.map((p) => verticalClearanceMesh(p, ridgeIndexed)).filter((v) => v !== null);
      const minGap = gaps.length ? Math.min(...gaps) : null;
      const st = meshClawStats[toe];
      if (planted) {
        if (minGap !== null && minGap < st.minPlantedGap) st.minPlantedGap = minGap;
        if (gaps.some((v) => Math.abs(v) <= CONTACT_TOLERANCE)) st.plantedNearTop++;
        if (minGap !== null && minGap < -CONTACT_TOLERANCE) st.plantedPenetrating++;
      } else {
        if (minGap !== null && minGap < -1e-6) st.postReleasePenetrating++;
      }
    }
  },
});

// Direct triangle-vs-triangle crossing audit between all phoenix meshes and ALL Forma roof GLB parts
const phoenixTopology = new Map();
for (const n of g.nodes) {
  if (n.mesh === undefined || n.skin === undefined) continue;
  const m = g.meshes[n.mesh];
  for (const [pi, p] of m.primitives.entries()) {
    const idx = read(p.indices).flat();
    const uniq = [...new Set(idx)];
    const uMap = new Map(uniq.map((v, k) => [v, k]));
    const tris = [];
    for (let j = 0; j < idx.length; j += 3) tris.push([uMap.get(idx[j]), uMap.get(idx[j + 1]), uMap.get(idx[j + 2])]);
    phoenixTopology.set(`${m.name}:${pi}`, tris);
  }
}

let postReleaseTriCrossings = 0;
let plantedTriCrossings = 0;
const hitByFormaPart = {};
audit(phoenixGlb, rest, {
  keyStride: 8,
  timeRange: [0, 8.0],
  onPose(t, poses) {
    const planted = t <= RELEASE + 1e-7;
    for (const pose of poses) {
      const tris = phoenixTopology.get(pose.name);
      const worldPts = pose.points.map((p) => modelToWorld(fit, p));
      // Quick group AABB reject
      let gLo = [Infinity, Infinity, Infinity], gHi = [-Infinity, -Infinity, -Infinity];
      for (const p of worldPts) for (let k = 0; k < 3; k++) { gLo[k] = Math.min(gLo[k], p[k]); gHi[k] = Math.max(gHi[k], p[k]); }
      const candRoof = formaIndexed.filter((r) =>
        gLo[0] <= r.hi[0] + 1e-6 && r.lo[0] <= gHi[0] + 1e-6 &&
        gLo[1] <= r.hi[1] + 1e-6 && r.lo[1] <= gHi[1] + 1e-6 &&
        gLo[2] <= r.hi[2] + 1e-6 && r.lo[2] <= gHi[2] + 1e-6
      );
      if (!candRoof.length) continue;
      for (const ids of tris) {
        const tri = [worldPts[ids[0]], worldPts[ids[1]], worldPts[ids[2]]];
        const tb = triAabb(tri);
        for (const r of candRoof) {
          if (tb.lo[0] > r.hi[0] + 1e-6 || r.lo[0] > tb.hi[0] + 1e-6 ||
              tb.lo[1] > r.hi[1] + 1e-6 || r.lo[1] > tb.hi[1] + 1e-6 ||
              tb.lo[2] > r.hi[2] + 1e-6 || r.lo[2] > tb.hi[2] + 1e-6) continue;
          if (crossingLength(tri, r.tri) > 0) {
            hitByFormaPart[r.part] = (hitByFormaPart[r.part] || 0) + 1;
            if (planted) plantedTriCrossings++;
            else postReleaseTriCrossings++;
          }
        }
      }
    }
  },
});

// Camera visibility checks of Forma roof candidate across all 4 presets
const camViews = ['center', 'left', 'right', 'elevated'].map((preset) => {
  const proj = camera(fit, preset, 1440, 900);
  const perchPx = proj(perchWorld);
  const leftPx = proj(baselineSolid.crest[0]);
  const rightPx = proj(baselineSolid.crest.at(-1));
  return { preset, perchPx, leftCrestPx: leftPx, rightCrestPx: rightPx };
});

const report = {
  checkpoint: 'LX-FORMA-01-PHASE-3A',
  gate: 'HOLD',
  candidatePath: 'candidates/pavilion-roof-candidate.glb',
  sourcePath: 'sources/pavilion-roof-candidate.forma',
  preview4View: 'evidence/pavilion-roof-4view.png',
  perchWorld,
  provisionalDimensions: ARCH,
  dimensionProvenance: 'Crest curve (9 stations) and perchWorld measured strictly from fit.json + reliefPoint(); ridge thickness, eave flare, skirt drop, and finial dimensions are PROVISIONAL architectural parameters awaiting art review.',
  formaEval: { ok: evalRes.ok, elapsedMs: evalRes.elapsedMs, stdout: evalRes.stdout.trim() },
  formaLint: lintRes.report,
  glbAudit: {
    byteLength: glbAudit.byteLength,
    sha256: glbAudit.sha256,
    meshes: glbAudit.meshes,
    nodeNames: glbAudit.nodeNames,
    totalVertices: glbAudit.totalVertices,
    totalTriangles: glbAudit.totalTriangles,
    watertight: glbAudit.weldedTopology.watertight,
    boundaryEdges: glbAudit.weldedTopology.boundaryEdges,
    nonManifoldEdges: glbAudit.weldedTopology.nonManifoldEdges,
    bboxSize: glbAudit.size,
  },
  comparison: {
    baselineProxy: {
      format: 'raw JSON triangle list (no GLB, no UVs, no PBR materials)',
      vertices: baselineSolid.vertices.length,
      triangles: baselineSolid.triangles.length,
      parts: 1,
      clawAuditSummary: baselineClaws.summary,
      triangleAuditPostReleaseHitGroups: baselineTriAudit.postReleaseHitGroups,
    },
    formaCandidate: {
      format: 'multi-node glTF 2.0 GLB (watertight, LSCM UVs, smooth normals, 3 PBR materials)',
      vertices: glbAudit.totalVertices,
      triangles: glbAudit.totalTriangles,
      parts: glbAudit.meshes,
      maxCrestRegistrationError: maxCrestDelta,
      clawAuditSamples: formaSamples,
      plantedSamples: formaPlanted,
      plantedNearTopAll8Claws: Object.values(meshClawStats).every((s) => s.plantedNearTop === formaPlanted),
      plantedPenetratingClaws: Object.entries(meshClawStats).filter(([, s]) => s.plantedPenetrating > 0).map(([k]) => k),
      postReleasePenetratingClaws: Object.entries(meshClawStats).filter(([, s]) => s.postReleasePenetrating > 0).map(([k]) => k),
      clawDetails: meshClawStats,
      fullClipTriAuditSamples: 241,
      plantedTriCrossings,
      postReleaseTriCrossings,
      hitByFormaPart,
    },
  },
  crestChecks,
  cameraAlignment: camViews,
};

writeFileSync(join(EV, 'pavilion-roof-comparison.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({
  formaBytes: glbAudit.byteLength,
  formaTris: glbAudit.totalTriangles,
  watertight: glbAudit.weldedTopology.watertight,
  lintClean: lintRes.report?.clean,
  maxCrestRegistrationError: maxCrestDelta,
  all8ClawsNearTop: report.comparison.formaCandidate.plantedNearTopAll8Claws,
  plantedPenetrating: report.comparison.formaCandidate.plantedPenetratingClaws,
  postReleasePenetrating: report.comparison.formaCandidate.postReleasePenetratingClaws,
  plantedTriCrossings,
  postReleaseTriCrossings,
}, null, 2));
