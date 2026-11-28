import * as THREE from 'three';
import { ZODIAC_ASSETS } from '@asset/landscapeAssets';
import {
  evaluateGoatMotionFrame,
  GOAT_LEFT_CALIBRATION,
  GOAT_MESH_INDICES,
  GOAT_MESH_META,
  GOAT_MESH_PACKED_VERTS,
  GoatMeshDeformer,
  type EngineFrameContext,
  type GoatGazeMode,
  type GoatGazeOverride,
  type GoatMotionFrame,
  type ResolvedHeroAnchors,
} from '@animation/index';

const GOAT_SHADOW_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const GOAT_SHADOW_FRAG = /* glsl */ `
uniform float uOpacity;
varying vec2 vUv;
void main() {
  // Dual-hoof-pair grounded contact shadow (front hooves around u=0.30, hind hooves around u=0.72)
  vec2 dBody = (vUv - vec2(0.54, 0.52)) * vec2(2.05, 3.6);
  vec2 dFront = (vUv - vec2(0.30, 0.56)) * vec2(3.8, 5.2);
  vec2 dHind = (vUv - vec2(0.75, 0.52)) * vec2(3.4, 5.0);
  float soft = exp(-dot(dBody, dBody) * 1.45) * 0.48
             + exp(-dot(dFront, dFront) * 1.9) * 0.38
             + exp(-dot(dHind, dHind) * 1.9) * 0.36;
  float a = clamp(soft * uOpacity, 0.0, 0.72);
  if (a < 0.005) discard;
  vec3 col = vec3(0.07, 0.04, 0.03);
  gl_FragColor = vec4(col * a, a);
}
`;

const GOAT_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
varying vec2 vArtNorm;
void main() {
  vUv = uv;
  vArtNorm = vec2(uv.x, 1.0 - uv.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const GOAT_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uMap;
uniform float uBlink;
uniform float uSunRim;
uniform vec2 uEyeNorm;
varying vec2 vUv;
varying vec2 vArtNorm;

void main() {
  vec4 texel = texture2D(uMap, vUv);
  if (texel.a < 0.006) discard;
  vec3 rgb = texel.rgb;
  vec3 straight = rgb / max(texel.a, 0.006);

  // Restrained upper-left dawn sunlight kiss matching Concept 16 valley horizon sun (zero washout)
  if (uSunRim > 0.001) {
    float sunRim = smoothstep(0.48, 0.02, vArtNorm.x) * smoothstep(0.68, 0.04, vArtNorm.y);
    straight += vec3(0.072, 0.046, 0.016) * sunRim * uSunRim;
  }

  // Natural brief eyelid blink localized strictly to the calibrated eye ellipse (0.1995, 0.1064)
  if (uBlink > 0.01) {
    vec2 de = (vArtNorm - uEyeNorm) / vec2(0.022, 0.014);
    float eyeMask = 1.0 - smoothstep(0.55, 1.05, length(de));
    if (eyeMask > 0.001) {
      float lidDrop = smoothstep(-0.9, 0.9, de.y - (1.0 - uBlink * 2.0));
      vec3 eyelidWarm = vec3(0.84, 0.74, 0.59);
      straight = mix(straight, eyelidWarm, eyeMask * lidDrop * uBlink * 0.88);
    }
  }

  gl_FragColor = vec4(min(vec3(1.0), straight) * texel.a, texel.a);
}
`;

export interface GoatOverlayTelemetry {
  facing: 'screen-left';
  ready: boolean;
  visible: boolean;
  headPitchDeg: number;
  targetHeadPitchDeg: number;
  earFlickDeg: number;
  breathPhase: number;
  blinkAmount: number;
  gazeMode: GoatGazeMode;
  groundCssX: number;
  groundCssY: number;
  boxLeftPx: number;
  boxTopPx: number;
  boxWidthPx: number;
  boxHeightPx: number;
  hoovesCss: Record<'frontFar' | 'frontNear' | 'hindFar' | 'hindNear', { x: number; y: number }>;
}

/**
 * Pass 3 inside the SINGLE shared Hero WebGLRenderer (`HeroCreatureStage.tsx`, zero extra context!).
 * Renders the grounded, left-facing Đinh Mùi 2027 Goat Mascot atop the lower-right mossy rock plinth
 * with soft grounded contact shadow, 0.000px hoof lock, rigid head/horns upward sky gaze, delayed ear flick,
 * gentle breathing, and natural brief eye blinks.
 */
export class GoatWebGLOverlay {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.OrthographicCamera;
  public readonly deformer = new GoatMeshDeformer();

  private readonly shadowGeo: THREE.PlaneGeometry;
  private readonly shadowMat: THREE.ShaderMaterial;
  private readonly shadowMesh: THREE.Mesh;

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

  private boxLeftPx = 0;
  private boxTopPx = 0;
  private boxWidthPx = 180;
  private boxHeightPx = 192;
  private groundCssX = 0;
  private groundCssY = 0;
  private lastMotion: GoatMotionFrame | null = null;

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

    // 1. Grounded contact shadow directly beneath all 4 hooves on the mossy rock plinth
    this.shadowGeo = new THREE.PlaneGeometry(1, 1);
    this.shadowMat = new THREE.ShaderMaterial({
      vertexShader: GOAT_SHADOW_VERT,
      fragmentShader: GOAT_SHADOW_FRAG,
      uniforms: {
        uOpacity: { value: 0.78 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      premultipliedAlpha: true,
      blending: THREE.NormalBlending,
    });
    this.shadowMesh = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    this.shadowMesh.frustumCulled = false;
    this.shadowMesh.visible = false;
    this.shadowMesh.renderOrder = 1;
    this.scene.add(this.shadowMesh);

    // 2. Triangulated 2.5D Goat Mesh (410 vertices, 692 triangles, facing=screen-left)
    const count = GOAT_MESH_META.vertexCount;
    const stride = GOAT_MESH_META.vertexStride;
    const packed = GOAT_MESH_PACKED_VERTS;

    this.positionArray = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const base = i * stride;
      uvs[i * 2] = packed[base];
      uvs[i * 2 + 1] = 1 - packed[base + 1];
    }

    this.geometry = new THREE.BufferGeometry();
    this.positionAttr = new THREE.BufferAttribute(this.positionArray, 3);
    this.positionAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', this.positionAttr);
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.geometry.setIndex(new THREE.BufferAttribute(GOAT_MESH_INDICES, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: GOAT_VERTEX_SHADER,
      fragmentShader: GOAT_FRAGMENT_SHADER,
      uniforms: {
        uMap: { value: null },
        uBlink: { value: 0 },
        uSunRim: { value: 1.0 },
        uEyeNorm: {
          value: new THREE.Vector2(
            GOAT_LEFT_CALIBRATION.eyePivot.x,
            GOAT_LEFT_CALIBRATION.eyePivot.y,
          ),
        },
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
    this.mesh.renderOrder = 2;
    this.scene.add(this.mesh);

    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    loader.load(
      ZODIAC_ASSETS.goatDinhMuiLeft,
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
        this.shadowMesh.visible = this.mesh.visible;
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
  }

  public setVisibleFromConfig(layerVisible: boolean): void {
    if (this.ready && !this.disposed) {
      this.mesh.visible = layerVisible;
      this.shadowMesh.visible = layerVisible;
    }
  }

  public update(
    ctx: EngineFrameContext,
    anchors: ResolvedHeroAnchors,
    gazeOverride?: GoatGazeOverride | null,
    snapSmoothing = false,
  ): GoatMotionFrame {
    const gGround = anchors.points.goatGround;
    const goatW = Math.min(248, Math.max(128, this.stageW * GOAT_LEFT_CALIBRATION.stageWidthFrac));
    const goatH = goatW * (GOAT_LEFT_CALIBRATION.nativeHeight / GOAT_LEFT_CALIBRATION.nativeWidth);

    // Clamp cleanly inside right edge so tail/hind leg never clips while keeping hooves anchored on rock plinth
    const desiredLeft = gGround.cssX - goatW * GOAT_LEFT_CALIBRATION.stanceCenterNormX;
    const maxLeft = this.stageW - goatW - 16;
    this.boxWidthPx = goatW;
    this.boxHeightPx = goatH;
    this.boxLeftPx = Math.min(maxLeft, Math.max(this.stageW * 0.68, desiredLeft));
    this.boxTopPx = Math.min(
      this.stageH - goatH - 6,
      gGround.cssY - goatH * GOAT_LEFT_CALIBRATION.groundLineNormY,
    );
    this.groundCssX = this.boxLeftPx + goatW * GOAT_LEFT_CALIBRATION.stanceCenterNormX;
    this.groundCssY = this.boxTopPx + goatH * GOAT_LEFT_CALIBRATION.groundLineNormY;

    const eyeCssX = this.boxLeftPx + goatW * GOAT_LEFT_CALIBRATION.eyePivot.x;
    const eyeCssY = this.boxTopPx + goatH * GOAT_LEFT_CALIBRATION.eyePivot.y;

    const frame = evaluateGoatMotionFrame(
      ctx,
      eyeCssX,
      eyeCssY,
      this.stageW,
      this.stageH,
      gazeOverride,
    );
    this.lastMotion = frame;

    const vis = this.ready && frame.isLayerVisible;
    this.mesh.visible = vis;
    this.shadowMesh.visible = vis;

    if (!vis) {
      return frame;
    }

    this.deformer.evaluateNormalized(
      frame.targetHeadPitchRad,
      frame.targetEarFlickRad,
      frame.breathPhase,
      frame.breathAmplitude,
      snapSmoothing ? 0 : ctx.dtSec,
    );

    this.deformer.writeOrthoPositions3D(
      this.positionArray,
      this.stageH,
      this.boxLeftPx,
      this.boxTopPx,
      this.boxWidthPx,
      this.boxHeightPx,
    );
    this.positionAttr.needsUpdate = true;

    // Position grounded elliptical contact shadow directly beneath all 4 hooves (Y-up ortho space)
    const shadowW = goatW * 0.92;
    const shadowH = goatH * 0.14;
    const shadowCx = this.boxLeftPx + goatW * 0.54;
    const shadowCyCss = this.boxTopPx + goatH * (GOAT_LEFT_CALIBRATION.groundLineNormY + 0.008);
    this.shadowMesh.position.set(shadowCx, this.stageH - shadowCyCss, -0.5);
    this.shadowMesh.scale.set(shadowW, shadowH, 1);

    this.material.uniforms.uBlink.value = frame.blinkAmount;
    this.material.uniforms.uSunRim.value = ctx.config.lighting.enabled ? 1.0 : 0.0;
    return frame;
  }

  public getTelemetry(): GoatOverlayTelemetry {
    const h = GOAT_LEFT_CALIBRATION.hooves;
    const toCss = (pt: { x: number; y: number }) => ({
      x: Number((this.boxLeftPx + pt.x * this.boxWidthPx).toFixed(2)),
      y: Number((this.boxTopPx + pt.y * this.boxHeightPx).toFixed(2)),
    });
    return {
      facing: 'screen-left',
      ready: this.ready,
      visible: this.isVisible(),
      headPitchDeg: Number(this.deformer.getCurrentPitchDeg().toFixed(2)),
      targetHeadPitchDeg: Number((this.lastMotion?.targetHeadPitchDeg ?? 0).toFixed(2)),
      earFlickDeg: Number(this.deformer.getCurrentEarDeg().toFixed(2)),
      breathPhase: Number((this.lastMotion?.breathPhase ?? 0).toFixed(3)),
      blinkAmount: Number((this.lastMotion?.blinkAmount ?? 0).toFixed(3)),
      gazeMode: this.lastMotion?.gazeMode ?? 'neutral',
      groundCssX: Number(this.groundCssX.toFixed(1)),
      groundCssY: Number(this.groundCssY.toFixed(1)),
      boxLeftPx: Number(this.boxLeftPx.toFixed(1)),
      boxTopPx: Number(this.boxTopPx.toFixed(1)),
      boxWidthPx: Number(this.boxWidthPx.toFixed(1)),
      boxHeightPx: Number(this.boxHeightPx.toFixed(1)),
      hoovesCss: {
        frontFar: toCss(h.frontFar),
        frontNear: toCss(h.frontNear),
        hindFar: toCss(h.hindFar),
        hindNear: toCss(h.hindNear),
      },
    };
  }

  public dispose(): void {
    this.disposed = true;
    this.ready = false;
    this.mesh.visible = false;
    this.shadowMesh.visible = false;
    this.scene.remove(this.mesh);
    this.scene.remove(this.shadowMesh);
    this.geometry.dispose();
    this.material.dispose();
    this.shadowGeo.dispose();
    this.shadowMat.dispose();
    this.texture?.dispose();
    this.texture = null;
  }
}
