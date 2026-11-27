/**
 * Procedural Binary glTF 2.0 (.glb) 3D Model Generator for Loc Xuan 2027.
 * Produces real, valid, inspectable articulated 3D models in asset/models/:
 *  - loc-xuan-gift-box.glb (hinged lid, woven bamboo lacquer body, golden handle,
 *    red ribbon bow, jade conical-hat medallion, emerald silk tassel, divided interior tray & 6 artisan gifts)
 *  - dong-son-bronze-drum.glb (embossed 3D bronze drum medallion with 14-ray central star & concentric rims)
 *  - palace-lantern.glb (octagonal 3D Vietnamese silk palace lantern with cord & tassel pivot nodes)
 *  - manifest.json (node hierarchy, animation pivots, bounding boxes, polygon counts)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MODELS_DIR = path.join(ROOT, 'asset', 'models');

// LX-V2-06A Production Asset Guard (PRODUCT-3D.md §6.1):
// Never overwrite Blender 5.3 production GLBs unless --force-legacy is explicitly passed.
if (!process.argv.includes('--force-legacy') && fs.existsSync(path.join(MODELS_DIR, 'gift-box-son-son.glb'))) {
  console.log('[LX-V2-06A Guard] Blender 5.3 production GLBs detected in asset/models/. Skipping legacy primitive generator. Use scripts/blender/build_gift_boxes.py or pass --force-legacy.');
  process.exit(0);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

/** Geometry builders returning { positions: number[], normals: number[], uvs: number[], indices: number[] } */
function createBoxGeometry(w, h, d, cx = 0, cy = 0, cz = 0) {
  const hw = w / 2, hh = h / 2, hd = d / 2;
  const faces = [
    // +Z front
    { n: [0, 0, 1], v: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]] },
    // -Z back
    { n: [0, 0, -1], v: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]] },
    // +Y top
    { n: [0, 1, 0], v: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]] },
    // -Y bottom
    { n: [0, -1, 0], v: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]] },
    // +X right
    { n: [1, 0, 0], v: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]] },
    // -X left
    { n: [-1, 0, 0], v: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]] },
  ];
  const positions = [], normals = [], uvs = [], indices = [];
  let base = 0;
  for (const f of faces) {
    for (let i = 0; i < 4; i++) {
      positions.push(f.v[i][0] + cx, f.v[i][1] + cy, f.v[i][2] + cz);
      normals.push(...f.n);
    }
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    base += 4;
  }
  return { positions, normals, uvs, indices };
}

function createCylinderGeometry(rTop, rBot, height, radialSegs = 24, cx = 0, cy = 0, cz = 0) {
  const positions = [], normals = [], uvs = [], indices = [];
  const halfH = height / 2;
  const slope = (rBot - rTop) / height;

  // Side surface
  for (let i = 0; i <= radialSegs; i++) {
    const u = i / radialSegs;
    const theta = u * Math.PI * 2;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const len = Math.hypot(cosT, slope, sinT);
    const nx = cosT / len, ny = slope / len, nz = sinT / len;

    positions.push(cosT * rBot + cx, -halfH + cy, sinT * rBot + cz);
    normals.push(nx, ny, nz);
    uvs.push(u, 0);

    positions.push(cosT * rTop + cx, halfH + cy, sinT * rTop + cz);
    normals.push(nx, ny, nz);
    uvs.push(u, 1);
  }
  for (let i = 0; i < radialSegs; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, c, b, b, c, d);
  }

  // Top cap
  const topCenter = positions.length / 3;
  positions.push(cx, halfH + cy, cz);
  normals.push(0, 1, 0);
  uvs.push(0.5, 0.5);
  for (let i = 0; i <= radialSegs; i++) {
    const theta = (i / radialSegs) * Math.PI * 2;
    positions.push(Math.cos(theta) * rTop + cx, halfH + cy, Math.sin(theta) * rTop + cz);
    normals.push(0, 1, 0);
    uvs.push(Math.cos(theta) * 0.5 + 0.5, Math.sin(theta) * 0.5 + 0.5);
  }
  for (let i = 0; i < radialSegs; i++) {
    indices.push(topCenter, topCenter + 1 + i + 1, topCenter + 1 + i);
  }

  // Bottom cap
  const botCenter = positions.length / 3;
  positions.push(cx, -halfH + cy, cz);
  normals.push(0, -1, 0);
  uvs.push(0.5, 0.5);
  for (let i = 0; i <= radialSegs; i++) {
    const theta = (i / radialSegs) * Math.PI * 2;
    positions.push(Math.cos(theta) * rBot + cx, -halfH + cy, Math.sin(theta) * rBot + cz);
    normals.push(0, -1, 0);
    uvs.push(Math.cos(theta) * 0.5 + 0.5, Math.sin(theta) * 0.5 + 0.5);
  }
  for (let i = 0; i < radialSegs; i++) {
    indices.push(botCenter, botCenter + 1 + i, botCenter + 1 + i + 1);
  }

  return { positions, normals, uvs, indices };
}

function createArchHandleGeometry(radiusX, radiusY, tubeRadius, arcSegs = 28, tubeSegs = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= arcSegs; i++) {
    const u = i / arcSegs;
    const angle = u * Math.PI; // 0 (right) to PI (left) arching +Y
    const cx = Math.cos(angle) * radiusX;
    const cy = Math.sin(angle) * radiusY;
    // Tangent along arc
    const tx = -Math.sin(angle) * radiusX;
    const ty = Math.cos(angle) * radiusY;
    const tLen = Math.hypot(tx, ty) || 1;
    // Outward radial normal in XY plane
    const rx = ty / tLen;
    const ry = -tx / tLen;

    for (let j = 0; j <= tubeSegs; j++) {
      const v = j / tubeSegs;
      const phi = v * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const nx = rx * cosP;
      const ny = ry * cosP;
      const nz = sinP;
      positions.push(cx + nx * tubeRadius, cy + ny * tubeRadius, nz * tubeRadius);
      normals.push(nx, ny, nz);
      uvs.push(u, v);
    }
  }
  const stride = tubeSegs + 1;
  for (let i = 0; i < arcSegs; i++) {
    for (let j = 0; j < tubeSegs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }
  return { positions, normals, uvs, indices };
}

function createTorusRingGeometry(majorR, minorR, radialSegs = 48, tubeSegs = 12, cy = 0) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= radialSegs; i++) {
    const u = i / radialSegs;
    const theta = u * Math.PI * 2;
    const cosT = Math.cos(theta), sinT = Math.sin(theta);
    for (let j = 0; j <= tubeSegs; j++) {
      const v = j / tubeSegs;
      const phi = v * Math.PI * 2;
      const cosP = Math.cos(phi), sinP = Math.sin(phi);
      const r = majorR + minorR * cosP;
      positions.push(r * cosT, cy + minorR * sinP, r * sinT);
      normals.push(cosP * cosT, sinP, cosP * sinT);
      uvs.push(u, v);
    }
  }
  const stride = tubeSegs + 1;
  for (let i = 0; i < radialSegs; i++) {
    for (let j = 0; j < tubeSegs; j++) {
      const a = i * stride + j, b = a + stride, c = b + 1, d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }
  return { positions, normals, uvs, indices };
}

function createStarReliefGeometry(points = 14, innerR = 0.14, outerR = 0.36, thickness = 0.04) {
  const positions = [], normals = [], uvs = [], indices = [];
  // Center front vertex
  positions.push(0, 0, thickness);
  normals.push(0, 0, 1);
  uvs.push(0.5, 0.5);
  const total = points * 2;
  for (let i = 0; i <= total; i++) {
    const angle = (i / total) * Math.PI * 2;
    const r = i % 2 === 0 ? outerR : innerR;
    positions.push(Math.cos(angle) * r, Math.sin(angle) * r, 0);
    normals.push(Math.cos(angle) * 0.35, Math.sin(angle) * 0.35, 0.93);
    uvs.push(Math.cos(angle) * 0.5 + 0.5, Math.sin(angle) * 0.5 + 0.5);
  }
  for (let i = 0; i < total; i++) {
    indices.push(0, i + 1, i + 2);
  }
  return { positions, normals, uvs, indices };
}

/** Minimal valid glTF 2.0 binary (.glb) packager */
class GlbBuilder {
  constructor() {
    this.materials = [];
    this.meshes = [];
    this.nodes = [];
    this.accessors = [];
    this.bufferViews = [];
    this.chunks = [];
    this.byteOffset = 0;
  }

  addMaterial(name, baseColorFactor, metallicFactor, roughnessFactor, emissiveFactor = [0, 0, 0]) {
    const idx = this.materials.length;
    this.materials.push({
      name,
      pbrMetallicRoughness: {
        baseColorFactor,
        metallicFactor,
        roughnessFactor,
      },
      emissiveFactor,
      doubleSided: false,
    });
    return idx;
  }

  _appendTypedArray(typedArray, target) {
    // 4-byte alignment required by glTF spec
    const pad = (4 - (this.byteOffset % 4)) % 4;
    if (pad > 0) {
      this.chunks.push(Buffer.alloc(pad));
      this.byteOffset += pad;
    }
    const raw = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    const viewIdx = this.bufferViews.length;
    this.bufferViews.push({
      buffer: 0,
      byteOffset: this.byteOffset,
      byteLength: raw.byteLength,
      ...(target ? { target } : {}),
    });
    this.chunks.push(raw);
    this.byteOffset += raw.byteLength;
    return viewIdx;
  }

  addMesh(name, geom, materialIdx) {
    const posArr = new Float32Array(geom.positions);
    const normArr = new Float32Array(geom.normals);
    const uvArr = new Float32Array(geom.uvs);
    const idxArr = new Uint16Array(geom.indices);

    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < posArr.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        if (posArr[i + k] < min[k]) min[k] = posArr[i + k];
        if (posArr[i + k] > max[k]) max[k] = posArr[i + k];
      }
    }

    const posView = this._appendTypedArray(posArr, 34962);
    const normView = this._appendTypedArray(normArr, 34962);
    const uvView = this._appendTypedArray(uvArr, 34962);
    const idxView = this._appendTypedArray(idxArr, 34963);

    const posAcc = this.accessors.length;
    this.accessors.push({
      bufferView: posView,
      componentType: 5126,
      count: posArr.length / 3,
      type: 'VEC3',
      min,
      max,
    });

    const normAcc = this.accessors.length;
    this.accessors.push({
      bufferView: normView,
      componentType: 5126,
      count: normArr.length / 3,
      type: 'VEC3',
    });

    const uvAcc = this.accessors.length;
    this.accessors.push({
      bufferView: uvView,
      componentType: 5126,
      count: uvArr.length / 2,
      type: 'VEC2',
    });

    const idxAcc = this.accessors.length;
    this.accessors.push({
      bufferView: idxView,
      componentType: 5123,
      count: idxArr.length,
      type: 'SCALAR',
    });

    const meshIdx = this.meshes.length;
    this.meshes.push({
      name,
      primitives: [
        {
          attributes: {
            POSITION: posAcc,
            NORMAL: normAcc,
            TEXCOORD_0: uvAcc,
          },
          indices: idxAcc,
          material: materialIdx,
        },
      ],
    });
    return meshIdx;
  }

  addNode({ name, mesh, translation, rotation, scale, children }) {
    const idx = this.nodes.length;
    const node = { name };
    if (mesh !== undefined) node.mesh = mesh;
    if (translation) node.translation = translation;
    if (rotation) node.rotation = rotation;
    if (scale) node.scale = scale;
    if (children && children.length) node.children = children;
    this.nodes.push(node);
    return idx;
  }

  build(rootNodes) {
    const binPad = (4 - (this.byteOffset % 4)) % 4;
    if (binPad > 0) {
      this.chunks.push(Buffer.alloc(binPad));
      this.byteOffset += binPad;
    }
    const binBuffer = Buffer.concat(this.chunks);

    const gltf = {
      asset: {
        version: '2.0',
        generator: 'LocXuan2027-Procedural-GLB-Builder',
      },
      scene: 0,
      scenes: [{ name: 'LocXuanScene', nodes: rootNodes }],
      nodes: this.nodes,
      meshes: this.meshes,
      materials: this.materials,
      accessors: this.accessors,
      bufferViews: this.bufferViews,
      buffers: [{ byteLength: binBuffer.byteLength }],
    };

    let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
    const jsonPad = (4 - (jsonBuf.byteLength % 4)) % 4;
    if (jsonPad > 0) {
      jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
    }

    const totalLength = 12 + 8 + jsonBuf.byteLength + 8 + binBuffer.byteLength;
    const header = Buffer.alloc(12);
    header.write('glTF', 0, 'ascii');
    header.writeUInt32LE(2, 4);
    header.writeUInt32LE(totalLength, 8);

    const jsonHeader = Buffer.alloc(8);
    jsonHeader.writeUInt32LE(jsonBuf.byteLength, 0);
    jsonHeader.writeUInt32LE(0x4e4f534a, 4); // JSON

    const binHeader = Buffer.alloc(8);
    binHeader.writeUInt32LE(binBuffer.byteLength, 0);
    binHeader.writeUInt32LE(0x004e4942, 4); // BIN

    return {
      buffer: Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuffer]),
      nodeCount: this.nodes.length,
      meshCount: this.meshes.length,
      triangleCount: this.accessors
        .filter((a) => a.type === 'SCALAR')
        .reduce((acc, a) => acc + a.count / 3, 0),
    };
  }
}

function buildGiftBoxModel() {
  const b = new GlbBuilder();

  const matLacquerRed = b.addMaterial('SonMaiDo', [0.647, 0.082, 0.098, 1], 0.12, 0.22);
  const matWovenBamboo = b.addMaterial('MayTreDan', [0.76, 0.11, 0.13, 1], 0.05, 0.45);
  const matImperialGold = b.addMaterial('VangKim', [0.914, 0.722, 0.302, 1], 0.92, 0.24, [0.08, 0.05, 0.01]);
  const matJade = b.addMaterial('NgocBich', [0.09, 0.424, 0.376, 1], 0.15, 0.2, [0.01, 0.06, 0.05]);
  const matRedSilk = b.addMaterial('LuaDo', [0.77, 0.106, 0.137, 1], 0.08, 0.35);
  const matDarkVelvet = b.addMaterial('NhungDoTham', [0.208, 0.02, 0.027, 1], 0.0, 0.85);
  const matAmberGlass = b.addMaterial('HoPhach', [0.85, 0.56, 0.16, 1], 0.15, 0.12, [0.06, 0.03, 0.0]);
  const matWood = b.addMaterial('GoTram', [0.34, 0.17, 0.1, 1], 0.05, 0.52);

  // Main Gift Box dimensions: width 2.2, height 1.55, depth 1.35
  const bodyMesh = b.addMesh('BoxBodyMesh', createBoxGeometry(2.2, 1.32, 1.35, 0, 0.66, 0), matWovenBamboo);
  const innerTrayMesh = b.addMesh('InnerTrayMesh', createBoxGeometry(2.04, 0.18, 1.2, 0, 1.22, 0), matDarkVelvet);
  const frontBandMesh = b.addMesh('SilkBandMesh', createBoxGeometry(0.46, 1.33, 1.37, 0, 0.665, 0), matRedSilk);
  const trimBottomMesh = b.addMesh('GoldTrimBottomMesh', createBoxGeometry(2.24, 0.06, 1.39, 0, 0.03, 0), matImperialGold);

  // Articulated Hinged Lid (pivot placed at rear top edge: y = 1.32, z = -0.675)
  const lidMesh = b.addMesh('BoxLidMesh', createBoxGeometry(2.24, 0.24, 1.39, 0, 0.12, 0.675), matLacquerRed);
  const lidInnerLiningMesh = b.addMesh('LidGoldLiningMesh', createBoxGeometry(2.12, 0.02, 1.27, 0, 0.01, 0.675), matImperialGold);
  const claspMesh = b.addMesh('GoldenClaspMesh', createBoxGeometry(0.24, 0.16, 0.06, 0, 0.06, 1.375), matImperialGold);
  const handleMesh = b.addMesh('GoldenHandleMesh', createArchHandleGeometry(0.46, 0.34, 0.055, 28, 12), matImperialGold);

  // Decorative Silk Bow + Jade Conical-Hat Charm + Emerald Silk Tassel on upper-left front
  const bowLeftMesh = b.addMesh('BowLeftMesh', createCylinderGeometry(0.11, 0.16, 0.28, 14), matRedSilk);
  const bowRightMesh = b.addMesh('BowRightMesh', createCylinderGeometry(0.11, 0.16, 0.28, 14), matRedSilk);
  const jadeRingMesh = b.addMesh('JadeRingMesh', createTorusRingGeometry(0.22, 0.03, 28, 10), matImperialGold);
  const jadeDiscMesh = b.addMesh('JadeDiscMesh', createCylinderGeometry(0.20, 0.20, 0.04, 24), matJade);
  const tasselCapMesh = b.addMesh('TasselCapMesh', createCylinderGeometry(0.05, 0.06, 0.08, 16), matImperialGold);
  const tasselBodyMesh = b.addMesh('TasselBodyMesh', createCylinderGeometry(0.055, 0.09, 0.42, 18), matJade);

  // 6 Artisan Specialty Vessels nestled inside the box tray (visible when lid opens!)
  const teaCanisterMesh = b.addMesh('TraSenCanisterMesh', createCylinderGeometry(0.21, 0.21, 0.42, 22), matImperialGold);
  const lotusJarMesh = b.addMesh('HatSenJarMesh', createCylinderGeometry(0.19, 0.20, 0.36, 20), matAmberGlass);
  const cashewTinMesh = b.addMesh('HatDieuTinMesh', createCylinderGeometry(0.20, 0.20, 0.34, 20), matJade);
  const honeyJarMesh = b.addMesh('MatOngJarMesh', createCylinderGeometry(0.15, 0.18, 0.44, 20), matAmberGlass);
  const gingerBoxMesh = b.addMesh('MutGungBoxMesh', createBoxGeometry(0.42, 0.26, 0.38), matLacquerRed);
  const persimmonBoxMesh = b.addMesh('HongTreoBoxMesh', createBoxGeometry(0.44, 0.28, 0.38), matWood);

  // Build Node Hierarchy
  const nHandle = b.addNode({ name: 'GoldenHandle', mesh: handleMesh, translation: [0, 0.24, 0.675] });
  const nClasp = b.addNode({ name: 'GoldenClasp', mesh: claspMesh });
  const nLidBody = b.addNode({ name: 'BoxLid', mesh: lidMesh });
  const nLidLining = b.addNode({ name: 'BoxLidLining', mesh: lidInnerLiningMesh });
  const nLidHinge = b.addNode({
    name: 'BoxLidHinge',
    translation: [0, 1.32, -0.675],
    children: [nLidBody, nLidLining, nHandle, nClasp],
  });

  // Charm & Tassel pendulum group
  const nTasselCap = b.addNode({ name: 'TasselCap', mesh: tasselCapMesh, translation: [0, -0.25, 0] });
  const nTasselBody = b.addNode({ name: 'SilkTassel', mesh: tasselBodyMesh, translation: [0, -0.49, 0] });
  const nJadeDisc = b.addNode({
    name: 'JadeDisc',
    mesh: jadeDiscMesh,
    rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  });
  const nJadeRing = b.addNode({
    name: 'JadeRing',
    mesh: jadeRingMesh,
    rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  });
  const nCharmPivot = b.addNode({
    name: 'JadeConicalCharm',
    translation: [-0.66, 0.96, 0.72],
    children: [nJadeDisc, nJadeRing, nTasselCap, nTasselBody],
  });

  const nBowL = b.addNode({
    name: 'BowLeft',
    mesh: bowLeftMesh,
    translation: [-0.82, 1.24, 0.72],
    rotation: [0, 0, 0.65, 0.76],
  });
  const nBowR = b.addNode({
    name: 'BowRight',
    mesh: bowRightMesh,
    translation: [-0.50, 1.24, 0.72],
    rotation: [0, 0, -0.65, 0.76],
  });
  const nBowGroup = b.addNode({ name: 'RedRibbonBow', children: [nBowL, nBowR] });

  // Interior Gifts Group
  const nGift1 = b.addNode({ name: 'Gift_TraSen', mesh: teaCanisterMesh, translation: [-0.62, 1.44, -0.22] });
  const nGift2 = b.addNode({ name: 'Gift_HatSenHue', mesh: lotusJarMesh, translation: [0.0, 1.41, -0.22] });
  const nGift3 = b.addNode({ name: 'Gift_HatDieu', mesh: cashewTinMesh, translation: [0.62, 1.40, -0.22] });
  const nGift4 = b.addNode({ name: 'Gift_MatOng', mesh: honeyJarMesh, translation: [-0.60, 1.45, 0.28] });
  const nGift5 = b.addNode({ name: 'Gift_MutGung', mesh: gingerBoxMesh, translation: [0.02, 1.36, 0.28] });
  const nGift6 = b.addNode({ name: 'Gift_HongTreo', mesh: persimmonBoxMesh, translation: [0.62, 1.37, 0.28] });
  const nInnerGifts = b.addNode({
    name: 'InnerGifts',
    children: [nGift1, nGift2, nGift3, nGift4, nGift5, nGift6],
  });

  const nBody = b.addNode({ name: 'BoxBody', mesh: bodyMesh });
  const nTray = b.addNode({ name: 'InnerTray', mesh: innerTrayMesh });
  const nBand = b.addNode({ name: 'SilkRibbonBand', mesh: frontBandMesh });
  const nTrim = b.addNode({ name: 'GoldTrimBottom', mesh: trimBottomMesh });

  const nRoot = b.addNode({
    name: 'LocXuanGiftBox',
    translation: [0, -0.78, 0],
    children: [nBody, nTray, nBand, nTrim, nLidHinge, nBowGroup, nCharmPivot, nInnerGifts],
  });

  return b.build([nRoot]);
}

function buildBronzeDrumModel() {
  const b = new GlbBuilder();
  const matBronze = b.addMaterial('DongCoDongSon', [0.722, 0.537, 0.231, 1], 0.85, 0.32, [0.06, 0.04, 0.01]);
  const matGoldRim = b.addMaterial('VangKimVien', [0.914, 0.722, 0.302, 1], 0.94, 0.20, [0.12, 0.08, 0.02]);

  const diskMesh = b.addMesh('DrumFaceMesh', createCylinderGeometry(1.5, 1.52, 0.14, 48), matBronze);
  const outerRingMesh = b.addMesh('OuterRingMesh', createTorusRingGeometry(1.46, 0.055, 48, 12, 0.07), matGoldRim);
  const midRingMesh = b.addMesh('MidRingMesh', createTorusRingGeometry(1.06, 0.032, 48, 10, 0.075), matGoldRim);
  const innerRingMesh = b.addMesh('InnerRingMesh', createTorusRingGeometry(0.62, 0.028, 36, 10, 0.075), matGoldRim);
  const starMesh = b.addMesh('CentralStarMesh', createStarReliefGeometry(14, 0.18, 0.52, 0.055), matGoldRim);

  const nDisk = b.addNode({ name: 'DrumFace', mesh: diskMesh, rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] });
  const nOuter = b.addNode({ name: 'OuterRing', mesh: outerRingMesh, rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] });
  const nMid = b.addNode({ name: 'MidRing', mesh: midRingMesh, rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] });
  const nInner = b.addNode({ name: 'InnerRing', mesh: innerRingMesh, rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] });
  const nStar = b.addNode({ name: 'CentralStar', mesh: starMesh, translation: [0, 0, 0.07] });

  const nRoot = b.addNode({
    name: 'DongSonBronzeDrum',
    children: [nDisk, nOuter, nMid, nInner, nStar],
  });

  return b.build([nRoot]);
}

function buildPalaceLanternModel() {
  const b = new GlbBuilder();
  const matSilk = b.addMaterial('LuaDenLong', [0.85, 0.12, 0.14, 1], 0.05, 0.35, [0.35, 0.06, 0.02]);
  const matGold = b.addMaterial('KhungVang', [0.914, 0.722, 0.302, 1], 0.92, 0.25);

  const cordMesh = b.addMesh('CordMesh', createCylinderGeometry(0.015, 0.015, 0.45, 8, 0, -0.225, 0), matGold);
  const topCapMesh = b.addMesh('TopCapMesh', createCylinderGeometry(0.14, 0.28, 0.1, 8, 0, -0.48, 0), matGold);
  const bodyMesh = b.addMesh('LanternBodyMesh', createCylinderGeometry(0.36, 0.36, 0.52, 8, 0, -0.78, 0), matSilk);
  const botCapMesh = b.addMesh('BotCapMesh', createCylinderGeometry(0.28, 0.14, 0.1, 8, 0, -1.08, 0), matGold);
  const tasselMesh = b.addMesh('LanternTasselMesh', createCylinderGeometry(0.04, 0.07, 0.42, 12, 0, -0.21, 0), matSilk);

  const nCord = b.addNode({ name: 'HangingCord', mesh: cordMesh });
  const nTop = b.addNode({ name: 'TopGoldCap', mesh: topCapMesh });
  const nBody = b.addNode({ name: 'LanternBody', mesh: bodyMesh });
  const nBot = b.addNode({ name: 'BottomGoldCap', mesh: botCapMesh });
  const nTasselPivot = b.addNode({ name: 'TasselPivot', translation: [0, -1.13, 0], children: [b.addNode({ name: 'LanternTassel', mesh: tasselMesh })] });

  const nRoot = b.addNode({
    name: 'PalaceLanternPendulumPivot',
    children: [nCord, nTop, nBody, nBot, nTasselPivot],
  });

  return b.build([nRoot]);
}

function main() {
  ensureDir(MODELS_DIR);

  const gift = buildGiftBoxModel();
  fs.writeFileSync(path.join(MODELS_DIR, 'loc-xuan-gift-box.glb'), gift.buffer);

  const drum = buildBronzeDrumModel();
  fs.writeFileSync(path.join(MODELS_DIR, 'dong-son-bronze-drum.glb'), drum.buffer);

  const lantern = buildPalaceLanternModel();
  fs.writeFileSync(path.join(MODELS_DIR, 'palace-lantern.glb'), lantern.buffer);

  const manifest = {
    version: '3.0.0',
    generatedBy: 'scripts/generate-3d-models.mjs',
    models: {
      giftBox: {
        file: 'asset/models/loc-xuan-gift-box.glb',
        bytes: gift.buffer.byteLength,
        nodes: gift.nodeCount,
        meshes: gift.meshCount,
        triangles: gift.triangleCount,
        articulatedPivots: {
          lidHinge: { node: 'BoxLidHinge', axis: 'x', closedRad: 0, openRad: -1.32 },
          charmPendulum: { node: 'JadeConicalCharm', axis: 'z', maxSwingRad: 0.14 },
          innerGifts: { node: 'InnerGifts', revealLiftY: 0.22 },
        },
      },
      bronzeDrum: {
        file: 'asset/models/dong-son-bronze-drum.glb',
        bytes: drum.buffer.byteLength,
        nodes: drum.nodeCount,
        meshes: drum.meshCount,
        triangles: drum.triangleCount,
        articulatedPivots: {
          outerRing: { node: 'OuterRing', axis: 'z', periodSec: 120 },
        },
      },
      palaceLantern: {
        file: 'asset/models/palace-lantern.glb',
        bytes: lantern.buffer.byteLength,
        nodes: lantern.nodeCount,
        meshes: lantern.meshCount,
        triangles: lantern.triangleCount,
        articulatedPivots: {
          pendulum: { node: 'PalaceLanternPendulumPivot', axis: 'z', maxSwingDeg: 4.5 },
          tassel: { node: 'TasselPivot', axis: 'z', phaseDelayRad: 0.8 },
        },
      },
    },
  };

  fs.writeFileSync(path.join(MODELS_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('Generated 3 binary glTF 2.0 (.glb) 3D models in asset/models/:');
  for (const [key, info] of Object.entries(manifest.models)) {
    console.log(`  - ${key}: ${info.file} (${info.bytes} bytes, ${info.triangles} tris)`);
  }
}

main();
