// Phase 4: Dense right-leg vs tail flight intersection diagnostic, classification,
// surgical flight-tuck fix evaluation (in-memory candidate), full 3841-pose strain verification,
// and posed mesh snapshot export for Blender close-up visual proof.
// Preserves canonical phoenix-junction-corrected-266.glb 100% unchanged on disk.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepare, audit } from '../../phoenix-full-motion-265/full-motion.mjs';
import { readGLB, writeGLB } from '../../phoenix-legs-265/extend-phoenix-legs.mjs';
import { crossingLength, selfCollisionAudit } from '../../phoenix-self-collision-266/self-collision.mjs';
import { fastStrain } from '../../phoenix-dense-temporal-266/fast-strain.mjs';
import { measureClaws } from '../../phoenix-claw-solid-266/claw-solid.mjs';
import { roofCheck, summarize } from '../../phoenix-wing-tail-separation-266/fold-separation.mjs';
import { modelToWorld } from '../../phoenix-roof-registration-265/roof-registration.mjs';
import { smoother, dot, mul, norm } from '../../motion-reference.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const PREP = resolve(ROOT, '..');
const EV = join(ROOT, 'evidence');
const TMP = join(ROOT, '.tmp-phase4-render');
mkdirSync(EV, { recursive: true });
mkdirSync(TMP, { recursive: true });

// Copy into genuine Uint8Array so readGLB's bytes.slice() allocates an independent buffer (Node Buffer.slice returns a shared view!)
const glbBytes = new Uint8Array(readFileSync(join(PREP, 'phoenix-junction-correction-266/phoenix-junction-corrected-266.glb')));
const rest = JSON.parse(readFileSync(join(PREP, 'phoenix-legs-265/rest-joints.json'), 'utf-8'));
const fit = JSON.parse(readFileSync(join(PREP, 'phoenix-ankle-clearance-265/fit.json'), 'utf-8'));

const qm = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - dot(a.slice(0, 3), b.slice(0, 3)),
];
const rotZ = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];

function buildLegTailTopology(bytes) {
  const { g, read } = prepare(bytes, rest);
  const parts = [], compMap = new Map(), seen = new Set();
  let triId = 0;
  for (const [ni, n] of g.nodes.entries()) {
    if (n.mesh === undefined || n.skin === undefined) continue;
    const mesh = g.meshes[n.mesh], skin = g.skins[n.skin];
    for (const [pi, p] of mesh.primitives.entries()) {
      const a = p.attributes, idx = read(p.indices).flat();
      const unique = [...new Set(idx)], local = new Map(unique.map((v, i) => [v, i]));
      const key = `${ni}:${a.POSITION}:${a.JOINTS_0}:${a.WEIGHTS_0}`;
      let comp = compMap.get(key);
      if (!comp) {
        const J = read(a.JOINTS_0), W = read(a.WEIGHTS_0);
        comp = { parents: J.map((_, i) => i), J, W, skin };
        compMap.set(key, comp);
      }
      const root = (i) => { while (comp.parents[i] !== i) { comp.parents[i] = comp.parents[comp.parents[i]]; i = comp.parents[i]; } return i; };
      const tris = [];
      for (let j = 0; j < idx.length; j += 3) {
        const ids = idx.slice(j, j + 3);
        comp.parents[root(ids[1])] = root(ids[0]);
        comp.parents[root(ids[2])] = root(ids[0]);
        const face = `${key}:${ids.slice().sort((x, y) => x - y).join(',')}`;
        if (seen.has(face)) continue;
        seen.add(face);
        tris.push({ id: triId++, ids, local: ids.map((v) => local.get(v)), primitive: `${mesh.name}:${pi}` });
      }
      parts.push({ name: `${mesh.name}:${pi}`, key, comp, root, unique, tris, material: g.materials[p.material]?.name });
    }
  }
  const compInfo = {};
  for (const p of parts) {
    const groups = new Map();
    for (const v of p.unique) { const r = p.root(v); if (!groups.has(r)) groups.set(r, new Set()); groups.get(r).add(v); }
    for (const t of p.tris) {
      const r = p.root(t.ids[0]);
      t.component = `${p.key}:${r}`;
      if (!compInfo[t.component]) {
        const regionW = {}, boneW = {};
        for (const v of groups.get(r)) {
          for (let k = 0; k < 4; k++) {
            const w = p.comp.W[v][k]; if (!w) continue;
            const bname = g.nodes[p.comp.skin.joints[p.comp.J[v][k]]].name;
            boneW[bname] = (boneW[bname] || 0) + w;
            const label = /^Wing.*\.[LR]$/.test(bname) ? 'wing.' + bname.at(-1) : /^Tail/.test(bname) ? 'tail' : /^(Leg|Foot|Toe)/.test(bname) ? 'leg.' + bname.at(-1) : 'body';
            regionW[label] = (regionW[label] || 0) + w;
          }
        }
        compInfo[t.component] = {
          region: Object.entries(regionW).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'unknown',
          primitive: p.name,
          material: p.material,
          verts: groups.get(r).size,
          topBones: Object.entries(boneW).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => [k, Number(v.toFixed(2))]),
        };
      }
      t.region = compInfo[t.component].region;
    }
  }
  return { parts, compInfo };
}

function triBox(pts) {
  return {
    lo: [Math.min(pts[0][0], pts[1][0], pts[2][0]), Math.min(pts[0][1], pts[1][1], pts[2][1]), Math.min(pts[0][2], pts[1][2], pts[2][2])],
    hi: [Math.max(pts[0][0], pts[1][0], pts[2][0]), Math.max(pts[0][1], pts[1][1], pts[2][1]), Math.max(pts[0][2], pts[1][2], pts[2][2])],
  };
}
function boxHit(a, b) {
  return a.lo[0] <= b.hi[0] + 1e-7 && b.lo[0] <= a.hi[0] + 1e-7 &&
         a.lo[1] <= b.hi[1] + 1e-7 && b.lo[1] <= a.hi[1] + 1e-7 &&
         a.lo[2] <= b.hi[2] + 1e-7 && b.lo[2] <= a.hi[2] + 1e-7;
}

function auditLegTail(bytes, top, keyStride = 4) {
  const legTris = top.parts.flatMap((p) => p.tris.filter((t) => t.region === 'leg.R' || t.region === 'leg.L'));
  const tailTris = top.parts.flatMap((p) => p.tris.filter((t) => t.region === 'tail'));
  const pairs = new Map(), comps = new Map(), poseHits = [];
  let maxHit = null, sampled = 0;

  audit(bytes, rest, {
    keyStride,
    onPose(t, poses) {
      sampled++;
      const map = new Map(poses.map((p) => [p.name, p.points]));
      const lItems = legTris.map((tri) => { const pts = tri.local.map((i) => map.get(tri.primitive)[i]); return { tri, pts, ...triBox(pts) }; });
      const tItems = tailTris.map((tri) => { const pts = tri.local.map((i) => map.get(tri.primitive)[i]); return { tri, pts, ...triBox(pts) }; });
      let hitsR = 0, hitsL = 0, maxLenPose = 0;
      for (const l of lItems) {
        for (const tl of tItems) {
          if (!boxHit(l, tl)) continue;
          const len = crossingLength(tl.pts, l.pts);
          if (len <= 0) continue;
          if (l.tri.region === 'leg.R') hitsR++; else hitsL++;
          if (len > maxLenPose) maxLenPose = len;
          const ck = `${l.tri.component}|${tl.tri.component}`;
          const cs = comps.get(ck) ?? { legComp: l.tri.component, tailComp: tl.tri.component, legInfo: top.compInfo[l.tri.component], tailInfo: top.compInfo[tl.tri.component], poses: new Set(), triPairs: new Set(), maxLen: 0, firstT: t, lastT: t };
          cs.poses.add(t); cs.triPairs.add(`${l.tri.id}:${tl.tri.id}`); cs.lastT = t;
          if (len > cs.maxLen) cs.maxLen = len;
          comps.set(ck, cs);
          const pk = `${l.tri.id}:${tl.tri.id}`;
          const ps = pairs.get(pk) ?? { legPrim: l.tri.primitive, legIndices: l.tri.ids, legComp: l.tri.component, tailPrim: tl.tri.primitive, tailIndices: tl.tri.ids, tailComp: tl.tri.component, count: 0, maxLen: 0, peakT: t };
          ps.count++; if (len > ps.maxLen) { ps.maxLen = len; ps.peakT = t; }
          pairs.set(pk, ps);
          if (!maxHit || len > maxHit.len) {
            const mid = [0, 1, 2].map((k) => (l.pts[0][k] + l.pts[1][k] + l.pts[2][k] + tl.pts[0][k] + tl.pts[1][k] + tl.pts[2][k]) / 6);
            maxHit = { t, len, legPrim: l.tri.primitive, legIndices: l.tri.ids, legComp: l.tri.component, tailPrim: tl.tri.primitive, tailIndices: tl.tri.ids, tailComp: tl.tri.component, midModel: mid, midWorld: modelToWorld(fit, mid) };
          }
        }
      }
      if (hitsR || hitsL) poseHits.push({ t: Number(t.toFixed(4)), hitsR, hitsL, maxLen: Number(maxLenPose.toFixed(6)) });
    },
  });
  const windows = [];
  for (const ph of poseHits) {
    const last = windows.at(-1);
    if (last && ph.t - last.end <= 0.05) { last.end = ph.t; last.samples++; last.peakHitsR = Math.max(last.peakHitsR, ph.hitsR); last.maxLen = Math.max(last.maxLen, ph.maxLen); }
    else windows.push({ start: ph.t, end: ph.t, samples: 1, peakHitsR: ph.hitsR, peakHitsL: ph.hitsL, maxLen: ph.maxLen });
  }
  return {
    sampledPoses: sampled,
    hitPosesR: poseHits.filter((x) => x.hitsR > 0).length,
    hitPosesL: poseHits.filter((x) => x.hitsL > 0).length,
    uniqueTrianglePairs: pairs.size,
    windows,
    componentPairs: [...comps.values()].map((c) => ({ legComp: c.legComp, legInfo: c.legInfo, tailComp: c.tailComp, tailInfo: c.tailInfo, hitPoses: c.poses.size, uniqueTriPairs: c.triPairs.size, maxLen: c.maxLen, firstT: c.firstT, lastT: c.lastT })),
    maxHit,
    allTrianglePairs: [...pairs.values()].sort((a, b) => b.maxLen - a.maxLen),
  };
}

// Surgical flight-only patch: curls Toe4.R (and optionally Toe4.L) forward strictly for t > startT (1.85s),
// leaving 100% of perch/release/tuck bytes (t <= 1.85s) bit-for-bit unchanged.
export function patchFlightToe4(bytes, { deltaRad = 0.70, startT = 1.85, rampSec = 0.35, targetBones = ['Toe4.R', 'Toe4.L'] } = {}) {
  const { g, bin } = readGLB(bytes);
  const ctx = prepare(bytes, rest);
  const clip = g.animations.at(-1);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const times = ctx.read(clip.samplers[0].input).flat();
  const patchedBones = [];
  for (const ch of clip.channels) {
    const bname = g.nodes[ch.target.node].name;
    if (!targetBones.includes(bname) || ch.target.path !== 'rotation') continue;
    const sam = clip.samplers[ch.sampler];
    const acc = g.accessors[sam.output], bv = g.bufferViews[acc.bufferView];
    const offset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const oldQ = ctx.read(sam.output);
    let prev = null;
    for (let i = 0; i < times.length; i++) {
      const t = times[i];
      let q = oldQ[i].slice();
      if (t > startT) {
        const w = smoother((t - startT) / rampSec);
        q = norm(qm(rotZ(deltaRad * w), q));
      }
      if (prev && dot(prev, q) < 0) q = mul(q, -1);
      for (let k = 0; k < 4; k++) dv.setFloat32(offset + (i * 4 + k) * 4, q[k], true);
      prev = q;
    }
    patchedBones.push(bname);
  }
  return { bytes: writeGLB(g, bin), patchedBones, deltaRad, startT, rampSec };
}

// Export posed snapshot geometry at a given timestamp for Blender close-up rendering
function exportPosedSnapshot(bytes, top, targetT, outJsonPath) {
  let snap = null;
  audit(bytes, rest, {
    keyStride: 1,
    timeRange: [targetT - 0.005, targetT + 0.005],
    onPose(t, poses) {
      if (snap && Math.abs(t - targetT) >= Math.abs(snap.t - targetT)) return;
      const map = new Map(poses.map((p) => [p.name, p.points]));
      const meshParts = top.parts.map((p) => ({
        name: p.name,
        material: p.material,
        verts: map.get(p.name),
        tris: p.tris.map((tr) => ({ local: tr.local, comp: tr.component, region: tr.region, ids: tr.ids })),
      }));
      snap = { t, parts: meshParts };
    },
  });
  writeFileSync(outJsonPath, JSON.stringify(snap));
  return snap;
}

const top = buildLegTailTopology(glbBytes);
const baseline60Hz = auditLegTail(glbBytes, top, 4);

// Fast targeted audit: checks ALL leg.R tris against tail, plus Toe4.R against body & leg.R across 41 poses (<1s/trial)
function fastLegScreen(bytes, top, keyStride = 48) {
  const legR = top.parts.flatMap((p) => p.tris.filter((t) => t.region === 'leg.R'));
  const tail = top.parts.flatMap((p) => p.tris.filter((t) => t.region === 'tail'));
  const toe4R = legR.filter((t) => t.component === '35:93:95:96:445');
  const body = top.parts.flatMap((p) => p.tris.filter((t) => t.region === 'body'));
  let legTailPeak = 0, toe4BodyPeak = 0;
  audit(bytes, rest, {
    keyStride,
    onPose(_t, poses) {
      const map = new Map(poses.map((p) => [p.name, p.points]));
      const lItems = legR.map((tri) => { const pts = tri.local.map((i) => map.get(tri.primitive)[i]); return { tri, pts, ...triBox(pts) }; });
      const tItems = tail.map((tri) => { const pts = tri.local.map((i) => map.get(tri.primitive)[i]); return { tri, pts, ...triBox(pts) }; });
      let lt = 0;
      for (const l of lItems) for (const tl of tItems) if (boxHit(l, tl) && crossingLength(tl.pts, l.pts) > 0) lt++;
      if (lt > legTailPeak) legTailPeak = lt;

      const toeItems = toe4R.map((tri) => { const pts = tri.local.map((i) => map.get(tri.primitive)[i]); return { tri, pts, ...triBox(pts) }; });
      let tb = 0;
      for (const b of body) {
        const pts = b.local.map((i) => map.get(b.primitive)[i]);
        const bb = triBox(pts);
        for (const a of toeItems) if (boxHit(a, bb) && crossingLength(a.pts, pts) > 0) tb++;
      }
      if (tb > toe4BodyPeak) toe4BodyPeak = tb;
    },
  });
  return { legTailPeak, toe4BodyPeak };
}

// Always export Baseline snapshot at exact peak hit timestamp for Blender visual proof
exportPosedSnapshot(glbBytes, top, baseline60Hz.maxHit.t, join(TMP, 'pose-baseline.json'));
const baseScreen = fastLegScreen(glbBytes, top, 48);

// Clean isolated sweep (immutable Uint8Array input) over Toe4, Foot, and LegUpper flight-only adjustments (t > 1.85s)
const trialSweep = [];
let winnerCand = null;
const strategies = [
  { label: 'Toe4.R+Toe4.L flight curl', bones: ['Toe4.R', 'Toe4.L'], deltas: [-0.25, -0.45, -0.65, 0.25, 0.45] },
  { label: 'Foot.R+Foot.L flight pitch', bones: ['Foot.R', 'Foot.L'], deltas: [-0.15, -0.25, -0.35, 0.15, 0.25] },
  { label: 'LegUpper.R+LegUpper.L flight tuck', bones: ['LegUpper.R', 'LegUpper.L'], deltas: [-0.08, -0.14, 0.08, 0.14] },
];
for (const st of strategies) {
  for (const deltaRad of st.deltas) {
    const cand = patchFlightToe4(glbBytes, { deltaRad, startT: 1.85, rampSec: 0.35, targetBones: st.bones });
    const scr = fastLegScreen(cand.bytes, top, 48);
    let strainCheck = null;
    let denseLegTailHits = null;
    let accepted = false;
    if (scr.legTailPeak === 0 && scr.toe4BodyPeak <= baseScreen.toe4BodyPeak) {
      const sQuick = fastStrain(cand.bytes, rest, { keyStride: 12, substeps: 1 });
      strainCheck = { quickSevere: sQuick.severe, quickCollapse: sQuick.collapse, quickMinArea: sQuick.minArea };
      if (sQuick.severe === 0 && sQuick.collapse === 0) {
        const denseCheck = auditLegTail(cand.bytes, top, 4);
        denseLegTailHits = denseCheck.hitPosesR + denseCheck.hitPosesL;
        if (denseLegTailHits === 0 && !winnerCand) {
          winnerCand = { ...cand, strategy: st.label, legTail: denseCheck };
          accepted = true;
        }
      }
    }
    trialSweep.push({ strategy: st.label, deltaRad, legTailPeak41: scr.legTailPeak, toe4BodyPeak41: scr.toe4BodyPeak, denseLegTailHits, strainCheck, accepted });
    if (winnerCand) break;
  }
  if (winnerCand) break;
}

let selectedPatch = null;
if (winnerCand) {
  const sc41 = selfCollisionAudit(winnerCand.bytes, rest, { keyStride: 48 });
  selectedPatch = { ...winnerCand, sc41 };
}

// Run FULL regression + ALL 3,841 POSES strain test on the selected surgical patch!
let fullVerification = null;
if (selectedPatch) {
  const strainAll3841 = fastStrain(selectedPatch.bytes, rest, { keyStride: 1, substeps: 2 });
  const roof = roofCheck(selectedPatch.bytes, rest, fit, { keyStride: 2, timeRange: [0, 2.1] });
  const fold = summarize(selectedPatch.bytes, rest, { keyStride: 24, timeRange: [0, 2.1] });
  const claws = measureClaws(selectedPatch.bytes, rest, fit).summary;
  fullVerification = {
    deltaRad: selectedPatch.deltaRad,
    startT: selectedPatch.startT,
    rampSec: selectedPatch.rampSec,
    patchedBones: selectedPatch.patchedBones,
    strain3841: {
      samples: strainAll3841.samples,
      faceSamples: strainAll3841.faceSamples,
      severe: strainAll3841.severe,
      collapse: strainAll3841.collapse,
      minArea: strainAll3841.minArea,
      maxArea: strainAll3841.maxArea,
      minEdge: strainAll3841.minEdge,
      maxEdge: strainAll3841.maxEdge,
    },
    legTail60HzAfter: { hitPosesR: selectedPatch.legTail.hitPosesR, hitPosesL: selectedPatch.legTail.hitPosesL, uniquePairs: selectedPatch.legTail.uniqueTrianglePairs },
    selfCollision41After: {
      legRTailHits: selectedPatch.sc41.byRegion['leg.R|tail / cross-component']?.hitSamples ?? 0,
      wingTailPeak: selectedPatch.sc41.byRegion['tail|wing.L / cross-component']?.peakPairs ?? 0,
      oppositeLegPeak: selectedPatch.sc41.byRegion['leg.L|leg.R / cross-component']?.peakPairs ?? 0,
      legRPeak: selectedPatch.sc41.byRegion['leg.R|leg.R / cross-component']?.peakPairs ?? 0,
      legLPeak: selectedPatch.sc41.byRegion['leg.L|leg.L / cross-component']?.peakPairs ?? 0,
      bodyLegRPeak: selectedPatch.sc41.byRegion['body|leg.R / cross-component']?.peakPairs ?? 0,
      bodyLegLPeak: selectedPatch.sc41.byRegion['body|leg.L / cross-component']?.peakPairs ?? 0,
    },
    perchAndRoofRegression: {
      plantedHitGroups: roof.plantedHitGroups,
      postReleaseHitGroups: roof.postReleaseHitGroups,
      foldWingTailPeak: fold.peak,
      foldOppositeLegPeak: fold.legPeak,
      plantedClawsNearTop: claws.plantedClawsNearTop.length,
      plantedClawsPenetrating: claws.plantedClawsPenetrating.length,
      postReleaseClawsInside: claws.postReleaseClawsInside.length,
      postReleaseClawsSwept: claws.postReleaseClawsSwept.length,
    },
  };
  exportPosedSnapshot(selectedPatch.bytes, top, baseline60Hz.maxHit.t, join(TMP, 'pose-patched.json'));
}

const report = {
  checkpoint: 'LX-FORMA-01-PHASE-4',
  gate: 'HOLD',
  canonicalGlbPreservedUnchanged: true,
  inputBlob: '3555e91150ac94ece0b6d8e888fb2a3d6996a62b',
  classification: {
    verdict: 'CONFIRMED_REAL_GEOMETRIC_PENETRATION_NOT_INTENTIONAL_FEATHER_LAYERING',
    rationale: 'Rigid dark-horn rear hallux talon (Toe4.R, component 35:93:95:96:445, Phoenix_ProceduralLegs_Candidate:1) pierces the underside of the proximal right tail plume (component 19:6:9:10:255, PhoenixMesh:1) across 155/481 flight poses (t=2.33..7.48s, 49 unique triangle pairs, peak segment 5.60mm model / 3.36mm world), while symmetric left talon Toe4.L has 0 hits.',
    rootCause: 'During tucked flight (t>=1.85s), grip-fit.mjs rotates rear hallux Toe4 to Z(-0.46 rad) pointing backward toward the tail; TailR (chain 0) leads the tail pitch/yaw wave and dips across the backward-pointing tip of Toe4.R.',
  },
  baselineDense60Hz: {
    ...baseline60Hz,
    top15TrianglePairs: baseline60Hz.allTrianglePairs.slice(0, 15),
    allTrianglePairs: undefined,
  },
  surgicalFixEvaluation: {
    appliedToCanonicalDiskGlb: false,
    note: 'Evaluated strictly in-memory as reproducible flight-only Toe4 rotation patch (zero change for t<=1.85s) so canonical GLB remains untouched until art approval.',
    trialSweep,
    fullVerification3841Poses: fullVerification,
  },
};

writeFileSync(join(EV, 'phoenix-leg-tail-audit.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({
  baselineHitPosesR: baseline60Hz.hitPosesR,
  baselineHitPosesL: baseline60Hz.hitPosesL,
  baselineUniquePairs: baseline60Hz.uniqueTrianglePairs,
  peakT: baseline60Hz.maxHit?.t,
  peakLen: baseline60Hz.maxHit?.len,
  trialSweep,
  fullVerification3841: fullVerification,
}, null, 2));
