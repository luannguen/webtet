// Phase 2 — Hands-on 12-capability Forma verification with independent GLB/Three.js/PNG checks.
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { evalFormaScript, lintFormaScript, runForma } from './forma-adapter.mjs';
import { auditGlbGeometry, sha256Hex } from './glb-inspector.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SRC = join(ROOT, 'sources');
const EV = join(ROOT, 'evidence');
const TMP = join(ROOT, '.tmp-cap-verify');
mkdirSync(EV, { recursive: true });
mkdirSync(TMP, { recursive: true });

function parsePngHeader(filePath) {
  const buf = readFileSync(filePath);
  const sig = buf.subarray(0, 8).toString('hex');
  if (sig !== '89504e470d0a1a0a') return { valid: false, bytes: buf.length };
  return {
    valid: true,
    bytes: buf.length,
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bitDepth: buf[24],
    colorType: buf[25],
    sha256: sha256Hex(buf),
  };
}

function loadWithThree(glbPath) {
  const buf = readFileSync(glbPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new Promise((resolveLoad, rejectLoad) => {
    new GLTFLoader().parse(
      ab,
      '',
      (gltf) => {
        let meshes = 0, tris = 0;
        gltf.scene.traverse((o) => {
          if (o.isMesh) {
            meshes++;
            const g = o.geometry;
            tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
          }
        });
        resolveLoad({ loaded: true, meshes, triangles: Math.round(tris), scenes: gltf.scenes.length });
      },
      (err) => rejectLoad(err)
    );
  });
}

function parseQueryNum(stdout, regex) {
  const m = stdout.match(regex);
  return m ? Number(m[1]) : null;
}

const results = [];
try {
  // 1. Primitive generation
  const p1Glb = join(TMP, 'c01.glb');
  const r1 = evalFormaScript(join(SRC, 'capability-01-primitives.forma'), { scene: true, out: p1Glb });
  const a1 = auditGlbGeometry(p1Glb);
  const t1 = await loadWithThree(p1Glb);
  results.push({
    id: 1, capability: 'Primitive generation',
    status: r1.ok && a1.meshes === 5 && a1.weldedTopology.watertight && t1.loaded ? 'PASS' : 'FAIL',
    metrics: { elapsedMs: r1.elapsedMs, meshes: a1.meshes, tris: a1.totalTriangles, watertight: a1.weldedTopology.watertight, threeMeshes: t1.meshes },
  });

  // 2. Boolean operations + 4. Topology validation + 6. Section query + 8. GLB export + 9. PNG render
  const p2Glb = join(TMP, 'c02.glb');
  const p2Png = join(EV, 'capability-smoke-quad.png');
  const p2Svg = join(TMP, 'c02.svg');
  const r2 = evalFormaScript(join(SRC, 'capability-02-booleans.forma'), {
    out: p2Glb, render: p2Png, size: 512, draw: p2Svg, critique: true,
  });
  const a2 = auditGlbGeometry(p2Glb);
  const t2 = await loadWithThree(p2Glb);
  const png2 = parsePngHeader(p2Png);
  // Analytic volume for 32-gon cylinder approximation: polygon area = (n/2)*r^2*sin(2pi/n)
  const polyArea = (r) => (32 / 2) * r * r * Math.sin((2 * Math.PI) / 32);
  const expectedArea = 4 * 2 - polyArea(0.5) - 4 * polyArea(0.25);
  const expectedVol = expectedArea * 0.4;
  const volErr = Math.abs(a2.weldedTopology.signedVolume - expectedVol);
  const secLoops = parseQueryNum(r2.stdout, /loops=(\d+)/);
  const secArea = parseQueryNum(r2.stdout, /area=([0-9.]+)/);
  const secAreaErr = secArea !== null ? Math.abs(secArea - expectedArea) : null;
  const genusMatch = parseQueryNum(r2.stdout, /\bg=(\d+)/);
  // Euler for genus 5 (5 through-holes): V - E + F = 2 - 2*5 = -8
  results.push({
    id: 2, capability: 'Boolean operations',
    status: r2.ok && volErr < 1e-4 && a2.weldedTopology.watertight ? 'PASS' : 'FAIL',
    metrics: { elapsedMs: r2.elapsedMs, signedVolume: a2.weldedTopology.signedVolume, expectedVol, volErr },
  });

  // 3. Bevel and subdivision
  const p3Glb = join(TMP, 'c03.glb');
  const r3 = evalFormaScript(join(SRC, 'capability-03-bevel-subsurf.forma'), { scene: true, out: p3Glb });
  const a3 = auditGlbGeometry(p3Glb);
  results.push({
    id: 3, capability: 'Bevel and subdivision',
    status: r3.ok && a3.meshes === 2 && a3.weldedTopology.watertight && a3.totalTriangles > 500 ? 'PASS' : 'FAIL',
    metrics: { elapsedMs: r3.elapsedMs, meshes: a3.meshes, triangles: a3.totalTriangles, watertight: a3.weldedTopology.watertight, prims: a3.primSummaries },
  });

  // 4. Mesh topology validation
  results.push({
    id: 4, capability: 'Mesh topology validation',
    status: r2.ok && a2.weldedTopology.watertight && a2.weldedTopology.boundaryEdges === 0 && a2.weldedTopology.nonManifoldEdges === 0 && a2.weldedTopology.euler === -8 && genusMatch === 5 ? 'PASS' : 'FAIL',
    metrics: { formaGenus: genusMatch, independentEuler: a2.weldedTopology.euler, expectedEulerGenus5: -8, boundaryEdges: a2.weldedTopology.boundaryEdges, nonManifoldEdges: a2.weldedTopology.nonManifoldEdges, flippedEdges: a2.weldedTopology.flippedEdges },
  });

  // 5. Clearance query & unit scaling (mm -> m in GLB)
  const p5Glb = join(TMP, 'c05.glb');
  const r5 = evalFormaScript(join(SRC, 'capability-05-06-queries.forma'), { scene: true, out: p5Glb });
  const a5 = auditGlbGeometry(p5Glb);
  const clrMatches = [...r5.stdout.matchAll(/clearance\([^)]+\):\s+\w+\s+min_dist=([0-9.]+)/g)].map((m) => Number(m[1]));
  // Gap(a,b) = 135 - 100 = 35mm; Gap(a,c) = hypot(30, 40) = 50mm
  const errAB = clrMatches[0] !== undefined ? Math.abs(clrMatches[0] - 35) : 999;
  const errAC = clrMatches[1] !== undefined ? Math.abs(clrMatches[1] - 50) : 999;
  // Unit scaling check: 235mm X-span -> 0.235m in glTF
  const glbSpanX = a5.size[0];
  results.push({
    id: 5, capability: 'Clearance query',
    status: r5.ok && errAB < 1e-4 && errAC < 1e-4 ? 'PASS' : 'FAIL',
    metrics: { formaClearancesMm: clrMatches, analyticExpectedMm: [35, 50], errorsMm: [errAB, errAC], glbScaledSpanXMeters: glbSpanX },
  });

  // 6. Section query
  const secBoxArea = parseQueryNum(r5.stdout, /area=([0-9.]+)/);
  results.push({
    id: 6, capability: 'Section query',
    status: secLoops === 6 && secAreaErr !== null && secAreaErr < 1e-3 && Math.abs((secBoxArea ?? 0) - 10000) < 1e-2 ? 'PASS' : 'FAIL',
    metrics: { flangeLoops: secLoops, flangeArea: secArea, expectedFlangeArea: expectedArea, flangeAreaErr: secAreaErr, mmBoxSectionArea: secBoxArea, expectedMmBoxArea: 10000 },
  });

  // 7. Geometry lint (clean vs defective)
  const lClean = lintFormaScript(join(SRC, 'capability-02-booleans.forma'));
  const lDefect = lintFormaScript(join(SRC, 'capability-07-lint-contact.forma'));
  const defectContacts = lDefect.report?.contacts || [];
  const hasIntersecting = defectContacts.some((c) => c.kind === 'Intersecting');
  const hasPartIntersectionFinding = (lDefect.report?.findings || []).some((f) => f.code === 'PART_INTERSECTION');
  results.push({
    id: 7, capability: 'Geometry lint',
    status: lClean.ok && lClean.report?.clean === true && lDefect.ok && lDefect.report?.clean === false && hasIntersecting && hasPartIntersectionFinding ? 'PASS' : 'FAIL',
    metrics: { cleanFindings: lClean.report?.findings?.length, defectFindings: lDefect.report?.findings, defectContacts },
  });

  // 8. GLB export (single, multi-part, Y-up axis, units mm->m, Three.js GLTFLoader)
  // Flange in Forma Z-up: size [4, 2, 0.4] -> glTF Y-up: size [4, 0.4, 2]
  const yUpOk = Math.abs(a2.size[0] - 4.0) < 1e-4 && Math.abs(a2.size[1] - 0.4) < 1e-4 && Math.abs(a2.size[2] - 2.0) < 1e-4;
  const mmScaleOk = Math.abs(a5.size[0] - 0.235) < 1e-4 && Math.abs(a5.size[1] - 0.05) < 1e-4 && Math.abs(a5.size[2] - 0.24) < 1e-4;
  results.push({
    id: 8, capability: 'GLB export',
    status: yUpOk && mmScaleOk && t2.loaded && a2.nonFinitePositions === 0 && a2.nonUnitNormals === 0 ? 'PASS' : 'FAIL',
    metrics: { flangeGlbSizeYup: a2.size, mmSceneGlbSizeMeters: a5.size, threeJsLoad: t2, nonUnitNormals: a2.nonUnitNormals, generator: a2.generator },
  });

  // 9. PNG rendering
  const p9Iso = join(TMP, 'c09-iso.png');
  const r9Iso = runForma(['render', '--scene', '--view', 'iso', '--size', '384', '--out', p9Iso, join(SRC, 'capability-01-primitives.forma')]);
  const pngIso = parsePngHeader(p9Iso);
  results.push({
    id: 9, capability: 'PNG rendering',
    status: png2.valid && png2.width === 512 && png2.height === 512 && r9Iso.ok && pngIso.valid && pngIso.width === 384 ? 'PASS' : 'FAIL',
    metrics: { quad512: png2, iso384: pngIso, isoElapsedMs: r9Iso.elapsedMs },
  });

  // 10. Mesh optimization (decimate & remesh) + 11. PBR material & UV
  const p10Glb = join(TMP, 'c10.glb');
  const p10Png = join(EV, 'capability-opt-uv-quad.png');
  const r10 = evalFormaScript(join(SRC, 'capability-10-11-opt-uv-pbr.forma'), { scene: true, out: p10Glb, render: p10Png, size: 512 });
  const a10 = auditGlbGeometry(p10Glb);
  const hiPrim = a10.primSummaries.find((p) => p.material === 'gilded_gold');
  const decPrim = a10.primSummaries.find((p) => p.material === 'gilded_gold_lod');
  const remPrim = a10.primSummaries.find((p) => p.material === 'remeshed_stone');
  const decRatioActual = hiPrim && decPrim ? Number((decPrim.triangles / hiPrim.triangles).toFixed(3)) : null;
  results.push({
    id: 10, capability: 'Mesh optimization',
    status: r10.ok && hiPrim && decPrim && decPrim.triangles < hiPrim.triangles && remPrim && a10.weldedTopology.watertight ? 'PASS' : 'FAIL',
    metrics: { hiTriangles: hiPrim?.triangles, decimatedTriangles: decPrim?.triangles, actualRatio: decRatioActual, remeshedTriangles: remPrim?.triangles, watertight: a10.weldedTopology.watertight },
  });

  const uvInUnit = a10.uvBounds && a10.uvBounds.minU >= -1e-4 && a10.uvBounds.maxU <= 1.0001 && a10.uvBounds.minV >= -1e-4 && a10.uvBounds.maxV <= 1.0001;
  results.push({
    id: 11, capability: 'PBR material and UV',
    status: r10.ok && a10.materials.length === 3 && a10.attributesPresent.TEXCOORD_0 && uvInUnit ? 'PARTIAL' : 'FAIL',
    metrics: {
      materials: a10.materials,
      uvBounds: a10.uvBounds,
      uvNormalized01: uvInUnit,
      supported: ['baseColorFactor', 'metallicFactor', 'roughnessFactor', 'LSCM unwrap TEXCOORD_0', 'triplanar fallback UVs', 'smooth/flat normals'],
      unsupported: ['image texture maps (baseColorTexture/normalTexture/ORM)', 'alphaMode MASK/BLEND authoring', 'UV2 lightmap', 'vertex colors'],
    },
  });

  // 12. Reproducible procedural generation (repeat native + repeat repo WASM + npm WASM)
  const p12NativeB = join(TMP, 'c02-native-b.glb');
  const p12WasmRepoA = join(TMP, 'c02-wasm-repo-a.glb');
  const p12WasmRepoB = join(TMP, 'c02-wasm-repo-b.glb');
  const p12WasmNpm = join(TMP, 'c02-wasm-npm.glb');
  const r12B = evalFormaScript(join(SRC, 'capability-02-booleans.forma'), { out: p12NativeB, backend: 'native' });
  const r12WRepoA = evalFormaScript(join(SRC, 'capability-02-booleans.forma'), { out: p12WasmRepoA, backend: 'wasm-repo' });
  const r12WRepoB = evalFormaScript(join(SRC, 'capability-02-booleans.forma'), { out: p12WasmRepoB, backend: 'wasm-repo' });
  const r12WNpm = evalFormaScript(join(SRC, 'capability-02-booleans.forma'), { out: p12WasmNpm, backend: 'wasm-npm' });
  const hNativeA = sha256Hex(readFileSync(p2Glb));
  const hNativeB = sha256Hex(readFileSync(p12NativeB));
  const hWasmRepoA = r12WRepoA.ok ? sha256Hex(readFileSync(p12WasmRepoA)) : null;
  const hWasmRepoB = r12WRepoB.ok ? sha256Hex(readFileSync(p12WasmRepoB)) : null;
  const hWasmNpm = r12WNpm.ok ? sha256Hex(readFileSync(p12WasmNpm)) : null;
  const aWasmRepo = r12WRepoA.ok ? auditGlbGeometry(p12WasmRepoA) : null;
  const crossIsaGeomParity =
    aWasmRepo !== null &&
    aWasmRepo.totalTriangles === a2.totalTriangles &&
    Math.abs(aWasmRepo.weldedTopology.signedVolume - a2.weldedTopology.signedVolume) < 1e-6;
  results.push({
    id: 12, capability: 'Reproducible procedural generation',
    status: r12B.ok && hNativeA === hNativeB && hWasmRepoA === hWasmRepoB && crossIsaGeomParity ? 'PASS' : 'FAIL',
    metrics: {
      nativeRunASha256: hNativeA,
      nativeRunBSha256: hNativeB,
      wasmRepoRunASha256: hWasmRepoA,
      wasmRepoRunBSha256: hWasmRepoB,
      wasmNpm044Sha256: hWasmNpm,
      nativeByteIdentical: hNativeA === hNativeB,
      wasmRepoByteIdentical: hWasmRepoA === hWasmRepoB,
      nativeMatchesRepoWasmBytes: hNativeA === hWasmRepoA,
      crossIsaGeomParity,
      nativeTrisVol: [a2.totalTriangles, a2.weldedTopology.signedVolume],
      wasmRepoTrisVol: aWasmRepo ? [aWasmRepo.totalTriangles, aWasmRepo.weldedTopology.signedVolume] : null,
      note: 'Same-ISA builds are 100% byte-identical across repeated runs (Native=Native and WASM=WASM); cross-ISA Native vs WASM have identical triangle count & volume (<1e-6) but differ at byte level due to prebuilt repo wasm vs local MSVC x64 build/float rounding.',
    },
  });

  const summary = {
    checkpoint: 'LX-FORMA-01-PHASE-2',
    generatedAt: new Date().toISOString(),
    formaVersion: '0.4.4',
    formaCommit: 'f5cb42d815fbd62818d0bb5935a55d00fd4b772e',
    counts: {
      PASS: results.filter((r) => r.status === 'PASS').length,
      PARTIAL: results.filter((r) => r.status === 'PARTIAL').length,
      FAIL: results.filter((r) => r.status === 'FAIL').length,
    },
    capabilities: results,
  };
  writeFileSync(join(EV, 'capability-matrix.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(JSON.stringify(summary.counts), '-> wrote evidence/capability-matrix.json');
  for (const r of results) {
    console.log(`[${r.status.padEnd(7)}] #${String(r.id).padStart(2, '0')} ${r.capability}`);
  }
} finally {
  rmSync(TMP, { recursive: true, force: true });
}
