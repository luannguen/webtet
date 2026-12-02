import * as THREE from 'three';
import { ATMOSPHERE_ASSETS, LANDSCAPE_ASSETS } from '@asset/landscapeAssets';
import {
  getCameraPoseForPreset,
  getRenderBudgetProfile,
  HERO_WORLD_ANCHORS,
  sampleFrameWind,
  type EngineFrameContext,
  type EntranceSnapshot,
  type HeroCameraPreset,
  type Vec3Tuple,
} from '@animation/index';
import { RIVER_WATER_FRAG, RIVER_WATER_VERT } from './shaders/riverWaterShader';
import {
  DAWN_SUN_SHAFTS_FRAG,
  VALLEY_ATMOSPHERE_VERT,
  VALLEY_FOG_BAND_FRAG,
} from './shaders/valleyAtmosphereShader';

const DAWN_SKY_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const DAWN_SKY_FRAG = /* glsl */ `
uniform vec2 uSunUv;
uniform float uTime;
uniform float uLightGain;
varying vec2 vUv;

void main() {
  float y = clamp(vUv.y, 0.0, 1.0);
  float x = clamp(vUv.x, 0.0, 1.0);
  float lg = clamp(uLightGain, 0.0, 1.0);

  // Rich Concept 16 sky palette: deep imperial crimson-plum upper-left -> rose-vermilion mid -> warm golden-peach horizon
  vec3 zenithLeft = vec3(0.20, 0.024, 0.056);
  vec3 zenithRight = vec3(0.36, 0.095, 0.165);
  vec3 midSky = mix(vec3(0.56, 0.22, 0.21), vec3(0.74, 0.31, 0.23), lg);
  vec3 horizonAmber = mix(vec3(0.76, 0.56, 0.38), vec3(0.99, 0.75, 0.40), lg);
  vec3 sunRimGold = vec3(1.0, 0.93, 0.68);

  vec3 zenith = mix(zenithLeft, zenithRight, smoothstep(0.14, 0.90, x));
  vec3 col = mix(horizonAmber, midSky, smoothstep(0.38, 0.65, y));
  col = mix(col, zenith, smoothstep(0.56, 0.92, y));

  // Crisp soft-edge solar disc + controlled golden-peach sunrise aura strictly at projected uSunUv (0 white blowout!)
  vec2 d = (vUv - uSunUv) * vec2(1.98, 1.0);
  float distSq = dot(d, d);
  float sunDisc = smoothstep(0.00058, 0.00018, distSq);
  float sunCoreGlow = exp(-distSq * 320.0);
  float sunHalo = exp(-distSq * 24.0);
  float horizonBand = exp(-pow((y - uSunUv.y) / 0.14, 2.0)) * smoothstep(0.20, 0.54, x) * smoothstep(0.98, 0.68, x);

  col = mix(col, sunRimGold, clamp((sunHalo * 0.58 + horizonBand * 0.28) * mix(0.22, 1.0, lg), 0.0, 0.72));
  col += vec3(1.0, 0.96, 0.78) * (sunCoreGlow * 0.44 + sunDisc * 0.72) * mix(0.32, 1.0, lg);

  // Layered jade-emerald hillside floor below horizon (eliminates flat dark teal patch behind Goat!)
  float hillUndulation = 0.43 + sin(x * 7.2 + 0.8) * 0.022 + cos(x * 13.5) * 0.011;
  vec3 farBankJade = vec3(0.14, 0.29, 0.27);
  vec3 rightHillForest = vec3(0.16, 0.32, 0.28);
  vec3 nearBankEarth = vec3(0.11, 0.14, 0.11);
  vec3 valleyFloor = mix(nearBankEarth, farBankJade, smoothstep(0.16, 0.42, y));
  float rightTerrainMask = smoothstep(0.56, 0.84, x) * smoothstep(0.54, 0.32, y);
  valleyFloor = mix(valleyFloor, rightHillForest, rightTerrainMask * 0.72);
  valleyFloor += vec3(0.08, 0.06, 0.02) * smoothstep(0.28, 0.44, y) * lg;

  col = mix(valleyFloor, col, smoothstep(hillUndulation - 0.07, hillUndulation + 0.06, y));

  col *= 1.0 + sin(uTime * 0.35) * 0.010;
  gl_FragColor = vec4(min(vec3(1.0), col), 1.0);
}
`;

const SUN_DISC_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SUN_DISC_FRAG = /* glsl */ `
uniform float uLightGain;
uniform float uTime;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - vec2(0.5)) * 2.0;
  float r = length(p);
  if (r > 1.0) discard;
  float pulse = 0.96 + 0.04 * sin(uTime * 0.65);
  // Crisp golden-white solar disc (~3% viewport diameter) + soft warm peach corona, zero full-screen washout!
  float coreDisc = smoothstep(0.165, 0.105, r);
  float innerGlow = exp(-r * r * 18.0);
  float outerCorona = exp(-r * r * 4.2) * (1.0 - smoothstep(0.72, 1.0, r));
  float lg = clamp(uLightGain, 0.0, 1.0);
  vec3 col = vec3(1.0, 0.985, 0.90) * coreDisc * 0.92 * mix(0.25, 1.0, lg)
           + vec3(1.0, 0.91, 0.62) * innerGlow * 0.56 * lg * pulse
           + vec3(1.0, 0.74, 0.36) * outerCorona * 0.28 * lg;
  float a = clamp(coreDisc * 0.92 + innerGlow * 0.52 + outerCorona * 0.24, 0.0, 1.0) * mix(0.20, 1.0, lg);
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
}
`;

const UNLIT_ALPHA_VERT = /* glsl */ `
varying vec2 vUv;
varying float vCamDist;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vCamDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

const UNLIT_ALPHA_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uOpacity;
uniform vec3 uFogColor;
uniform float uFogStart;
uniform float uFogEnd;
uniform float uFogStrength;
uniform vec4 uEdgeFade;    // (left, bottom, right, top) smooth edge grounding/feathered integration
uniform float uSunRim;     // subtle directional dawn sunlight warmth (-1..+1: + left rim, - right rim)
uniform float uGroundAO;   // subtle base grounding darkening along bottom contact edge
uniform float uWarmWindow; // localized warm interior window/lantern glow on Đình Làng pavilion
varying vec2 vUv;
varying float vCamDist;

void main() {
  vec4 texel = texture2D(uMap, vUv);
  if (texel.a < 0.008) discard;

  float ef = 1.0;
  if (uEdgeFade.x > 0.001) ef *= smoothstep(0.0, uEdgeFade.x, vUv.x);
  if (uEdgeFade.y > 0.001) ef *= smoothstep(0.0, uEdgeFade.y, vUv.y);
  if (uEdgeFade.z > 0.001) ef *= smoothstep(1.0, 1.0 - uEdgeFade.z, vUv.x);
  if (uEdgeFade.w > 0.001) ef *= smoothstep(1.0, 1.0 - uEdgeFade.w, vUv.y);
  if (ef < 0.006) discard;

  float fogT = clamp((vCamDist - uFogStart) / max(1.0, uFogEnd - uFogStart), 0.0, 1.0) * uFogStrength;
  vec3 straight = texel.rgb / max(texel.a, 0.008);

  // Subtle unified dawn sunlight rim from valley center-horizon (no double tone-mapping!)
  if (abs(uSunRim) > 0.001) {
    float side = uSunRim > 0.0 ? smoothstep(0.68, 0.04, vUv.x) : smoothstep(0.32, 0.96, vUv.x);
    float upper = smoothstep(0.18, 0.92, vUv.y);
    straight += vec3(0.09, 0.056, 0.018) * side * upper * abs(uSunRim);
  }
  // Localized warm window & colonnade lantern radiance strictly under pavilion eaves
  if (uWarmWindow > 0.001) {
    float winY = smoothstep(0.14, 0.25, vUv.y) * smoothstep(0.49, 0.35, vUv.y);
    float winX = smoothstep(0.15, 0.28, vUv.x) * smoothstep(0.86, 0.72, vUv.x);
    float warmMask = smoothstep(0.32, 0.72, straight.r) * smoothstep(0.18, 0.56, straight.g);
    straight += vec3(0.24, 0.14, 0.03) * winY * winX * (0.45 + 0.55 * warmMask) * uWarmWindow;
  }
  // Ground contact ambient occlusion at base edge of buildings/rocks/banks
  if (uGroundAO > 0.001) {
    float ao = mix(1.0 - uGroundAO, 1.0, smoothstep(0.02, 0.24, vUv.y));
    straight *= ao;
  }

  vec3 blended = mix(min(vec3(1.0), straight), uFogColor, fogT);
  float a = texel.a * uOpacity * ef;
  gl_FragColor = vec4(blended * a, a);
}
`;

const CONTACT_SHADOW_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const CONTACT_SHADOW_FRAG = /* glsl */ `
uniform float uOpacity;
varying vec2 vUv;
void main() {
  vec2 d = (vUv - vec2(0.5, 0.5)) * vec2(2.05, 2.35);
  float s = exp(-dot(d, d) * 2.1);
  float a = s * uOpacity;
  if (a < 0.005) discard;
  vec3 col = vec3(0.05, 0.03, 0.03);
  gl_FragColor = vec4(col * a, a);
}
`;

/**
 * LX-V2-LANDSCAPE-01 (v2.5.6) — Real Selective Perspective 3D Hybrid Vietnamese Landscape Pass.
 * Renders as Pass 0 inside the SINGLE shared `WebGLRenderer` of `HeroCreatureStage.tsx` (zero extra context!).
 *
 * Every visual element is textured with clean native RGBA artwork derived from `01-environment-source.png`
 * mapped onto genuinely sculpted 3D perspective meshes (curved horizon amphitheater, displaced 3D karst ridge mesh,
 * recessed curved 3D river valley channel, 3D sloped terraced riverbank, arched 3D stone bridge geometry,
 * 3D layered Đình Làng pavilion architecture, and 3D foreground mossy rock banks) — ZERO untextured plastic blocks!
 */
export class HeroLandscapePass {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.PerspectiveCamera;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];
  private readonly wireframeTargets: THREE.Mesh[] = [];
  private readonly litReliefMats: { mat: THREE.ShaderMaterial; baseSunRim: number; baseWarmWindow: number }[] = [];

  private readonly skyMat: THREE.ShaderMaterial;
  private readonly sunDiscMesh: THREE.Mesh;
  private readonly sunDiscMat: THREE.ShaderMaterial;
  private readonly boatGroup = new THREE.Group();
  private readonly riverMesh: THREE.Mesh;
  private readonly riverMat: THREE.ShaderMaterial;
  private readonly farFogMesh: THREE.Mesh;
  private readonly farFogMat: THREE.ShaderMaterial;
  private readonly sunShaftsMesh: THREE.Mesh;
  private readonly sunShaftsMat: THREE.ShaderMaterial;
  private readonly atmosphereDriftItems: {
    mesh: THREE.Mesh;
    mat: THREE.ShaderMaterial;
    baseX: number;
    baseY: number;
    driftAmpX: number;
    periodSec: number;
    phase: number;
    baseOpacity: number;
    isCloud: boolean;
  }[] = [];
  private readonly projVec = new THREE.Vector3();

  private stageW: number;
  private stageH: number;
  private cameraPreset: HeroCameraPreset = 'default';
  private smoothedPtrX = 0;
  private smoothedPtrY = 0;
  private smoothedScrollExit = 0;
  private loadedTextures = 0;
  private failedTextures = 0;
  private totalTrackedTextures = 0;
  private ready = false;
  private disposed = false;
  private visible = true;

  private readonly onReadyCb: () => void;
  private readonly onErrorCb?: () => void;

  constructor(
    renderer: THREE.WebGLRenderer,
    initW: number,
    initH: number,
    onReady: () => void,
    onError?: () => void,
  ) {
    this.stageW = Math.max(320, initW);
    this.stageH = Math.max(320, initH);
    this.onReadyCb = onReady;
    this.onErrorCb = onError;

    const camSpec = HERO_WORLD_ANCHORS.camera;
    this.camera = new THREE.PerspectiveCamera(
      camSpec.fovDeg,
      this.stageW / this.stageH,
      camSpec.near,
      camSpec.far,
    );
    this.camera.position.set(camSpec.basePos.x, camSpec.basePos.y, camSpec.basePos.z);
    this.camera.lookAt(camSpec.baseTarget.x, camSpec.baseTarget.y, camSpec.baseTarget.z);
    this.camera.updateMatrixWorld(true);

    // 1. Warm Dawn Sky Plane (z = -66) with unified HERO_WORLD_ANCHORS.sunHorizon projection
    const skyGeo = this.trackGeo(new THREE.PlaneGeometry(156, 76));
    this.skyMat = this.trackMat(
      new THREE.ShaderMaterial({
        vertexShader: DAWN_SKY_VERT,
        fragmentShader: DAWN_SKY_FRAG,
        uniforms: {
          uSunUv: { value: new THREE.Vector2(0.583, 0.566) },
          uTime: { value: 0 },
          uLightGain: { value: 1.0 },
        },
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    skyMesh.position.set(0, 4.5, -66);
    skyMesh.renderOrder = -10;
    skyMesh.matrixAutoUpdate = false;
    skyMesh.updateMatrix();
    this.scene.add(skyMesh);

    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    // 2. Far Dawn Mountain Ridges aligned so baked sunrise saddle coincides 1:1 with HERO_WORLD_ANCHORS.sunHorizon!
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.farMountainsDawn, {
      width: 82,
      height: 12.6,
      segX: 28,
      segY: 4,
      x: 2.82,
      y: 5.82,
      z: -53.5,
      displace: (lx, _ly) => ({ dz: lx * lx * 3.4, dy: 0 }),
      fogStrength: 0.12,
      edgeFade: [0.06, 0.24, 0.02, 0],
      sunRim: 0.30,
      renderOrder: 1,
    });

    // 2b. Unified Crisp Golden-White Sunrise Disc & Soft Dawn Corona strictly centered on HERO_WORLD_ANCHORS.sunHorizon
    const sunDiscGeo = this.trackGeo(new THREE.PlaneGeometry(16.5, 16.5));
    this.sunDiscMat = this.trackMat(
      new THREE.ShaderMaterial({
        vertexShader: SUN_DISC_VERT,
        fragmentShader: SUN_DISC_FRAG,
        uniforms: {
          uLightGain: { value: 1.0 },
          uTime: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.sunDiscMesh = new THREE.Mesh(sunDiscGeo, this.sunDiscMat);
    this.sunDiscMesh.position.set(10.85, 7.82, -51.6);
    this.sunDiscMesh.renderOrder = 1;
    this.scene.add(this.sunDiscMesh);

    // 3. Mid Forested Karst Limestone Peaks on Real 3D Displaced Ridge Relief Mesh (z = -35.2)
    // Lowered cleanly below sunrise saddle so solar disc shines unobstructed above ridge valley (Concept 16)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.midLimestoneHills, {
      width: 58,
      height: 7.4,
      segX: 36,
      segY: 8,
      x: 2.2,
      y: 1.55,
      z: -35.2,
      displace: (lx, ly) => {
        const peakBulge = (Math.sin(lx * 4.5 + 0.6) * 0.5 + 0.5) * 1.35 * (1.0 - Math.abs(ly) * 0.6);
        const valleyRecess = -1.6 * Math.exp(-Math.pow((lx - 0.14) / 0.34, 2));
        return { dz: peakBulge + valleyRecess + lx * lx * 1.5, dy: peakBulge * 0.16 };
      },
      fogStrength: 0.14,
      edgeFade: [0.06, 0.24, 0.02, 0],
      sunRim: 0.38,
      renderOrder: 2,
    });

    // 3b. Right-Edge Forested Ridge Extension filling mountain continuity cleanly behind Đình Làng & Goat to x=1.0
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.midLimestoneHills, {
      width: 26,
      height: 7.2,
      segX: 14,
      segY: 4,
      x: 16.2,
      y: 1.35,
      z: -33.4,
      displace: (lx, _ly) => ({ dz: lx * lx * 1.1, dy: 0 }),
      fogStrength: 0.15,
      edgeFade: [0.22, 0.28, 0.0, 0.06],
      sunRim: 0.34,
      renderOrder: 2,
    });

    // 4. Recessed Winding 3D River Valley Channel Plane with LX-V2-WATER-01 Custom GLSL Water Shader
    const riverBuilt = this.buildRiverChannelMesh(loader, maxAniso);
    this.riverMesh = riverBuilt.mesh;
    this.riverMat = riverBuilt.mat;

    // 5. Sunlit Vietnamese Village & Terraced Fields on Sloped 3D Bank Geometry (z = -24.2)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.villageTerracesBank, {
      width: 23.0,
      height: 6.8,
      segX: 22,
      segY: 10,
      x: -4.4,
      y: -0.22,
      z: -24.2,
      displace: (lx, ly) => ({ dz: -ly * 2.1 + (1.0 - lx) * 0.65, dy: ly * 0.25 }),
      fogStrength: 0.10,
      edgeFade: [0.08, 0.14, 0.08, 0],
      sunRim: -0.25,
      groundAO: 0.22,
      renderOrder: 4,
    });

    // 5b. Continuous Right-Bank Verdant Terrace Extension anchoring Đình Làng & Goat hillside cleanly to right edge
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.villageTerracesBank, {
      width: 19.2,
      height: 6.8,
      segX: 12,
      segY: 4,
      x: 14.8,
      y: -1.68,
      z: -22.2,
      displace: (lx, ly) => ({ dz: -ly * 1.4 + lx * 0.4, dy: 0 }),
      fogStrength: 0.12,
      edgeFade: [0.22, 0.36, 0.0, 0.14],
      sunRim: 0.38,
      groundAO: 0.28,
      renderOrder: 4,
    });

    // 6. Lakeside Gazebo tucked on mid-left water bend (z = -20.6)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.lakesideGazebo, {
      width: 4.5,
      height: 3.2,
      segX: 6,
      segY: 4,
      x: -4.3,
      y: -1.45,
      z: -20.6,
      displace: (lx) => ({ dz: (1.0 - lx * lx) * 0.35, dy: 0 }),
      fogStrength: 0.08,
      edgeFade: [0.04, 0.10, 0.04, 0],
      sunRim: -0.25,
      groundAO: 0.22,
      renderOrder: 5,
    });

    // 7. Peach Blossom Tree seated BEHIND the Đình Làng Pavilion (z = -21.8 -> true parallax depth!)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.peachTree, {
      width: 6.2,
      height: 3.8,
      segX: 6,
      segY: 4,
      x: 9.4,
      y: 0.25,
      z: -21.8,
      displace: (lx) => ({ dz: (1.0 - lx * lx) * 0.4, dy: 0 }),
      fogStrength: 0.10,
      edgeFade: [0.06, 0.12, 0.06, 0],
      sunRim: 0.35,
      renderOrder: 5,
    });

    // 7b. Soft Grounded Contact Shadow beneath Đình Làng Pavilion & Stone Bridge abutments
    this.addContactShadow(HERO_WORLD_ANCHORS.pavilionCenter.x, HERO_WORLD_ANCHORS.pavilionCenter.y - 1.75, -19.5, 11.2, 1.9, 0.48, 5);
    this.addContactShadow(HERO_WORLD_ANCHORS.stoneBridge.x, HERO_WORLD_ANCHORS.stoneBridge.y - 0.78, -18.0, 6.8, 1.2, 0.42, 6);

    // 8. Traditional Vietnamese Đình Làng Pavilion on Curved 3D Architectural Relief Mesh (z = -19.2)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.dinhLangPavilion, {
      width: 10.4,
      height: 5.1,
      segX: 16,
      segY: 10,
      x: HERO_WORLD_ANCHORS.pavilionCenter.x,
      y: HERO_WORLD_ANCHORS.pavilionCenter.y + 0.42,
      z: HERO_WORLD_ANCHORS.pavilionCenter.z,
      displace: (lx, ly) => {
        const hallDepth = (1.0 - Math.min(1, lx * lx)) * 0.85;
        const eaveFlare = ly > 0.1 ? lx * lx * 0.55 : 0;
        const stairForward = ly < -0.45 ? (1.0 - Math.min(1, lx * lx * 2.2)) * 0.45 : 0;
        return { dz: hallDepth + eaveFlare + stairForward, dy: 0 };
      },
      fogStrength: 0.05,
      edgeFade: [0.03, 0.06, 0.02, 0],
      sunRim: 0.42,
      groundAO: 0.24,
      warmWindow: 0.82,
      renderOrder: 6,
    });

    // 9. Stone Arch Bridge on Real 3D Arched Span Geometry seated across the River Channel (z = -17.8)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.stoneArchBridge, {
      width: 6.5,
      height: 2.04,
      segX: 16,
      segY: 6,
      x: HERO_WORLD_ANCHORS.stoneBridge.x,
      y: HERO_WORLD_ANCHORS.stoneBridge.y,
      z: HERO_WORLD_ANCHORS.stoneBridge.z,
      displace: (lx, _ly) => ({ dz: (1.0 - lx * lx) * 0.65, dy: (1.0 - lx * lx) * 0.08 }),
      fogStrength: 0.04,
      edgeFade: [0.04, 0.06, 0.04, 0],
      sunRim: 0.32,
      groundAO: 0.18,
      renderOrder: 7,
    });

    // 10. Wooden River Sampan Boat floating calmly on the River Channel (z = -16.4) + grounded water contact shadow
    this.addContactShadow(0, -0.58, -0.05, 3.1, 0.68, 0.42, 7, this.boatGroup);
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.riverBoat, {
      width: 3.55,
      height: 1.55,
      segX: 4,
      segY: 2,
      x: 0,
      y: 0,
      z: 0,
      displace: () => ({ dz: 0, dy: 0 }),
      fogStrength: 0.04,
      sunRim: -0.25,
      groundAO: 0.15,
      renderOrder: 8,
      parent: this.boatGroup,
      trackWireframe: false,
    });
    this.boatGroup.position.set(-1.65, -2.02, -16.4);
    this.scene.add(this.boatGroup);

    // 10b. Peach Blossom Foliage framing right edge beside Đình Làng pavilion (eliminates flat green edge behind Goat!)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.peachTree, {
      width: 6.2,
      height: 3.9,
      segX: 6,
      segY: 4,
      x: 15.4,
      y: -0.55,
      z: -18.2,
      displace: (lx) => ({ dz: (1.0 - lx * lx) * 0.35, dy: 0 }),
      fogStrength: 0.06,
      edgeFade: [0.10, 0.14, 0.0, 0],
      sunRim: 0.42,
      groundAO: 0.18,
      renderOrder: 7,
    });

    // 11. Mid-Right Blossoming Apricot Trees framing bank beside bridge & goat terrace (z = -13.6)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.apricotTree, {
      width: 4.5,
      height: 2.85,
      segX: 6,
      segY: 4,
      x: 6.75,
      y: -2.42,
      z: -13.6,
      displace: (lx) => ({ dz: (1.0 - lx * lx) * 0.35, dy: 0 }),
      fogStrength: 0.03,
      edgeFade: [0.05, 0.14, 0.05, 0],
      sunRim: 0.36,
      groundAO: 0.2,
      renderOrder: 9,
    });
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.apricotTree, {
      width: 5.8,
      height: 3.55,
      segX: 6,
      segY: 4,
      x: 13.7,
      y: -3.05,
      z: -12.8,
      displace: (lx) => ({ dz: (1.0 - lx * lx) * 0.32, dy: 0 }),
      fogStrength: 0.03,
      edgeFade: [0.14, 0.22, 0.0, 0],
      sunRim: 0.40,
      groundAO: 0.22,
      renderOrder: 9,
    });

    // 12. Near Lower-Left Mossy Bank Outcrop (Dragon Ground Emergence Anchor at z = -11.4, feathered base -> zero floating rock!)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.mossyRocksTall, {
      width: 5.8,
      height: 2.1,
      segX: 12,
      segY: 6,
      x: HERO_WORLD_ANCHORS.groundLaunch.x + 0.15,
      y: HERO_WORLD_ANCHORS.groundLaunch.y - 0.15,
      z: HERO_WORLD_ANCHORS.groundLaunch.z,
      displace: (lx, ly) => ({ dz: (1.0 - lx * lx) * 0.72 - ly * 0.4, dy: 0 }),
      fogStrength: 0.02,
      edgeFade: [0.16, 0.34, 0.14, 0],
      sunRim: -0.25,
      groundAO: 0.36,
      renderOrder: 10,
    });

    // 13. Near Lower-Right Continuous Wide Mossy Rock Bank (Seats Left-Facing Đinh Mùi Goat at z = -11.0, integrated to edge!)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.mossyRocksWide, {
      width: 11.2,
      height: 2.65,
      segX: 16,
      segY: 6,
      x: HERO_WORLD_ANCHORS.goatGround.x - 0.45,
      y: HERO_WORLD_ANCHORS.goatGround.y - 0.42,
      z: HERO_WORLD_ANCHORS.goatGround.z,
      displace: (lx, ly) => ({ dz: (1.0 - lx * lx) * 0.85 - ly * 0.55, dy: 0 }),
      fogStrength: 0.02,
      edgeFade: [0.16, 0.28, 0.0, 0],
      sunRim: 0.42,
      groundAO: 0.32,
      renderOrder: 10,
    });

    // 14. Near Riverbank Reeds & Wildflowers tying center-right bank & far-right hillside into goat mossy terrace
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.riverReeds, {
      width: 6.8,
      height: 2.35,
      segX: 10,
      segY: 4,
      x: 5.6,
      y: -3.88,
      z: -10.4,
      displace: (lx) => ({ dz: (1.0 - lx * lx) * 0.45, dy: 0 }),
      fogStrength: 0.02,
      edgeFade: [0.14, 0.28, 0.12, 0],
      sunRim: 0.34,
      groundAO: 0.28,
      renderOrder: 11,
    });
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.riverReeds, {
      width: 7.2,
      height: 2.5,
      segX: 8,
      segY: 4,
      x: 13.2,
      y: -4.05,
      z: -11.4,
      displace: (lx) => ({ dz: (1.0 - lx * lx) * 0.35, dy: 0 }),
      fogStrength: 0.02,
      edgeFade: [0.16, 0.24, 0.0, 0],
      sunRim: 0.36,
      groundAO: 0.26,
      renderOrder: 9,
    });

    // 15. LX-V2-ATMOSPHERE-01: Narrow Low-Valley Depth Fog Band (z = -42, strictly below solar disc!)
    const farFogGeo = this.trackGeo(new THREE.PlaneGeometry(66, 8.2));
    this.farFogMat = this.trackMat(
      new THREE.ShaderMaterial({
        vertexShader: VALLEY_ATMOSPHERE_VERT,
        fragmentShader: VALLEY_FOG_BAND_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.38 },
          uColorWarm: { value: new THREE.Color(0xffe4ad) },
          uColorCool: { value: new THREE.Color(0x9fbdb9) },
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        premultipliedAlpha: true,
      }),
    );
    this.farFogMesh = new THREE.Mesh(farFogGeo, this.farFogMat);
    this.farFogMesh.position.set(2.0, 1.55, -42.5);
    this.farFogMesh.renderOrder = 2;
    this.farFogMesh.matrixAutoUpdate = false;
    this.farFogMesh.updateMatrix();
    this.scene.add(this.farFogMesh);

    // 16. LX-V2-ATMOSPHERE-01: Crepuscular Sun Shafts strictly locked to HERO_WORLD_ANCHORS.sunHorizon
    const shaftsGeo = this.trackGeo(new THREE.PlaneGeometry(58, 28));
    this.sunShaftsMat = this.trackMat(
      new THREE.ShaderMaterial({
        vertexShader: VALLEY_ATMOSPHERE_VERT,
        fragmentShader: DAWN_SUN_SHAFTS_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 0.28 },
          uSunUv: { value: new THREE.Vector2(0.62, 0.69) },
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.sunShaftsMesh = new THREE.Mesh(shaftsGeo, this.sunShaftsMat);
    this.sunShaftsMesh.position.set(2.2, 2.4, -31.0);
    this.sunShaftsMesh.renderOrder = 3;
    this.sunShaftsMesh.matrixAutoUpdate = false;
    this.sunShaftsMesh.updateMatrix();
    this.scene.add(this.sunShaftsMesh);

    // 17. LX-V2-CLOUD-02: Distinct Valley Mist Wisps vs Sculpted Golden-Cream Auspicious Clouds (dragon belly + ground launch)
    this.addDriftingAtmospherePlate(loader, maxAniso, ATMOSPHERE_ASSETS.mistValleyLow, {
      width: 16.5,
      height: 3.4,
      x: 3.2,
      y: -0.35,
      z: -25.8,
      driftAmpX: 1.35,
      periodSec: 34,
      phase: 0.2,
      opacity: 0.36,
      renderOrder: 4,
      isCloud: false,
    });
    this.addDriftingAtmospherePlate(loader, maxAniso, ATMOSPHERE_ASSETS.mistValleyDrift, {
      width: 14.5,
      height: 2.8,
      x: 6.4,
      y: -1.55,
      z: -15.4,
      driftAmpX: 1.1,
      periodSec: 28,
      phase: 1.8,
      opacity: 0.34,
      renderOrder: 8,
      isCloud: false,
    });
    this.addDriftingAtmospherePlate(loader, maxAniso, ATMOSPHERE_ASSETS.cloudAuspiciousWide, {
      width: 9.8,
      height: 3.6,
      x: -2.8,
      y: 3.65,
      z: -27.5,
      driftAmpX: 0.85,
      periodSec: 36,
      phase: 0.7,
      opacity: 0.84,
      renderOrder: 3,
      isCloud: true,
    });
    this.addDriftingAtmospherePlate(loader, maxAniso, ATMOSPHERE_ASSETS.cloudAuspiciousLarge, {
      width: 6.8,
      height: 2.85,
      x: HERO_WORLD_ANCHORS.groundLaunch.x + 1.2,
      y: HERO_WORLD_ANCHORS.groundLaunch.y + 0.55,
      z: -11.0,
      driftAmpX: 0.55,
      periodSec: 24,
      phase: 2.6,
      opacity: 0.88,
      renderOrder: 11,
      isCloud: true,
    });

    this.applyCameraPose();
    this.ready = true;
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private loadPlateTexture(
    loader: THREE.TextureLoader,
    maxAniso: number,
    url: string,
    onLoaded: (tex: THREE.Texture) => void,
  ): void {
    this.totalTrackedTextures += 1;
    loader.load(
      url,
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
        this.textures.push(tex);
        onLoaded(tex);
        this.loadedTextures += 1;
        if (this.loadedTextures >= 4) {
          this.onReadyCb();
        }
      },
      undefined,
      () => {
        if (this.disposed) return;
        this.failedTextures += 1;
        // If all landscape plates fail to load, safely fall back to static HeroLandscapeStatic rather than showing empty canvas
        if (this.loadedTextures === 0 && this.failedTextures >= Math.max(4, this.totalTrackedTextures)) {
          this.ready = false;
          this.visible = false;
          this.onErrorCb?.();
        }
      },
    );
  }

  private addContactShadow(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    opacity: number,
    renderOrder: number,
    parent?: THREE.Object3D,
  ): void {
    const geo = this.trackGeo(new THREE.PlaneGeometry(width, height));
    const mat = this.trackMat(
      new THREE.ShaderMaterial({
        vertexShader: CONTACT_SHADOW_VERT,
        fragmentShader: CONTACT_SHADOW_FRAG,
        uniforms: { uOpacity: { value: opacity } },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        premultipliedAlpha: true,
      }),
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.renderOrder = renderOrder;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    (parent ?? this.scene).add(mesh);
  }

  private addSculptedReliefMesh(
    loader: THREE.TextureLoader,
    maxAniso: number,
    url: string,
    spec: {
      width: number;
      height: number;
      segX: number;
      segY: number;
      x: number;
      y: number;
      z: number;
      displace: (lx: number, ly: number) => { dz: number; dy: number };
      fogStrength: number;
      edgeFade?: [number, number, number, number];
      sunRim?: number;
      groundAO?: number;
      warmWindow?: number;
      renderOrder: number;
      parent?: THREE.Object3D;
      trackWireframe?: boolean;
    },
  ): THREE.Mesh {
    const geo = this.trackGeo(new THREE.PlaneGeometry(spec.width, spec.height, spec.segX, spec.segY));
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const hw = spec.width * 0.5 || 1;
    const hh = spec.height * 0.5 || 1;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i) / hw;
      const ly = pos.getY(i) / hh;
      const off = spec.displace(lx, ly);
      pos.setY(i, pos.getY(i) + off.dy);
      pos.setZ(i, pos.getZ(i) + off.dz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    const ef = spec.edgeFade ?? [0, 0, 0, 0];
    const baseSunRim = spec.sunRim ?? 0;
    const baseWarmWindow = spec.warmWindow ?? 0;
    const mat = this.trackMat(
      new THREE.ShaderMaterial({
        vertexShader: UNLIT_ALPHA_VERT,
        fragmentShader: UNLIT_ALPHA_FRAG,
        uniforms: {
          uMap: { value: null },
          uOpacity: { value: 1.0 },
          uFogColor: { value: new THREE.Color(0xf0be7a) },
          uFogStart: { value: 24.0 },
          uFogEnd: { value: 82.0 },
          uFogStrength: { value: spec.fogStrength },
          uEdgeFade: { value: new THREE.Vector4(ef[0], ef[1], ef[2], ef[3]) },
          uSunRim: { value: baseSunRim },
          uGroundAO: { value: spec.groundAO ?? 0 },
          uWarmWindow: { value: baseWarmWindow },
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        premultipliedAlpha: true,
        blending: THREE.NormalBlending,
      }),
    );
    if (Math.abs(baseSunRim) > 0.001 || baseWarmWindow > 0.001) {
      this.litReliefMats.push({ mat, baseSunRim, baseWarmWindow });
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(spec.x, spec.y, spec.z);
    mesh.renderOrder = spec.renderOrder;
    mesh.visible = false;
    if (!spec.parent) {
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
    }
    (spec.parent ?? this.scene).add(mesh);

    if (spec.trackWireframe !== false) {
      this.wireframeTargets.push(mesh);
    }

    this.loadPlateTexture(loader, maxAniso, url, (tex) => {
      mat.uniforms.uMap.value = tex;
      mesh.visible = true;
    });

    return mesh;
  }

  private addDriftingAtmospherePlate(
    loader: THREE.TextureLoader,
    maxAniso: number,
    url: string,
    spec: {
      width: number;
      height: number;
      x: number;
      y: number;
      z: number;
      driftAmpX: number;
      periodSec: number;
      phase: number;
      opacity: number;
      renderOrder: number;
      isCloud: boolean;
    },
  ): void {
    const geo = this.trackGeo(new THREE.PlaneGeometry(spec.width, spec.height, 1, 1));
    const mat = this.trackMat(
      new THREE.ShaderMaterial({
        vertexShader: UNLIT_ALPHA_VERT,
        fragmentShader: UNLIT_ALPHA_FRAG,
        uniforms: {
          uMap: { value: null },
          uOpacity: { value: spec.opacity },
          uFogColor: { value: new THREE.Color(0xf5cb8c) },
          uFogStart: { value: 26.0 },
          uFogEnd: { value: 85.0 },
          uFogStrength: { value: 0.08 },
          uEdgeFade: { value: new THREE.Vector4(0, 0, 0, 0) },
          uSunRim: { value: 0 },
          uGroundAO: { value: 0 },
          uWarmWindow: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        premultipliedAlpha: true,
        blending: THREE.NormalBlending,
      }),
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(spec.x, spec.y, spec.z);
    mesh.renderOrder = spec.renderOrder;
    mesh.visible = false;
    this.scene.add(mesh);

    this.atmosphereDriftItems.push({
      mesh,
      mat,
      baseX: spec.x,
      baseY: spec.y,
      driftAmpX: spec.driftAmpX,
      periodSec: spec.periodSec,
      phase: spec.phase,
      baseOpacity: spec.opacity,
      isCloud: spec.isCloud,
    });

    this.loadPlateTexture(loader, maxAniso, url, (tex) => {
      mat.uniforms.uMap.value = tex;
      mesh.visible = true;
    });
  }

  /**
   * Real 3D recessed winding river valley channel mesh (z = -28..-9.5, y = -2.65)
   * bounded cleanly between banks and flowing directly beneath the 3D Stone Arch Bridge.
   * Driven by LX-V2-WATER-01 custom GLSL water shader (UV flow, dual-octave ripples, dawn reflection, shoreline mask).
   */
  private buildRiverChannelMesh(
    loader: THREE.TextureLoader,
    maxAniso: number,
  ): { mesh: THREE.Mesh; mat: THREE.ShaderMaterial } {
    const riverGeo = this.trackGeo(new THREE.PlaneGeometry(25, 22, 34, 24));
    riverGeo.rotateX(-Math.PI / 2);
    const rPos = riverGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rPos.count; i++) {
      const z = rPos.getZ(i);
      const t = (z + 11.0) / 22.0; // 0 far -> 1 near
      const bendX = Math.sin(t * Math.PI * 1.18 - 0.3) * 2.3 + 2.2;
      rPos.setX(i, rPos.getX(i) * (0.46 + t * 0.62) + bendX);
    }
    rPos.needsUpdate = true;
    riverGeo.computeVertexNormals();

    const riverMat = this.trackMat(
      new THREE.ShaderMaterial({
        vertexShader: RIVER_WATER_VERT,
        fragmentShader: RIVER_WATER_FRAG,
        uniforms: {
          uMap: { value: null },
          uTime: { value: 0 },
          uMotion: { value: 1.0 },
          uQuality: { value: 2.0 },
          uOpacity: { value: 0.96 },
          uDebugMask: { value: 0.0 },
          uSunAzimuth: { value: 0.58 },
          uLightGain: { value: 1.0 },
        },
        transparent: true,
        depthWrite: true,
        toneMapped: false,
        premultipliedAlpha: true,
      }),
    );

    const riverMesh = new THREE.Mesh(riverGeo, riverMat);
    riverMesh.position.set(1.3, -2.65, -18.6);
    riverMesh.renderOrder = 3;
    riverMesh.matrixAutoUpdate = false;
    riverMesh.updateMatrix();
    this.scene.add(riverMesh);
    this.wireframeTargets.push(riverMesh);

    this.loadPlateTexture(loader, maxAniso, LANDSCAPE_ASSETS.waterReflectionSample, (tex) => {
      riverMat.uniforms.uMap.value = tex;
    });

    return { mesh: riverMesh, mat: riverMat };
  }

  public isReady(): boolean {
    return this.ready && !this.disposed;
  }

  public isVisible(): boolean {
    return this.ready && !this.disposed && this.visible;
  }

  public setVisibleFromConfig(v: boolean): void {
    this.visible = v;
  }

  public setCameraPreset(preset: HeroCameraPreset): void {
    this.cameraPreset = preset;
    this.applyCameraPose();
  }

  public getCameraPreset(): HeroCameraPreset {
    return this.cameraPreset;
  }

  public setWireframe(enabled: boolean): void {
    for (const m of this.wireframeTargets) {
      const mat = m.material;
      if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.ShaderMaterial) {
        mat.wireframe = enabled;
      }
    }
  }

  public setWaterMaskDebug(enabled: boolean): void {
    this.riverMat.uniforms.uDebugMask.value = enabled ? 1.0 : 0.0;
  }

  public getRiverMesh(): THREE.Mesh {
    return this.riverMesh;
  }

  public setSize(w: number, h: number): void {
    this.stageW = Math.max(320, w);
    this.stageH = Math.max(320, h);
    this.camera.aspect = this.stageW / this.stageH;
    this.camera.updateProjectionMatrix();
  }

  public projectWorld(world: Vec3Tuple): { normX: number; normY: number } {
    this.projVec.set(world.x, world.y, world.z).project(this.camera);
    return {
      normX: (this.projVec.x + 1) * 0.5,
      normY: (1 - this.projVec.y) * 0.5,
    };
  }

  /**
   * Projects the single canonical `HERO_WORLD_ANCHORS.sunHorizon` along the live camera view ray
   * onto a Z-aligned plane so sky disc, corona billboard, sun shafts, and river specular stay 100% coaxial
   * under camera parallax, aspect changes, and presets.
   */
  private projectSunRayOntoPlaneZ(
    planeZ: number,
    planeCenterX: number,
    planeCenterY: number,
    planeW: number,
    planeH: number,
  ): { x: number; y: number; u: number; v: number } {
    const cam = this.camera.position;
    const sun = HERO_WORLD_ANCHORS.sunHorizon;
    const dz = sun.z - cam.z;
    const t = Math.abs(dz) > 0.001 ? (planeZ - cam.z) / dz : 1;
    const wx = cam.x + (sun.x - cam.x) * t;
    const wy = cam.y + (sun.y - cam.y) * t;
    return {
      x: wx,
      y: wy,
      u: (wx - planeCenterX) / planeW + 0.5,
      v: (wy - planeCenterY) / planeH + 0.5,
    };
  }

  private applyCameraPose(): void {
    const pose = getCameraPoseForPreset(
      this.cameraPreset,
      this.smoothedPtrX,
      this.smoothedPtrY,
      this.smoothedScrollExit,
    );
    this.camera.position.set(pose.pos.x, pose.pos.y, pose.pos.z);
    this.camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
    this.camera.updateMatrixWorld(true);

    // Keep sky disc, corona billboard, sun shafts, and river reflection strictly coaxial to HERO_WORLD_ANCHORS.sunHorizon
    const skyHit = this.projectSunRayOntoPlaneZ(-66, 0, 4.5, 156, 76);
    this.skyMat.uniforms.uSunUv.value.set(skyHit.u, skyHit.v);

    const discHit = this.projectSunRayOntoPlaneZ(-51.6, 0, 0, 1, 1);
    this.sunDiscMesh.position.set(discHit.x, discHit.y, -51.6);

    const shaftHit = this.projectSunRayOntoPlaneZ(-31.0, 2.2, 2.4, 58, 28);
    this.sunShaftsMat.uniforms.uSunUv.value.set(shaftHit.u, shaftHit.v);

    const sunScreen = this.projectWorld(HERO_WORLD_ANCHORS.sunHorizon);
    // Map screen sun X (~0.63) cleanly onto river channel local U (~0.57)
    const riverAzimuth = Math.min(0.78, Math.max(0.32, 0.56 + (sunScreen.normX - 0.63) * 0.85));
    this.riverMat.uniforms.uSunAzimuth.value = riverAzimuth;
  }

  public update(ctx: EngineFrameContext, entranceSnap?: EntranceSnapshot | null): void {
    if (this.disposed) return;
    this.visible = ctx.config.layers.landscape;
    if (!this.visible) return;

    const dt = Math.min(0.05, Math.max(0.001, ctx.dtSec || 0.016));
    const allowParallax =
      this.cameraPreset === 'default' &&
      !ctx.isReducedMotion &&
      ctx.config.parallax.mouseEnabled &&
      ctx.viewport.hasFinePointer &&
      ctx.pointer.isInsideHero;

    const targetX = allowParallax ? ctx.pointer.normalizedX * ctx.config.parallax.intensity : 0;
    const targetY = allowParallax ? ctx.pointer.normalizedY * ctx.config.parallax.intensity : 0;
    const allowScrollCam =
      this.cameraPreset === 'default' &&
      !ctx.isReducedMotion &&
      ctx.config.parallax.scrollEnabled;
    const targetScroll = allowScrollCam ? ctx.heroExitProgress * ctx.config.parallax.intensity : 0;
    const alpha = ctx.dtSec <= 0 ? 1 : 1 - Math.exp(-dt * Math.max(2.5, ctx.config.parallax.dampingK * 0.78));
    this.smoothedPtrX += (targetX - this.smoothedPtrX) * alpha;
    this.smoothedPtrY += (targetY - this.smoothedPtrY) * alpha;
    this.smoothedScrollExit += (targetScroll - this.smoothedScrollExit) * alpha;
    if (Math.abs(this.smoothedPtrX) < 0.0005 && targetX === 0) this.smoothedPtrX = 0;
    if (Math.abs(this.smoothedPtrY) < 0.0005 && targetY === 0) this.smoothedPtrY = 0;
    if (Math.abs(this.smoothedScrollExit) < 0.0005 && targetScroll === 0) this.smoothedScrollExit = 0;

    this.applyCameraPose();

    const t = ctx.isReducedMotion ? 0 : ctx.elapsedSec;
    const budget = getRenderBudgetProfile(ctx.config.quality, ctx.viewport.devicePixelRatio);
    const lightGain = ctx.config.lighting.enabled ? 1.0 : 0.0;
    const winPulse = ctx.isReducedMotion ? 1.0 : 0.92 + 0.08 * Math.sin(t * 2.1);
    for (let i = 0; i < this.litReliefMats.length; i++) {
      const entry = this.litReliefMats[i];
      entry.mat.uniforms.uSunRim.value = entry.baseSunRim * lightGain;
      entry.mat.uniforms.uWarmWindow.value = entry.baseWarmWindow * lightGain * winPulse;
    }
    this.skyMat.uniforms.uTime.value = t;
    this.skyMat.uniforms.uLightGain.value = lightGain;
    this.sunDiscMat.uniforms.uTime.value = t;
    this.sunDiscMat.uniforms.uLightGain.value = lightGain;
    this.sunDiscMesh.visible = true;
    this.riverMat.uniforms.uTime.value = t;
    this.riverMat.uniforms.uMotion.value = ctx.isReducedMotion ? 0.0 : 1.0;
    this.riverMat.uniforms.uQuality.value = budget.waterShaderTier;
    this.riverMat.uniforms.uLightGain.value = lightGain;

    // LX-V2-ATMOSPHERE-01 + RENDER-BUDGET-01: Quality-tiered pass culling cuts full-screen alpha overdraw on balanced/low
    const fogFactor = ctx.config.layers.landscape ? ctx.config.lighting.fogOpacity : 0;
    const showFarFog = budget.enableFarFogPass && fogFactor > 0.02;
    this.farFogMesh.visible = showFarFog;
    if (showFarFog) {
      this.farFogMat.uniforms.uTime.value = t;
      this.farFogMat.uniforms.uOpacity.value = Math.min(0.42, fogFactor * 0.54);
    }

    const showShafts =
      budget.enableSunShaftsPass && ctx.config.lighting.enabled && ctx.config.lighting.skyRaysIntensity > 0.02;
    this.sunShaftsMesh.visible = showShafts;
    if (showShafts) {
      this.sunShaftsMat.uniforms.uTime.value = t;
      this.sunShaftsMat.uniforms.uIntensity.value = Math.min(0.36, ctx.config.lighting.skyRaysIntensity * 0.30);
    }

    // One-shot Dragon emergence mist parting strictly during INTRO 0.1..2.6s (NEVER replays on 30s loop wrap!)
    let groundMistPart = 0;
    if (
      entranceSnap &&
      entranceSnap.state === 'INTRO' &&
      ctx.config.layers.vfx &&
      !ctx.isReducedMotion &&
      entranceSnap.introActiveSec >= 0.1 &&
      entranceSnap.introActiveSec <= 2.6
    ) {
      const u = (entranceSnap.introActiveSec - 0.1) / 2.5;
      groundMistPart = Math.sin(u * Math.PI);
    }

    // Prioritize clouds/foreground mist within quality plate budget (high: 4, balanced: 3, low: 2)
    let activePlates = 0;
    for (let i = this.atmosphereDriftItems.length - 1; i >= 0; i--) {
      const item = this.atmosphereDriftItems[i];
      const layerOn = item.isCloud ? ctx.config.layers.clouds : ctx.config.layers.landscape;
      const hasTex = Boolean(item.mat.uniforms.uMap.value);
      const withinBudget = activePlates < budget.maxAtmosphereDriftPlates;
      item.mesh.visible = hasTex && layerOn && withinBudget;
      if (!item.mesh.visible) continue;
      activePlates += 1;
      if (!ctx.isReducedMotion) {
        const normX = Math.min(1, Math.max(0, (item.baseX + 12) / 28));
        const normY = Math.min(1, Math.max(0, 0.5 - item.baseY / 14));
        const wind = sampleFrameWind(ctx, normX, normY);
        const ang = (t / item.periodSec) * Math.PI * 2 + item.phase;
        // Foreground groundLaunch auspicious cloud (last index) gently parts aside during Dragon emergence!
        const isLaunchCloud = i === this.atmosphereDriftItems.length - 1;
        const partX = isLaunchCloud ? groundMistPart * 0.92 : 0;
        const partY = isLaunchCloud ? groundMistPart * 0.24 : 0;
        item.mesh.position.x = item.baseX + Math.sin(ang) * item.driftAmpX + wind.vx * 0.55 + partX;
        item.mesh.position.y = item.baseY + Math.cos(ang * 0.7) * 0.08 + wind.vy * 0.18 + partY;
        item.mat.uniforms.uOpacity.value = item.baseOpacity * (0.86 + 0.14 * Math.sin(ang * 0.5)) * (1 - (isLaunchCloud ? groundMistPart * 0.18 : 0));
      } else {
        item.mesh.position.x = item.baseX;
        item.mesh.position.y = item.baseY;
        item.mat.uniforms.uOpacity.value = item.baseOpacity * 0.9;
      }
    }

    if (!ctx.isReducedMotion) {
      this.boatGroup.position.y = -2.02 + Math.sin(t * 1.15) * 0.045;
      this.boatGroup.rotation.z = Math.sin(t * 0.85 + 0.7) * 0.018;
    } else {
      this.boatGroup.position.y = -2.02;
      this.boatGroup.rotation.z = 0;
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.ready = false;
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.textures.length = 0;
    this.wireframeTargets.length = 0;
  }
}
