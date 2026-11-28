import * as THREE from 'three';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import {
  clampPhoenixRootOffset,
  evaluatePhoenixMotionFrame,
  PHOENIX_MESH_INDICES,
  PHOENIX_MESH_PACKED_VERTS,
  PHOENIX_RIG_META,
  PhoenixMeshDeformer,
  type EngineFrameContext,
  type PhoenixEntranceOverride,
  type PhoenixMotionFrame,
} from '@animation/index';

const PHOENIX_VERTEX_SHADER = /* glsl */ `
attribute float aSweepU;
attribute float aShimmerMask;
varying vec2 vUv;
varying float vSweepU;
varying float vShimmerMask;

void main() {
  vUv = uv;
  vSweepU = aSweepU;
  vShimmerMask = aShimmerMask;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const PHOENIX_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uMap;
uniform float uSweepIntensity;
uniform float uSweepPos;
uniform float uOpacity;
uniform float uSunRimIntensity;
varying vec2 vUv;
varying float vSweepU;
varying float vShimmerMask;

void main() {
  vec4 texel = texture2D(uMap, vUv);
  if (texel.a < 0.004 || uOpacity < 0.004) discard;
  vec3 rgb = texel.rgb;
  vec3 straight = rgb / max(texel.a, 0.004);
  if (uSunRimIntensity > 0.001) {
    // Subtle localized dawn sunrise warm rim along Phoenix's sun-facing left breast & underwing (no double tone-mapping!)
    float sunFace = smoothstep(0.68, 0.08, vUv.x) * smoothstep(0.92, 0.18, vUv.y);
    float warmMask = smoothstep(0.22, 0.75, straight.r);
    rgb = min(vec3(texel.a), rgb + vec3(0.095, 0.058, 0.016) * sunFace * warmMask * uSunRimIntensity * texel.a);
  }
  if (uSweepIntensity > 0.001 && vShimmerMask > 0.01) {
    float band = exp(-pow((vSweepU - uSweepPos) / 0.13, 2.0));
    float warmFeather = smoothstep(0.28, 0.80, straight.r) * smoothstep(0.14, 0.62, straight.g);
    vec3 sheen = vec3(0.40, 0.26, 0.08) * band * warmFeather * vShimmerMask * uSweepIntensity * texel.a;
    rgb = min(vec3(texel.a), rgb + sheen);
  }
  gl_FragColor = vec4(rgb * uOpacity, texel.a * uOpacity);
}
`;

/**
 * Orthographic GPU textured 2.5D Phoenix mesh rendered as Pass 2 inside the SINGLE shared Hero WebGLRenderer
 * (zero extra WebGL context!). Preserves exact supplied PHOENIX-01 sRGB colors (unlit, premultiplied alpha)
 * and renders articulated 3-joint wing flaps + tail plume lag + restrained golden feather shimmer.
 */
export class PhoenixWebGLOverlay {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.OrthographicCamera;
  public readonly deformer = new PhoenixMeshDeformer();

  private readonly geometry: THREE.BufferGeometry;
  private readonly positionArray: Float32Array;
  private readonly positionAttr: THREE.BufferAttribute;
  private readonly material: THREE.ShaderMaterial;
  private readonly mesh: THREE.Mesh;
  private texture: THREE.Texture | null = null;

  private stageW: number;
  private stageH: number;
  private ready = false;
  private disposed = false;
  private lastCycle = -1;
  private lastWingAmp = -1;
  private lastScale = -1;
  private lastStageW = -1;
  private lastStageH = -1;
  private lastMotion: PhoenixMotionFrame | null = null;

  constructor(
    renderer: THREE.WebGLRenderer,
    initW: number,
    initH: number,
    onReady: () => void,
    onError: () => void,
  ) {
    this.stageW = Math.max(320, initW);
    this.stageH = Math.max(320, initH);
    this.camera = new THREE.OrthographicCamera(0, this.stageW, this.stageH, 0, -10, 10);
    this.camera.position.z = 5;

    const count = PHOENIX_RIG_META.vertexCount;
    const stride = PHOENIX_RIG_META.vertexStride;
    const packed = PHOENIX_MESH_PACKED_VERTS;

    this.positionArray = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const shimmer = new Float32Array(count);
    const sweepU = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const base = i * stride;
      uvs[i * 2] = packed[base];
      uvs[i * 2 + 1] = 1 - packed[base + 1];
      shimmer[i] = packed[base + 12];
      sweepU[i] = packed[base + 13];
    }

    this.geometry = new THREE.BufferGeometry();
    this.positionAttr = new THREE.BufferAttribute(this.positionArray, 3);
    this.positionAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', this.positionAttr);
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.geometry.setAttribute('aShimmerMask', new THREE.BufferAttribute(shimmer, 1));
    this.geometry.setAttribute('aSweepU', new THREE.BufferAttribute(sweepU, 1));
    this.geometry.setIndex(new THREE.BufferAttribute(PHOENIX_MESH_INDICES, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: PHOENIX_VERTEX_SHADER,
      fragmentShader: PHOENIX_FRAGMENT_SHADER,
      uniforms: {
        uMap: { value: null },
        uSweepIntensity: { value: 0 },
        uSweepPos: { value: -0.25 },
        uOpacity: { value: 1.0 },
        uSunRimIntensity: { value: 1.0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      premultipliedAlpha: true,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.scene.add(this.mesh);

    this.deformer.evaluateNormalized(0, 0, 0, 0, 0);
    this.writeLayoutPositions(0, 0, 0, 1);

    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    loader.load(
      ASSET_REGISTRY.phoenix.poster,
      (tex) => {
        if (this.disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.NoColorSpace;
        tex.premultiplyAlpha = true;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = maxAniso;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;

        this.texture = tex;
        this.material.uniforms.uMap.value = tex;
        this.ready = true;
        this.mesh.visible = this.lastMotion ? this.lastMotion.isLayerVisible : true;
        onReady();
      },
      undefined,
      () => {
        if (!this.disposed) onError();
      },
    );
  }

  public isReady(): boolean {
    return this.ready && !this.disposed;
  }

  public isVisible(): boolean {
    return this.ready && !this.disposed && this.mesh.visible;
  }

  public setSize(w: number, h: number): void {
    this.stageW = Math.max(320, w);
    this.stageH = Math.max(320, h);
    this.camera.right = this.stageW;
    this.camera.top = this.stageH;
    this.camera.updateProjectionMatrix();
    this.lastStageW = -1;
  }

  /**
   * Matches Concept 16 Phoenix upper-right framing (right: 1.5%, top: 7.5%, w: min(30.5vw, 455px))
   * with safe-margin clamping so articulated wingtips & tail plumes never clip right edge or navbar.
   */
  private writeLayoutPositions(
    rootX: number,
    rootY: number,
    rootRotationRad: number,
    scale: number,
    entranceBlend = 0,
  ): void {
    const aspect = PHOENIX_RIG_META.aspectHeight / PHOENIX_RIG_META.aspectWidth;
    const viewportW = typeof window !== 'undefined' ? window.innerWidth : this.stageW;
    const baseW = Math.min(viewportW * 0.305, 455);
    const baseH = baseW * aspect;
    const baseLeft = this.stageW * (1 - 0.015) - baseW;
    const baseTop = this.stageH * 0.075;

    const scaledW = baseW * scale;
    const scaledH = baseH * scale;
    const centeredLeft = baseLeft - (scaledW - baseW) * 0.5;
    const centeredTop = baseTop - (scaledH - baseH) * 0.5;

    // Keep full wing/tail silhouette inside stage & safely below navbar (>= 62px)
    const minLeftPx = entranceBlend > 0.001 ? this.stageW * 0.48 : this.stageW * 0.55;
    const clamped = clampPhoenixRootOffset(
      rootX,
      rootY,
      centeredLeft,
      centeredTop,
      scaledW,
      scaledH,
      minLeftPx,
      62,
      this.stageW - 14,
      this.stageH - 16,
    );

    this.deformer.writeOrthoPositions3D(
      this.positionArray,
      this.stageH,
      centeredLeft + clamped.x,
      centeredTop + clamped.y,
      scaledW,
      scaledH,
      rootRotationRad,
    );
    this.positionAttr.needsUpdate = true;
  }

  public update(ctx: EngineFrameContext, entranceOverride?: PhoenixEntranceOverride | null): PhoenixMotionFrame {
    const frame = evaluatePhoenixMotionFrame(ctx, entranceOverride);
    this.lastMotion = frame;
    this.mesh.visible = this.ready && frame.isLayerVisible && frame.opacity > 0.004;

    if (!this.ready || !frame.isLayerVisible) {
      return frame;
    }

    const geometryDirty =
      frame.isAnimationActive ||
      frame.entranceBlend > 0.001 ||
      this.lastCycle !== frame.cycle ||
      this.lastWingAmp !== frame.wingAmplitude ||
      this.lastScale !== frame.scale ||
      this.lastStageW !== this.stageW ||
      this.lastStageH !== this.stageH;

    if (geometryDirty) {
      this.deformer.evaluateNormalized(
        frame.cycle,
        frame.flapPhase,
        frame.wingAmplitude,
        frame.tailAmplitude,
        frame.headNodRad,
      );
      this.writeLayoutPositions(
        frame.rootX,
        frame.rootY,
        frame.rootRotationRad,
        frame.scale,
        frame.entranceBlend,
      );
      this.lastCycle = frame.cycle;
      this.lastWingAmp = frame.wingAmplitude;
      this.lastScale = frame.scale;
      this.lastStageW = this.stageW;
      this.lastStageH = this.stageH;
    }

    this.material.uniforms.uSweepIntensity.value = frame.lightSweepIntensity;
    this.material.uniforms.uSweepPos.value = frame.lightSweepPos;
    this.material.uniforms.uOpacity.value = frame.opacity;
    this.material.uniforms.uSunRimIntensity.value = ctx.config.lighting.enabled ? 1.0 : 0.0;
    return frame;
  }

  public setVisibleFromConfig(layerVisible: boolean): void {
    if (this.ready && !this.disposed) {
      this.mesh.visible = layerVisible;
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.ready = false;
    this.mesh.visible = false;
    this.scene.remove(this.mesh);
    this.geometry.dispose();
    this.material.dispose();
    this.texture?.dispose();
    this.texture = null;
  }
}
