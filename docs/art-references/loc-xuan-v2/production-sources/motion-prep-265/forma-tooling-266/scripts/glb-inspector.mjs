// Independent glTF 2.0 / GLB binary parser and geometric topology auditor.
// Used to independently verify Forma outputs without trusting engine self-reports.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const TYPE_COMPS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };

export function sha256Hex(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

export function parseGlb(bufferOrPath) {
  const buf = typeof bufferOrPath === 'string' ? readFileSync(bufferOrPath) : Buffer.from(bufferOrPath);
  if (buf.length < 20) throw new Error('GLB too short');
  const magic = buf.readUInt32LE(0);
  const version = buf.readUInt32LE(4);
  const totalLen = buf.readUInt32LE(8);
  if (magic !== 0x46546c67 || version !== 2) throw new Error('Invalid GLB v2 header');

  let off = 12;
  let json = null;
  let bin = Buffer.alloc(0);
  while (off + 8 <= buf.length) {
    const clen = buf.readUInt32LE(off);
    const ctype = buf.readUInt32LE(off + 4);
    off += 8;
    const chunk = buf.subarray(off, off + clen);
    if (ctype === 0x4e4f534a) json = JSON.parse(chunk.toString('utf-8'));
    else if (ctype === 0x004e4942) bin = chunk;
    off += clen;
  }
  if (!json) throw new Error('GLB missing JSON chunk');
  return { json, bin, byteLength: buf.length, totalLen, sha256: sha256Hex(buf) };
}

export function readAccessor(gltf, bin, idx) {
  const acc = gltf.accessors[idx];
  const bv = gltf.bufferViews[acc.bufferView];
  const comps = TYPE_COMPS[acc.type];
  const compSize = acc.componentType === 5121 || acc.componentType === 5120 ? 1
    : acc.componentType === 5123 || acc.componentType === 5122 ? 2 : 4;
  const stride = bv.byteStride || comps * compSize;
  const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const out = new Array(acc.count);
  for (let i = 0; i < acc.count; i++) {
    const row = comps === 1 ? null : new Array(comps);
    for (let c = 0; c < comps; c++) {
      const o = base + i * stride + c * compSize;
      let v;
      if (acc.componentType === 5126) v = dv.getFloat32(o, true);
      else if (acc.componentType === 5125) v = dv.getUint32(o, true);
      else if (acc.componentType === 5123) v = dv.getUint16(o, true);
      else if (acc.componentType === 5121) v = dv.getUint8(o);
      else if (acc.componentType === 5122) v = dv.getInt16(o, true);
      else v = dv.getInt8(o);
      if (comps === 1) out[i] = v;
      else row[c] = v;
    }
    if (comps > 1) out[i] = row;
  }
  return out;
}

export function auditGlbGeometry(bufferOrPath, { weldScale = 1e5 } = {}) {
  const { json, bin, byteLength, sha256 } = parseGlb(bufferOrPath);
  const bboxMin = [Infinity, Infinity, Infinity];
  const bboxMax = [-Infinity, -Infinity, -Infinity];
  let totalVertices = 0;
  let totalTriangles = 0;
  let nonFinitePositions = 0;
  let nonUnitNormals = 0;
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  let hasNormals = false, hasUv0 = false, hasJoints0 = false, hasWeights0 = false;
  const primSummaries = [];
  const weldedTris = [];
  const weldMap = new Map();
  const weldedVerts = [];

  const weldPt = (p) => {
    const k = `${Math.round(p[0] * weldScale)},${Math.round(p[1] * weldScale)},${Math.round(p[2] * weldScale)}`;
    let id = weldMap.get(k);
    if (id === undefined) {
      id = weldedVerts.length;
      weldMap.set(k, id);
      weldedVerts.push(p);
    }
    return id;
  };

  for (const [mi, mesh] of (json.meshes || []).entries()) {
    for (const [pi, prim] of (mesh.primitives || []).entries()) {
      const attrs = prim.attributes || {};
      const pos = attrs.POSITION !== undefined ? readAccessor(json, bin, attrs.POSITION) : [];
      const nrm = attrs.NORMAL !== undefined ? readAccessor(json, bin, attrs.NORMAL) : null;
      const uv0 = attrs.TEXCOORD_0 !== undefined ? readAccessor(json, bin, attrs.TEXCOORD_0) : null;
      const idx = prim.indices !== undefined ? readAccessor(json, bin, prim.indices) : pos.map((_, i) => i);
      if (nrm) hasNormals = true;
      if (uv0) hasUv0 = true;
      if (attrs.JOINTS_0 !== undefined) hasJoints0 = true;
      if (attrs.WEIGHTS_0 !== undefined) hasWeights0 = true;

      totalVertices += pos.length;
      const triCount = Math.floor(idx.length / 3);
      totalTriangles += triCount;

      for (const p of pos) {
        if (!Number.isFinite(p[0]) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) {
          nonFinitePositions++;
          continue;
        }
        for (let k = 0; k < 3; k++) {
          if (p[k] < bboxMin[k]) bboxMin[k] = p[k];
          if (p[k] > bboxMax[k]) bboxMax[k] = p[k];
        }
      }
      if (nrm) {
        for (const n of nrm) {
          const l = Math.hypot(n[0], n[1], n[2]);
          if (!Number.isFinite(l) || Math.abs(l - 1) > 1e-2) nonUnitNormals++;
        }
      }
      if (uv0) {
        for (const u of uv0) {
          if (u[0] < minU) minU = u[0];
          if (u[0] > maxU) maxU = u[0];
          if (u[1] < minV) minV = u[1];
          if (u[1] > maxV) maxV = u[1];
        }
      }
      for (let t = 0; t + 2 < idx.length; t += 3) {
        const a = weldPt(pos[idx[t]]);
        const b = weldPt(pos[idx[t + 1]]);
        const c = weldPt(pos[idx[t + 2]]);
        if (a !== b && b !== c && c !== a) weldedTris.push([a, b, c]);
      }
      primSummaries.push({
        mesh: mesh.name || `mesh_${mi}`,
        primitive: pi,
        vertices: pos.length,
        triangles: triCount,
        attributes: Object.keys(attrs).sort(),
        material: prim.material !== undefined ? (json.materials?.[prim.material]?.name || `mat_${prim.material}`) : null,
      });
    }
  }

  // Independent closed manifold edge check + signed volume on welded geometry
  const edges = new Map();
  let signedVolume = 0;
  for (const [a, b, c] of weldedTris) {
    const va = weldedVerts[a], vb = weldedVerts[b], vc = weldedVerts[c];
    signedVolume +=
      (va[0] * (vb[1] * vc[2] - vb[2] * vc[1]) +
        va[1] * (vb[2] * vc[0] - vb[0] * vc[2]) +
        va[2] * (vb[0] * vc[1] - vb[1] * vc[0])) / 6;
    for (const [i, j] of [[a, b], [b, c], [c, a]]) {
      const key = i < j ? `${i}:${j}` : `${j}:${i}`;
      const e = edges.get(key) || [0, 0];
      e[0] += 1;
      e[1] += i < j ? 1 : -1;
      edges.set(key, e);
    }
  }
  let boundaryEdges = 0, nonManifoldEdges = 0, flippedEdges = 0;
  for (const [count, winding] of edges.values()) {
    if (count === 1) boundaryEdges++;
    else if (count !== 2) nonManifoldEdges++;
    else if (winding !== 0) flippedEdges++;
  }

  return {
    byteLength,
    sha256,
    generator: json.asset?.generator || null,
    nodes: (json.nodes || []).length,
    nodeNames: (json.nodes || []).map((n) => n.name || null),
    meshes: (json.meshes || []).length,
    primitives: primSummaries.length,
    materials: (json.materials || []).map((m) => ({
      name: m.name || null,
      baseColorFactor: m.pbrMetallicRoughness?.baseColorFactor || null,
      metallicFactor: m.pbrMetallicRoughness?.metallicFactor ?? null,
      roughnessFactor: m.pbrMetallicRoughness?.roughnessFactor ?? null,
      hasBaseColorTex: Boolean(m.pbrMetallicRoughness?.baseColorTexture),
      hasNormalTex: Boolean(m.normalTexture),
      hasMetallicRoughnessTex: Boolean(m.pbrMetallicRoughness?.metallicRoughnessTexture),
      alphaMode: m.alphaMode || 'OPAQUE',
      doubleSided: Boolean(m.doubleSided),
    })),
    textures: (json.textures || []).length,
    images: (json.images || []).length,
    skins: (json.skins || []).length,
    skinJointCounts: (json.skins || []).map((s) => (s.joints || []).length),
    animations: (json.animations || []).map((a) => ({
      name: a.name || null,
      channels: (a.channels || []).length,
      samplers: (a.samplers || []).length,
    })),
    attributesPresent: { NORMAL: hasNormals, TEXCOORD_0: hasUv0, JOINTS_0: hasJoints0, WEIGHTS_0: hasWeights0 },
    totalVertices,
    totalTriangles,
    nonFinitePositions,
    nonUnitNormals,
    bboxMin,
    bboxMax,
    size: [bboxMax[0] - bboxMin[0], bboxMax[1] - bboxMin[1], bboxMax[2] - bboxMin[2]],
    uvBounds: hasUv0 ? { minU, maxU, minV, maxV } : null,
    weldedTopology: {
      vertices: weldedVerts.length,
      triangles: weldedTris.length,
      edges: edges.size,
      boundaryEdges,
      nonManifoldEdges,
      flippedEdges,
      watertight: boundaryEdges === 0 && nonManifoldEdges === 0 && flippedEdges === 0,
      euler: weldedVerts.length - edges.size + weldedTris.length,
      signedVolume,
    },
    primSummaries,
  };
}
