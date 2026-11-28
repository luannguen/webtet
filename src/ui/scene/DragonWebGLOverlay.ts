import * as THREE from 'three';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import {
  clampDragonRootOffset,
  DRAGON_MESH_INDICES,
  DRAGON_MESH_PACKED_VERTS,
  DRAGON_RIG_META,
  DragonMeshDeformer,
  evaluateDragonMotionFrame,
  type DragonEntranceOverride,
  type DragonMotionFrame,
  type EngineFrameContext,
} from '@animation/index';

const DRAGON_VERTEX_SHADER = /* glsl */ `
attribute float aSpineU;
attribute float aBodyMask;
varying vec2 vUv;
varying float vSpineU;
varying float vBodyMask;

void main() {
  vUv = uv;
  vSpineU = aSpineU;
  vBodyMask = aBodyMask;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const DRAGON_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uMap;
uniform float uSweepIntensity;
uniform float uSweepPos;
uniform float uOpacity;
uniform float uSunRimIntensity;
varying vec2 vUv;
varying float vSpineU;
varying float vBodyMask;

void main() {
  vec4 texel = texture2D(uMap, vUv);
  if (texel.a < 0.004 || uOpacity < 0.004) discard;
  vec3 rgb = texel.rgb;
  vec3 straight = rgb / max(texel.a, 0.004);
  if (uSunRimIntensity > 0.001) {
    // Subtle localized dawn sunrise warm kiss along Dragon's sun-facing right-lower belly/jaw (no double tone-mapping!)
    float sunFace = smoothstep(0.35, 0.94, vUv.x) * smoothstep(0.88, 0.16, vUv.y);
    float goldMask = smoothstep(0.18, 0.72, straight.r);
    rgb = min(vec3(texel.a), rgb + vec3(0.095, 0.062, 0.018) * sunFace * goldMask * uSunRimIntensity * texel.a);
  }
  if (uSweepIntensity > 0.001 && vBodyMask > 0.01) {
    float band = exp(-pow((vSpineU - uSweepPos) / 0.115, 2.0));
    float goldCrest = smoothstep(0.24, 0.72, straight.r) * smoothstep(0.14, 0.56, straight.g);
    vec3 shimmer = vec3(0.38, 0.27, 0.09) * band * goldCrest * vBodyMask * uSweepIntensity * texel.a;
    rgb = min(vec3(texel.a), rgb + shimmer);
  }
  gl_FragColor = vec4(rgb * uOpacity, texel.a * uOpacity);
}
`;

/**
 * Orthographic GPU textured 2.5D dragon mesh rendered inside the single shared Hero WebGLRenderer.
 * Preserves exact approved DRAGON-02 sRGB colors (unlit, no tone mapping, premultiplied alpha)
 * and renders strictly before the 3D phoenix pass with depth-only clear between passes.
 */
export class DragonWebGLOverlay {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.OrthographicCamera;
  public readonly deformer = new DragonMeshDeformer();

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
  private lastAmp = -1;
  private lastScale = -1;
  private lastStageW = -1;
  private lastStageH = -1;
  private lastMotion: DragonMotionFrame | null = null;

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

    const count = DRAGON_RIG_META.vertexCount;
    const stride = DRAGON_RIG_META.vertexStride;
    const packed = DRAGON_MESH_PACKED_VERTS;

    this.positionArray = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const spineU = new Float32Array(count);
    const bodyMask = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const base = i * stride;
      uvs[i * 2] = packed[base];
      uvs[i * 2 + 1] = 1 - packed[base + 1];
      spineU[i] = packed[base + 2];
      bodyMask[i] = packed[base + 11];
    }

    this.geometry = new THREE.BufferGeometry();
    this.positionAttr = new THREE.BufferAttribute(this.positionArray, 3);
    this.positionAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', this.positionAttr);
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.geometry.setAttribute('aSpineU', new THREE.BufferAttribute(spineU, 1));
    this.geometry.setAttribute('aBodyMask', new THREE.BufferAttribute(bodyMask, 1));
    this.geometry.setIndex(new THREE.BufferAttribute(DRAGON_MESH_INDICES, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: DRAGON_VERTEX_SHADER,
      fragmentShader: DRAGON_FRAGMENT_SHADER,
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

    // Pre-populate neutral rest geometry immediately
    this.deformer.evaluateNormalized(0, 0, 0, 0);
    this.writeLayoutPositions(0, 0, 0, 1);

    // Load exact approved DRAGON-02 hero artwork (1200x645 RGBA WebP)
    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    loader.load(
      ASSET_REGISTRY.dragon.poster,
      (tex) => {
        if (this.disposed) {
          tex.dispose();
          return;
        }
        // Raw sRGB pass-through with premultiplied alpha prevents ACES color shift and whisker dark halos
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
    this.lastStageW = -1; // force geometry relayout on next update
  }

  /**
   * Computes exact pixel box matching Concept 16 Dragon composition (left: 33.5%, top: 6.8%, w: min(35.5vw, 575px)),
   * applies clamped rigid root offset, and writes deformed vertices in-place.
   */
  private writeLayoutPositions(
    rootX: number,
    rootY: number,
    rootRotationRad: number,
    scale: number,
    entranceBlend = 0,
  ): void {
    const aspect = DRAGON_RIG_META.aspectHeight / DRAGON_RIG_META.aspectWidth;
    const viewportW = typeof window !== 'undefined' ? window.innerWidth : this.stageW;
    const baseW = Math.min(viewportW * 0.355, 575);
    const baseH = baseW * aspect;
    const baseLeft = this.stageW * 0.335;
    const baseTop = this.stageH * 0.068;

    const scaledW = baseW * scale;
    const scaledH = baseH * scale;
    const centeredLeft = baseLeft - (scaledW - baseW) * 0.5;
    const centeredTop = baseTop - (scaledH - baseH) * 0.5;

    // During ambient mode protect left headline/CTA safe zone; during one-shot ENTRANCE-01 allow lower-left corridor launch!
    const ambientMinLeft = this.stageW < 1160 ? this.stageW * 0.345 : this.stageW * 0.315;
    const safeMinLeft = entranceBlend > 0.001 ? ambientMinLeft * (1 - entranceBlend) + 12 * entranceBlend : ambientMinLeft;
    const safeMinTop = 58;
    const clamped = clampDragonRootOffset(
      rootX,
      rootY,
      centeredLeft,
      centeredTop,
      scaledW,
      scaledH,
      safeMinLeft,
      safeMinTop,
      this.stageW - 12,
      this.stageH - 12,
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

  public update(ctx: EngineFrameContext, entranceOverride?: DragonEntranceOverride | null): DragonMotionFrame {
    const frame = evaluateDragonMotionFrame(ctx, entranceOverride);
    this.lastMotion = frame;
    this.mesh.visible = this.ready && frame.isLayerVisible && frame.opacity > 0.004;

    if (!this.ready || !frame.isLayerVisible) {
      return frame;
    }

    const geometryDirty =
      frame.isAnimationActive ||
      frame.entranceBlend > 0.001 ||
      this.lastCycle !== frame.cycle ||
      this.lastAmp !== frame.warpAmplitude ||
      this.lastScale !== frame.scale ||
      this.lastStageW !== this.stageW ||
      this.lastStageH !== this.stageH;

    if (geometryDirty) {
      this.deformer.evaluateNormalized(
        frame.cycle,
        frame.warpAmplitude,
        frame.targetHeadPitchRad,
        ctx.dtSec,
      );
      this.writeLayoutPositions(
        frame.rootX,
        frame.rootY,
        frame.rootRotationRad,
        frame.scale,
        frame.entranceBlend,
      );
      this.lastCycle = frame.cycle;
      this.lastAmp = frame.warpAmplitude;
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
