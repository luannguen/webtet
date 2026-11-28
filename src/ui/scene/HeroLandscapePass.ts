import * as THREE from 'three';
import { LANDSCAPE_ASSETS } from '@asset/landscapeAssets';
import {
  getCameraPoseForPreset,
  HERO_WORLD_ANCHORS,
  type EngineFrameContext,
  type HeroCameraPreset,
  type Vec3Tuple,
} from '@animation/index';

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
varying vec2 vUv;

void main() {
  float y = clamp(vUv.y, 0.0, 1.0);
  float x = clamp(vUv.x, 0.0, 1.0);

  vec3 zenithLeft = vec3(0.24, 0.035, 0.065);
  vec3 zenithRight = vec3(0.36, 0.13, 0.20);
  vec3 midSky = vec3(0.76, 0.36, 0.25);
  vec3 horizonGold = vec3(0.99, 0.78, 0.44);
  vec3 horizonPale = vec3(1.0, 0.93, 0.72);

  vec3 zenith = mix(zenithLeft, zenithRight, smoothstep(0.12, 0.88, x));
  vec3 col = mix(horizonGold, midSky, smoothstep(0.30, 0.66, y));
  col = mix(col, zenith, smoothstep(0.56, 0.98, y));

  vec2 d = (vUv - uSunUv) * vec2(1.55, 1.0);
  float dist = length(d);
  float sunCore = exp(-dist * dist * 135.0);
  float sunHalo = exp(-dist * dist * 11.5);
  float warmBand = exp(-pow((y - uSunUv.y) / 0.18, 2.0)) * smoothstep(0.18, 0.62, x);

  col = mix(col, horizonPale, clamp(sunHalo * 0.64 + warmBand * 0.28, 0.0, 0.86));
  col += vec3(1.0, 0.97, 0.84) * sunCore * 0.95;

  // Lower valley warm reflection / jade earth floor (zero flat ugly color cutoffs!)
  vec3 valleyBase = mix(vec3(0.16, 0.12, 0.11), vec3(0.17, 0.28, 0.28), smoothstep(0.22, 0.82, x));
  col = mix(valleyBase, col, smoothstep(0.16, 0.44, y));

  col *= 1.0 + sin(uTime * 0.35) * 0.015;
  gl_FragColor = vec4(col, 1.0);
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
varying vec2 vUv;
varying float vCamDist;

void main() {
  vec4 texel = texture2D(uMap, vUv);
  if (texel.a < 0.008) discard;
  float fogT = clamp((vCamDist - uFogStart) / max(1.0, uFogEnd - uFogStart), 0.0, 1.0) * uFogStrength;
  vec3 straight = texel.rgb / max(texel.a, 0.008);
  vec3 blended = mix(straight, uFogColor, fogT);
  float a = texel.a * uOpacity;
  gl_FragColor = vec4(blended * a, a);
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

  private readonly skyMat: THREE.ShaderMaterial;
  private readonly boatGroup = new THREE.Group();
  private readonly riverMesh: THREE.Mesh;
  private readonly projVec = new THREE.Vector3();

  private stageW: number;
  private stageH: number;
  private cameraPreset: HeroCameraPreset = 'default';
  private smoothedPtrX = 0;
  private smoothedPtrY = 0;
  private loadedTextures = 0;
  private ready = false;
  private disposed = false;
  private visible = true;

  private readonly onReadyCb: () => void;

  constructor(
    renderer: THREE.WebGLRenderer,
    initW: number,
    initH: number,
    onReady: () => void,
  ) {
    this.stageW = Math.max(320, initW);
    this.stageH = Math.max(320, initH);
    this.onReadyCb = onReady;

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

    // 1. Warm Dawn Sky Plane (z = -66)
    const skyGeo = this.trackGeo(new THREE.PlaneGeometry(156, 76));
    this.skyMat = this.trackMat(
      new THREE.ShaderMaterial({
        vertexShader: DAWN_SKY_VERT,
        fragmentShader: DAWN_SKY_FRAG,
        uniforms: {
          uSunUv: { value: new THREE.Vector2(0.585, 0.605) },
          uTime: { value: 0 },
        },
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    skyMesh.position.set(0, 4.5, -66);
    skyMesh.renderOrder = -10;
    this.scene.add(skyMesh);

    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    // 2. Far Dawn Mountain Ridges on Curved 3D Amphitheater Mesh (z = -53.5)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.farMountainsDawn, {
      width: 68,
      height: 8.8,
      segX: 28,
      segY: 4,
      x: 1.5,
      y: 5.55,
      z: -53.5,
      displace: (lx, _ly) => ({ dz: lx * lx * 3.6, dy: 0 }),
      fogStrength: 0.08,
      renderOrder: 1,
    });

    // 3. Mid Forested Karst Limestone Peaks on Real 3D Displaced Ridge Relief Mesh (z = -35.2)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.midLimestoneHills, {
      width: 50,
      height: 6.2,
      segX: 36,
      segY: 8,
      x: 1.8,
      y: 2.25,
      z: -35.2,
      displace: (lx, ly) => {
        // Real 3D karst depth bulges: closer flanks, recessed sunlit valley pass in center
        const peakBulge = (Math.sin(lx * 4.5 + 0.6) * 0.5 + 0.5) * 1.45 * (1.0 - Math.abs(ly) * 0.6);
        const valleyRecess = -1.6 * Math.exp(-Math.pow((lx - 0.08) / 0.35, 2));
        return { dz: peakBulge + valleyRecess + lx * lx * 1.6, dy: peakBulge * 0.18 };
      },
      fogStrength: 0.14,
      renderOrder: 2,
    });

    // 4. Recessed Winding 3D River Valley Channel Plane (z = -28..-9.5, y = -2.55 — reused directly by Stage B WATER-01!)
    this.riverMesh = this.buildRiverChannelMesh(loader, maxAniso);

    // 5. Sunlit Vietnamese Village & Terraced Fields on Sloped 3D Bank Geometry (z = -24.2)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.villageTerracesBank, {
      width: 21.0,
      height: 6.2,
      segX: 22,
      segY: 10,
      x: -4.9,
      y: -0.15,
      z: -24.2,
      displace: (lx, ly) => {
        // Bank rises backward into the hillside (ly > 0) and slopes forward toward water edge (ly < 0)
        return { dz: -ly * 2.1 + (1.0 - lx) * 0.65, dy: ly * 0.25 };
      },
      fogStrength: 0.10,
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
      renderOrder: 5,
    });

    // 7. Peach Blossom Tree seated BEHIND the Đình Làng Pavilion (z = -21.8 -> true parallax depth!)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.peachTree, {
      width: 5.5,
      height: 3.4,
      segX: 6,
      segY: 4,
      x: 9.2,
      y: 0.35,
      z: -21.8,
      displace: (lx) => ({ dz: (1.0 - lx * lx) * 0.4, dy: 0 }),
      fogStrength: 0.10,
      renderOrder: 5,
    });

    // 8. Traditional Vietnamese Đình Làng Pavilion on Curved 3D Architectural Relief Mesh (z = -19.2)
    //    Curved roof eaves & stone staircase step forward in Z so camera truck shifts eaves vs background trees!
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.dinhLangPavilion, {
      width: 10.2,
      height: 5.0,
      segX: 16,
      segY: 10,
      x: HERO_WORLD_ANCHORS.pavilionCenter.x,
      y: HERO_WORLD_ANCHORS.pavilionCenter.y + 0.45,
      z: HERO_WORLD_ANCHORS.pavilionCenter.z,
      displace: (lx, ly) => {
        // Center hall & steps project slightly forward; flared upturned eaves bow subtly in 3D!
        const hallDepth = (1.0 - Math.min(1, lx * lx)) * 0.85;
        const eaveFlare = ly > 0.1 ? lx * lx * 0.55 : 0;
        const stairForward = ly < -0.45 ? (1.0 - Math.min(1, lx * lx * 2.2)) * 0.45 : 0;
        return { dz: hallDepth + eaveFlare + stairForward, dy: 0 };
      },
      fogStrength: 0.05,
      renderOrder: 6,
    });

    // 9. Stone Arch Bridge on Real 3D Arched Span Geometry seated across the River Channel (z = -17.8)
    //    Arch opening is 100% transparent so the recessed river flows visibly right underneath!
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.stoneArchBridge, {
      width: 6.3,
      height: 1.98,
      segX: 16,
      segY: 6,
      x: HERO_WORLD_ANCHORS.stoneBridge.x,
      y: HERO_WORLD_ANCHORS.stoneBridge.y,
      z: HERO_WORLD_ANCHORS.stoneBridge.z,
      displace: (lx, _ly) => {
        // Real 3D arched crown projecting slightly closer to viewer across the span
        return { dz: (1.0 - lx * lx) * 0.65, dy: (1.0 - lx * lx) * 0.08 };
      },
      fogStrength: 0.04,
      renderOrder: 7,
    });

    // 10. Wooden River Sampan Boat floating calmly on the River Channel (z = -16.4)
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
      renderOrder: 8,
      parent: this.boatGroup,
      trackWireframe: false,
    });
    this.boatGroup.position.set(-1.65, -2.02, -16.4);
    this.scene.add(this.boatGroup);

    // 11. Mid-Right Blossoming Apricot Tree framing bank beside bridge & goat terrace (z = -13.6)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.apricotTree, {
      width: 4.1,
      height: 2.6,
      segX: 6,
      segY: 4,
      x: 6.5,
      y: -2.45,
      z: -13.6,
      displace: (lx) => ({ dz: (1.0 - lx * lx) * 0.35, dy: 0 }),
      fogStrength: 0.03,
      renderOrder: 9,
    });

    // 12. Near Lower-Left Mossy Bank Outcrop (Dragon Ground Emergence Anchor at z = -11.4!)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.mossyRocksTall, {
      width: 4.9,
      height: 1.85,
      segX: 12,
      segY: 6,
      x: HERO_WORLD_ANCHORS.groundLaunch.x + 0.25,
      y: HERO_WORLD_ANCHORS.groundLaunch.y + 0.2,
      z: HERO_WORLD_ANCHORS.groundLaunch.z,
      displace: (lx, ly) => ({ dz: (1.0 - lx * lx) * 0.72 - ly * 0.4, dy: 0 }),
      fogStrength: 0.02,
      renderOrder: 10,
    });

    // 13. Near Lower-Right Wide Mossy Rock Plinth (Seats Left-Facing Đinh Mùi Goat at z = -11.0!)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.mossyRocksWide, {
      width: 6.8,
      height: 1.75,
      segX: 16,
      segY: 6,
      x: HERO_WORLD_ANCHORS.goatGround.x - 0.15,
      y: HERO_WORLD_ANCHORS.goatGround.y - 0.12,
      z: HERO_WORLD_ANCHORS.goatGround.z,
      displace: (lx, ly) => ({ dz: (1.0 - lx * lx) * 0.85 - ly * 0.55, dy: 0 }),
      fogStrength: 0.02,
      renderOrder: 10,
    });

    // 14. Near Riverbank Reeds & Wildflowers along lower-right shore (z = -10.4)
    this.addSculptedReliefMesh(loader, maxAniso, LANDSCAPE_ASSETS.riverReeds, {
      width: 4.8,
      height: 1.88,
      segX: 10,
      segY: 4,
      x: 4.5,
      y: -3.72,
      z: -10.4,
      displace: (lx) => ({ dz: (1.0 - lx * lx) * 0.45, dy: 0 }),
      fogStrength: 0.02,
      renderOrder: 11,
    });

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
        this.loadedTextures += 1;
        if (this.loadedTextures >= 4) this.onReadyCb();
      },
    );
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

    const mat = this.trackMat(
      new THREE.ShaderMaterial({
        vertexShader: UNLIT_ALPHA_VERT,
        fragmentShader: UNLIT_ALPHA_FRAG,
        uniforms: {
          uMap: { value: null },
          uOpacity: { value: 1.0 },
          uFogColor: { value: new THREE.Color(0xf6cf92) },
          uFogStart: { value: 24.0 },
          uFogEnd: { value: 82.0 },
          uFogStrength: { value: spec.fogStrength },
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

  /**
   * Real 3D recessed winding river valley channel mesh (z = -28..-9.5, y = -2.65)
   * bounded cleanly between banks and flowing directly beneath the 3D Stone Arch Bridge.
   * Reused & upgraded in-place by Stage B (`WATER-01`).
   */
  private buildRiverChannelMesh(
    loader: THREE.TextureLoader,
    maxAniso: number,
  ): THREE.Mesh {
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
        vertexShader: UNLIT_ALPHA_VERT,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          uniform float uOpacity;
          varying vec2 vUv;
          varying float vCamDist;
          void main() {
            float edgeX = smoothstep(0.02, 0.17, vUv.x) * smoothstep(0.98, 0.80, vUv.x);
            float edgeY = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
            float mask = edgeX * edgeY;
            if (mask < 0.01) discard;
            vec4 texel = texture2D(uMap, vec2(vUv.x, 1.0 - vUv.y));
            float sunBand = exp(-pow((vUv.x - 0.56) / 0.19, 2.0));
            vec3 baseWater = mix(vec3(0.14, 0.34, 0.38), vec3(0.94, 0.72, 0.38), sunBand * 0.72);
            vec3 col = mix(baseWater, texel.rgb / max(texel.a, 0.08), clamp(texel.a * 0.88, 0.0, 0.88));
            float farFade = smoothstep(32.0, 48.0, vCamDist);
            col = mix(col, vec3(0.95, 0.79, 0.54), farFade * 0.44);
            float a = mask * uOpacity;
            gl_FragColor = vec4(col * a, a);
          }
        `,
        uniforms: {
          uMap: { value: null },
          uOpacity: { value: 0.96 },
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
    this.scene.add(riverMesh);
    this.wireframeTargets.push(riverMesh);

    this.loadPlateTexture(loader, maxAniso, LANDSCAPE_ASSETS.waterReflectionSample, (tex) => {
      riverMat.uniforms.uMap.value = tex;
    });

    return riverMesh;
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

  private applyCameraPose(): void {
    const pose = getCameraPoseForPreset(this.cameraPreset, this.smoothedPtrX, this.smoothedPtrY);
    this.camera.position.set(pose.pos.x, pose.pos.y, pose.pos.z);
    this.camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
    this.camera.updateMatrixWorld(true);
  }

  public update(ctx: EngineFrameContext): void {
    if (this.disposed) return;
    this.visible = ctx.config.layers.landscape;
    if (!this.visible) return;

    const dt = Math.min(0.05, Math.max(0.001, ctx.dtSec || 0.016));
    const allowParallax =
      this.cameraPreset === 'default' &&
      !ctx.isReducedMotion &&
      ctx.config.parallax.mouseEnabled &&
      ctx.pointer.isInsideHero;

    const targetX = allowParallax ? ctx.pointer.normalizedX * ctx.config.parallax.intensity : 0;
    const targetY = allowParallax ? ctx.pointer.normalizedY * ctx.config.parallax.intensity : 0;
    const alpha = 1 - Math.exp(-dt * 5.2);
    this.smoothedPtrX += (targetX - this.smoothedPtrX) * alpha;
    this.smoothedPtrY += (targetY - this.smoothedPtrY) * alpha;

    this.applyCameraPose();

    const t = ctx.isReducedMotion ? 0 : ctx.elapsedSec;
    this.skyMat.uniforms.uTime.value = t;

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
