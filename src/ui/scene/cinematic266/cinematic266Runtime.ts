import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  HERO_WORLD_ANCHORS,
  isSoftwareWebGLRenderer,
  resolveHeroSceneAnchors,
  type EngineFrameContext,
  type GoatGazeOverride,
  type QualityLevel,
  type ResolvedHeroAnchors,
} from '@animation/index';
import { HeroLandscapePass } from '../HeroLandscapePass';
import { GoatWebGLOverlay } from '../GoatWebGLOverlay';
import {
  createFrameBudget,
  layoutBudget,
  textureSlots,
  waitForTextures,
  type LabQualityTier,
  type LayoutBudgetResult,
  type TextureProgress,
} from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/scene-performance-266/performance.mjs';
import { createCinematicVfx, type CinematicVfxController, type WingTipSample } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/cinematic-vfx-266/vfx-runtime.mjs';
import { INTRO_END, RELEASE } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/phoenix-takeoff-265/takeoff-reference.mjs';
import { directorFrame, type DirectorFrameState } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/scene-director-266/scene-director.mjs';
import { createAtmosphereLook, type AtmosphereLookAdapter } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/valley-atmosphere-266/atmosphere-look.mjs';
import { createValleyDepth, type ValleyDepthAdapter } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/valley-depth-266/valley-depth.mjs';
import { createRiverLook, type RiverLookAdapter } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/valley-water-266/river-look.mjs';
import { createCombinedCreatures, type CombinedCreaturesController } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/combined-creatures.mjs';
import { phoenixAmbientAt } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/combined-motion.mjs';
import { SELECTED_DRAGON } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/dragon-flight.mjs';
import { reliefPoint } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/phoenix-roof-registration-265/roof-registration.mjs';
import { downstrokeEvents, type WingWakeEvent } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/wing-wake.mjs';
import { buildSceneFx, type SceneFxEvent } from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/scene-fx.mjs';
import cfg from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/phoenix-ankle-clearance-265/fit.json';
import phoenixAnticipationURL from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/phoenix-anticipation-266/phoenix-anticipation-266.glb?url';
import tiledRoofURL from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/pavilion-lookdev-266/pavilion-roof-tiled-266.glb?url';
import terrainURL from '../../../../docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/valley-terrain-266/valley-bank-terrain.glb?url';
import { Cinematic266FxOverlay, type CinematicFxStats } from './cinematic266FxOverlay';

export interface Cinematic266Telemetry {
  runtime: 'cinematic-266';
  ready: boolean;
  fallback: boolean;
  loadError: string | null;
  t: number;
  paused: boolean;
  phase: DirectorFrameState['phase'];
  state: 'WAIT_READY' | 'INTRO' | 'AMBIENT';
  isMobileViewport: boolean;
  reducedMotion: boolean;
  quality: LabQualityTier;
  pixelRatio: number;
  width: number;
  height: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  assetLoadMs: number | null;
  textureProgress: TextureProgress | null;
  phoenixVariant: 'anticipation266';
  dragonVariant: string;
  roofLoaded: boolean;
  terrainLoaded: boolean;
  vfxMode: string;
  visibleTrails: number;
  atmosphereMode: string;
  atmosphereLayers: number;
  depthMode: string;
  waterMode: string;
  fxStats: CinematicFxStats;
  phoenixAmbient: boolean;
  phoenixClipTime: number;
  phoenixRootModel: number[];
  dragon: { p: number[]; width: number; pitch: number; waterMask: number | null } | null;
  birdsVisible: number;
  goatReady: boolean;
}

export interface Cinematic266Callbacks {
  onReady: (anchors: ResolvedHeroAnchors) => void;
  onError: (reason: string) => void;
  onGoatReadyChange: (active: boolean) => void;
  onAnchorsResolved: (anchors: ResolvedHeroAnchors) => void;
  onPhaseChange: (state: 'WAIT_READY' | 'INTRO' | 'AMBIENT', playCount: number) => void;
  onSoftwareRendererDetected: (isSoftware: boolean) => void;
}

function disposeObjectTree(root: THREE.Object3D | null): void {
  if (!root) return;
  root.removeFromParent();
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      materials.add(mat);
      for (const value of Object.values(mat)) {
        if (value && typeof value === 'object' && 'isTexture' in value) {
          textures.add(value as THREE.Texture);
        }
      }
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
}

function toLabTier(quality: QualityLevel, isMobileViewport: boolean, governorTier: LabQualityTier): LabQualityTier {
  if (isMobileViewport) return 'low';
  if (quality === 'low' || quality === 'balanced') return quality;
  return governorTier;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep01(e0: number, e1: number, x: number): number {
  const u = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return u * u * (3 - 2 * u);
}

/**
 * Unified ART-14R Cinematic 266 Runtime embedded directly inside the Hero WebGL stage.
 * - Single WebGLRenderer, single clock (driven strictly by seasonalEngine frames, zero second rAF).
 * - Reuses HeroLandscapePass, HeroSceneAnchors, phoenix-anticipation-266, articulated266 dragon,
 *   32-frame swallows, tiled pavilion roof, dawn river/depth/atmosphere, and cinematic VFX.
 */
export class Cinematic266Runtime {
  private readonly glCanvas: HTMLCanvasElement;
  private readonly fxOverlay: Cinematic266FxOverlay;
  private readonly isMobileViewport: boolean;
  private readonly callbacks: Cinematic266Callbacks;
  private readonly governor = createFrameBudget('high');

  private readonly contact = new THREE.Vector3(...reliefPoint(cfg, cfg.perchPixel[0], cfg.perchPixel[1]));
  private readonly modelContactVec = new THREE.Vector3(...cfg.modelContact).multiplyScalar(cfg.scale);
  private readonly worldTmp = new THREE.Vector3();

  private renderer: THREE.WebGLRenderer | null = null;
  private landscape: HeroLandscapePass | null = null;
  private goatOverlay: GoatWebGLOverlay | null = null;
  private riverLook: RiverLookAdapter | null = null;
  private valleyDepth: ValleyDepthAdapter | null = null;
  private atmosphereLook: AtmosphereLookAdapter | null = null;
  private cinematicVfx: CinematicVfxController | null = null;
  private combined: CombinedCreaturesController | null = null;

  private phoenixModel: THREE.Object3D | null = null;
  private phoenixRootNode: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private action: THREE.AnimationAction | null = null;
  private roofModel: THREE.Object3D | null = null;
  private terrainModel: THREE.Object3D | null = null;

  private wingTipSamples: WingTipSample[][] = [];
  private wingWakeEvents: WingWakeEvent[] = [];
  private sceneFxEvents: SceneFxEvent[] = [];

  private width = 1280;
  private height = 720;
  private budget: LayoutBudgetResult = layoutBudget(1280, 720, 'high');
  private appliedPixelRatio = 1;
  private activeQuality: QualityLevel = 'high';
  private textureProgress: TextureProgress | null = null;
  private assetLoadMs: number | null = null;

  private sceneTimeSec = 0;
  private paused = false;
  private playCount = 0;
  private lastPhaseState: 'WAIT_READY' | 'INTRO' | 'AMBIENT' = 'WAIT_READY';
  private ready = false;
  private disposed = false;
  private loadError: string | null = null;
  private lastTelemetry: Cinematic266Telemetry;
  private lastFrameCtx: EngineFrameContext | null = null;
  private onContextLostBound: (e: Event) => void;

  constructor(
    glCanvas: HTMLCanvasElement,
    fxCanvas: HTMLCanvasElement,
    options: {
      width: number;
      height: number;
      isMobileViewport: boolean;
      initialQuality: QualityLevel;
      initialSeekSec: number | null;
      startPaused: boolean;
      callbacks: Cinematic266Callbacks;
    },
  ) {
    this.glCanvas = glCanvas;
    this.fxOverlay = new Cinematic266FxOverlay(fxCanvas);
    this.isMobileViewport = options.isMobileViewport;
    this.activeQuality = options.initialQuality;
    this.callbacks = options.callbacks;
    this.width = Math.max(320, Math.round(options.width));
    this.height = Math.max(180, Math.round(options.height));
    this.sceneTimeSec = options.initialSeekSec ?? 0;
    this.paused = options.startPaused;

    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.handleFailure('WebGL context lost');
    };

    this.lastTelemetry = this.createEmptyTelemetry();
  }

  private createEmptyTelemetry(): Cinematic266Telemetry {
    return {
      runtime: 'cinematic-266',
      ready: false,
      fallback: false,
      loadError: this.loadError,
      t: this.sceneTimeSec,
      paused: this.paused,
      phase: 'Anticipation',
      state: 'WAIT_READY',
      isMobileViewport: this.isMobileViewport,
      reducedMotion: false,
      quality: this.isMobileViewport ? 'low' : 'high',
      pixelRatio: this.appliedPixelRatio,
      width: this.width,
      height: this.height,
      drawCalls: 0,
      triangles: 0,
      geometries: 0,
      textures: 0,
      assetLoadMs: this.assetLoadMs,
      textureProgress: this.textureProgress,
      phoenixVariant: 'anticipation266',
      dragonVariant: SELECTED_DRAGON,
      roofLoaded: false,
      terrainLoaded: false,
      vfxMode: 'baseline',
      visibleTrails: 0,
      atmosphereMode: 'baseline',
      atmosphereLayers: 0,
      depthMode: 'baseline',
      waterMode: 'baseline',
      fxStats: { wisps: 0, bank: 0, roof: 0, wingWakes: 0, maskBuilds: 0 },
      phoenixAmbient: false,
      phoenixClipTime: 0,
      phoenixRootModel: [0, 0, 0],
      dragon: null,
      birdsVisible: 0,
      goatReady: false,
    };
  }

  private handleFailure(reason: string): void {
    if (this.disposed) return;
    this.loadError = reason;
    this.ready = false;
    this.lastTelemetry = { ...this.lastTelemetry, ready: false, fallback: true, loadError: reason };
    this.callbacks.onGoatReadyChange(false);
    this.callbacks.onError(reason);
  }

  public async initialize(): Promise<void> {
    const startMs = performance.now();
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.glCanvas,
        antialias: !this.isMobileViewport,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      this.handleFailure(err instanceof Error ? err.message : 'WebGL context unavailable');
      return;
    }

    const renderer = this.renderer;
    renderer.setClearColor(0x3a1916, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.autoClear = false;
    this.glCanvas.addEventListener('webglcontextlost', this.onContextLostBound, false);

    try {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const glRendererStr = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : String(gl.getParameter(gl.RENDERER));
      this.callbacks.onSoftwareRendererDetected(isSoftwareWebGLRenderer(glRendererStr));
    } catch {
      this.callbacks.onSoftwareRendererDetected(false);
    }

    try {
      const legacyReady = new Promise<void>((resolve, reject) => {
        this.landscape = new HeroLandscapePass(renderer, this.width, this.height, resolve, reject);
      });
      legacyReady.catch(() => undefined);

      const landscape = this.landscape!;
      const slots = textureSlots(landscape.scene);
      const landscapeReady = waitForTextures(slots, {
        isDisposed: () => this.disposed,
        onProgress: (p) => {
          this.textureProgress = p;
        },
      });

      const riverMat = landscape.getRiverMesh().material;
      if (!Array.isArray(riverMat)) {
        this.riverLook = createRiverLook(riverMat);
      }
      const hemi = new THREE.HemisphereLight(0xffe6b8, 0x8c5638, 2.2);
      const key = new THREE.DirectionalLight(0xffd3a0, 3.0);
      const fill = new THREE.DirectionalLight(0xe5cfa8, 1.35);
      key.position.set(-4, 7, 7);
      fill.position.set(4, -1.5, 6);
      landscape.scene.add(hemi, key, fill);

      if (!this.isMobileViewport) {
        this.goatOverlay = new GoatWebGLOverlay(
          renderer,
          this.width,
          this.height,
          () => {
            if (!this.disposed) this.callbacks.onGoatReadyChange(true);
          },
          () => {
            if (!this.disposed) this.callbacks.onGoatReadyChange(false);
          },
        );
      }

      const gltfLoader = new GLTFLoader();
      const [phoenixGltf, roofGltf, terrainGltf, creatures] = await Promise.all([
        gltfLoader.loadAsync(phoenixAnticipationURL),
        gltfLoader.loadAsync(tiledRoofURL),
        gltfLoader.loadAsync(terrainURL),
        createCombinedCreatures(landscape.scene),
        this.fxOverlay.loadAssets(),
        landscapeReady,
      ]);

      if (this.disposed) {
        disposeObjectTree(phoenixGltf.scene);
        disposeObjectTree(roofGltf.scene);
        disposeObjectTree(terrainGltf.scene);
        creatures.dispose();
        return;
      }

      this.assetLoadMs = Number((performance.now() - startMs).toFixed(1));
      this.combined = creatures;

      this.valleyDepth = createValleyDepth(landscape.scene, HERO_WORLD_ANCHORS.camera.basePos);
      this.atmosphereLook = createAtmosphereLook(
        landscape.scene,
        { hemi, key, fill },
        HERO_WORLD_ANCHORS.sunHorizon,
      );
      this.cinematicVfx = createCinematicVfx(landscape.scene);

      // Register baked terracotta roof at exact measured perch world contact
      const roof = roofGltf.scene;
      roof.position.copy(this.contact);
      landscape.scene.add(roof);
      this.roofModel = roof;

      // Harmonize continuous 3D riverbank underlay at runtime (pinned GLB binary untouched)
      const terrain = terrainGltf.scene;
      terrain.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.renderOrder = 0;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.toneMapped = true;
        mat.color?.setHex(mesh.name.includes('shore') ? 0x9b9082 : 0x7c8d62);
      });
      landscape.scene.add(terrain);
      this.terrainModel = terrain;

      // Register Phoenix anticipation266 GLB & AnimationMixer
      const phoenix = phoenixGltf.scene;
      this.phoenixModel = phoenix;
      this.phoenixRootNode = phoenix.getObjectByName('Root') ?? null;
      if (!this.phoenixRootNode) {
        throw new Error('Phoenix GLB missing Root node');
      }
      const clip = phoenixGltf.animations.find((a: THREE.AnimationClip) => a.name === 'Phoenix_Takeoff_Full_Candidate');
      if (!clip || clip.tracks.length !== 34) {
        throw new Error('Phoenix GLB missing Phoenix_Takeoff_Full_Candidate clip');
      }
      phoenix.scale.setScalar(cfg.scale);
      phoenix.position.copy(this.contact).sub(this.modelContactVec);
      landscape.scene.add(phoenix);

      this.mixer = new THREE.AnimationMixer(phoenix);
      this.action = this.mixer.clipAction(clip);
      this.action.setLoop(THREE.LoopOnce, 1);
      this.action.clampWhenFinished = true;
      this.action.play();

      this.sampleWingWakes();
      this.sceneFxEvents = buildSceneFx({
        launch: HERO_WORLD_ANCHORS.groundLaunch,
        dragonVariant: SELECTED_DRAGON,
        wingEvents: this.wingWakeEvents,
        roof: this.contact.toArray(),
        modelOrigin: this.contact.clone().sub(this.modelContactVec).toArray(),
        scale: cfg.scale,
      });

      this.ready = true;
      this.playCount = 1;
      this.resize(this.width, this.height);
      const anchors = this.resolveAnchors();
      this.callbacks.onReady(anchors);
      this.callbacks.onAnchorsResolved(anchors);
    } catch (err) {
      this.handleFailure(err instanceof Error ? err.message : 'Cinematic 266 initialization failed');
    }
  }

  private sampleWingWakes(): void {
    if (!this.phoenixModel || !this.phoenixRootNode || !this.mixer || !this.action) return;
    const sides: Array<'L' | 'R'> = ['L', 'R'];
    const joints = sides.map(
      (s) => this.phoenixModel!.getObjectByName(`WingTip.${s}`) ?? this.phoenixModel!.getObjectByName(`WingTip${s}`),
    );
    if (joints.some((j) => !j)) return;

    const samples: WingTipSample[][] = [[], []];
    const tipVec = new THREE.Vector3();
    const rootVec = new THREE.Vector3();
    try {
      for (let i = 0; i <= 204; i++) {
        const t = 1 + i / 60;
        this.action.paused = false;
        this.mixer.setTime(t);
        this.phoenixModel.updateMatrixWorld(true);
        this.phoenixModel.worldToLocal(this.phoenixRootNode.getWorldPosition(rootVec));
        joints.forEach((joint, idx) => {
          this.phoenixModel!.worldToLocal(joint!.getWorldPosition(tipVec));
          samples[idx].push({ t, root: rootVec.toArray(), tip: tipVec.toArray() });
        });
      }
      this.wingTipSamples = samples;
      this.wingWakeEvents = sides
        .flatMap((side, idx) => downstrokeEvents(samples[idx], side))
        .sort((a, b) => a.t - b.t);
    } finally {
      this.action.paused = false;
      this.mixer.setTime(0);
      this.action.paused = true;
      this.phoenixModel.updateMatrixWorld(true);
    }
  }

  private resolveAnchors(): ResolvedHeroAnchors {
    const landscape = this.landscape;
    if (!landscape) return resolveHeroSceneAnchors(this.width, this.height);
    return resolveHeroSceneAnchors(this.width, this.height, {
      cameraPreset: landscape.getCameraPreset(),
      projectWorld: (pt) => landscape.projectWorld(pt),
    });
  }

  public resize(width: number, height: number): void {
    if (this.disposed || !this.renderer || !this.landscape) return;
    this.width = Math.max(320, Math.round(width));
    this.height = Math.max(180, Math.round(height));
    const tier = toLabTier(this.activeQuality, this.isMobileViewport, this.governor.tier);
    this.budget = layoutBudget(this.width, this.height, tier);

    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const areaBudgetScale = Math.sqrt(this.budget.cap / Math.max(1, this.width * this.height));
    this.appliedPixelRatio = Number(Math.min(dpr, Math.max(0.55, areaBudgetScale)).toFixed(3));

    this.renderer.setPixelRatio(this.appliedPixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.landscape.setSize(this.width, this.height);
    this.goatOverlay?.setSize(this.width, this.height);
    this.fxOverlay.resize(this.width, this.height);

    if (this.ready) {
      this.callbacks.onAnchorsResolved(this.resolveAnchors());
      if (this.lastFrameCtx) {
        this.stepFrame({ ...this.lastFrameCtx, dtSec: 0, wallDtSec: 0 }, true);
      }
    }
  }

  public setQuality(quality: QualityLevel): void {
    this.activeQuality = quality;
    if (this.ready) {
      this.resize(this.width, this.height);
    }
  }

  public replay(): void {
    this.sceneTimeSec = 0;
    this.paused = false;
    this.playCount += 1;
    this.governor.reset();
    if (this.ready && this.lastFrameCtx) {
      this.stepFrame({ ...this.lastFrameCtx, dtSec: 0, wallDtSec: 0 }, true);
    }
  }

  public seek(seconds: number): void {
    if (!Number.isFinite(seconds)) return;
    this.sceneTimeSec = Math.max(0, Math.min(24, seconds));
    this.paused = true;
    if (this.ready && this.lastFrameCtx) {
      this.stepFrame({ ...this.lastFrameCtx, dtSec: 0, wallDtSec: 0 }, true);
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.ready && this.lastFrameCtx) {
      this.stepFrame({ ...this.lastFrameCtx, dtSec: 0, wallDtSec: 0 }, false);
    }
  }

  public getTelemetry(): Cinematic266Telemetry {
    return this.lastTelemetry;
  }

  private buildGoatGaze(
    t: number,
    dragonPos: [number, number, number] | null,
    landscape: HeroLandscapePass,
  ): GoatGazeOverride | null {
    if (t >= INTRO_END || !this.phoenixRootNode || !this.phoenixModel) return null;

    const dragonNorm = dragonPos
      ? landscape.projectWorld({ x: dragonPos[0], y: dragonPos[1] + 0.5, z: dragonPos[2] })
      : { normX: 0.42, normY: 0.28 };
    this.phoenixRootNode.getWorldPosition(this.worldTmp);
    const phoenixNorm = landscape.projectWorld({
      x: this.worldTmp.x,
      y: this.worldTmp.y,
      z: this.worldTmp.z,
    });

    const wDragon = smoothstep01(0.55, 1.35, t);
    const wPhoenix = smoothstep01(2.2, 3.1, t);
    const wReunion = smoothstep01(5.0, 5.9, t);
    const handoff = 1 - smoothstep01(6.8, INTRO_END, t);

    let gx = 0.14 + (dragonNorm.normX - 0.14) * wDragon;
    let gy = 0.78 + (dragonNorm.normY - 0.78) * wDragon;
    gx = gx + (phoenixNorm.normX - gx) * wPhoenix;
    gy = gy + (phoenixNorm.normY - gy) * wPhoenix;
    const midX = (dragonNorm.normX + phoenixNorm.normX) * 0.5;
    const midY = (dragonNorm.normY + phoenixNorm.normY) * 0.5;
    gx = gx + (midX - gx) * wReunion;
    gy = gy + (midY - gy) * wReunion;

    return {
      targetNormX: clamp01(gx),
      targetNormY: clamp01(gy),
      blendWeight: handoff,
      mode: t < 0.65 ? 'neutral' : t < 2.55 ? 'dragon' : t < 5.0 ? 'phoenix' : 'reunion',
      earAlertness: t < 0.6 ? 0.55 : 1.15 - 0.35 * smoothstep01(5.6, INTRO_END, t),
    };
  }

  public stepFrame(ctx: EngineFrameContext, snapGoat = false): void {
    this.lastFrameCtx = ctx;
    if (!this.ready || this.disposed || !this.renderer || !this.landscape || !this.phoenixModel || !this.phoenixRootNode) {
      return;
    }

    const reduced = ctx.isReducedMotion || !ctx.config.enabled || ctx.config.quality === 'static';
    if (!reduced && !this.paused && ctx.wallDtSec > 0) {
      const frameMs = ctx.wallDtSec * 1000;
      if (!this.isMobileViewport && this.activeQuality === 'high' && this.governor.record(frameMs)) {
        this.resize(this.width, this.height);
      }
      this.sceneTimeSec += Math.min(0.1, ctx.wallDtSec);
    }

    const t = reduced ? INTRO_END : this.sceneTimeSec;
    const shot = directorFrame(Math.min(12, t), {
      reduced,
      mobile: this.isMobileViewport,
      enabled: t < INTRO_END,
    });

    // 1. Phoenix GLB animation + C1 ambient continuation beyond 8.0s
    const ph = phoenixAmbientAt(t);
    this.action!.paused = false;
    this.mixer!.setTime(ph.clipTime);
    this.action!.paused = true;
    if (ph.isAmbient) {
      this.phoenixRootNode.position.set(ph.rootModelPos[0], ph.rootModelPos[1], ph.rootModelPos[2]);
    }
    this.phoenixModel.visible = ctx.config.layers.phoenix;
    this.phoenixModel.updateMatrixWorld(true);

    // 2. Landscape pass with single unified clock + director/mouse camera handoff
    // Suppress legacy HeroLandscapePass ground-launch cloud plate so river water stays completely clean!
    const useDirectorPointer = shot.directed && t < INTRO_END;
    const landscapeCtx: EngineFrameContext = {
      ...ctx,
      elapsedSec: t,
      isReducedMotion: reduced,
      pointer: useDirectorPointer
        ? {
            ...ctx.pointer,
            normalizedX: shot.pointerX,
            normalizedY: shot.pointerY,
            isInsideHero: true,
            isActive: true,
          }
        : ctx.pointer,
      viewport: {
        ...ctx.viewport,
        width: this.width,
        height: this.height,
        isMobile: this.isMobileViewport,
        hasFinePointer: useDirectorPointer ? true : ctx.viewport.hasFinePointer,
        devicePixelRatio: this.appliedPixelRatio,
      },
      config: {
        ...ctx.config,
        parallax: {
          ...ctx.config.parallax,
          mouseEnabled: useDirectorPointer ? true : ctx.config.parallax.mouseEnabled,
          intensity: useDirectorPointer ? 1 : ctx.config.parallax.intensity,
        },
        layers: {
          ...ctx.config.layers,
          clouds: false,
        },
      },
    };

    this.landscape.update(landscapeCtx);
    this.riverLook?.apply('current266');
    this.valleyDepth?.apply('relief266');
    const dawnWarmth =
      this.atmosphereLook?.apply('dawn266', t, { reduced, mobile: this.isMobileViewport }) ?? 0;

    if (this.roofModel) this.roofModel.visible = ctx.config.layers.landscape;
    if (this.terrainModel) this.terrainModel.visible = ctx.config.layers.landscape;

    // 3. Articulated Dragon + 32-frame Swallows
    const creatureState = this.combined?.update(t, this.landscape.camera, {
      mobile: this.isMobileViewport,
      reducedMotion: reduced,
      visible: ctx.config.layers.dragon,
      dragonVariant: SELECTED_DRAGON,
      dawnWarmth,
    }) ?? { dragon: null, birds: [] };

    // 4. World-space wingtip ribbons + restrained dawn sky/sun look
    const visibleTrails =
      this.cinematicVfx?.update({
        enabled: ctx.config.layers.vfx && ctx.config.layers.phoenix && !reduced,
        t,
        model: this.phoenixModel,
        camera: this.landscape.camera,
        samples: this.wingTipSamples,
        mobile: this.isMobileViewport,
        reduced,
        release: RELEASE,
      }) ?? 0;

    // 5. Desktop Đinh Mùi Goat Pass 1 inside the exact same WebGLRenderer
    const liveAnchors = this.resolveAnchors();
    if (this.goatOverlay) {
      const goatGaze = this.buildGoatGaze(t, creatureState.dragon?.p ?? null, this.landscape);
      this.goatOverlay.update(ctx, liveAnchors, goatGaze, snapGoat);
    }

    // 6. Composite passes into single WebGLRenderer
    this.renderer.clear(true, true, true);
    let drawCalls = 0;
    let triangles = 0;
    if (this.landscape.isVisible()) {
      this.renderer.render(this.landscape.scene, this.landscape.camera);
      drawCalls += this.renderer.info.render.calls;
      triangles += this.renderer.info.render.triangles;
    }
    if (this.goatOverlay?.isVisible()) {
      this.renderer.clearDepth();
      this.renderer.render(this.goatOverlay.scene, this.goatOverlay.camera);
      drawCalls += this.renderer.info.render.calls;
      triangles += this.renderer.info.render.triangles;
    }

    // 7. Synchronized 2D FX pass (river-masked bank mist, roof downwash, perch shadow, wing wakes)
    const fxStats = this.fxOverlay.render({
      t,
      camera: this.landscape.camera,
      model: this.phoenixModel,
      rootNode: this.phoenixRootNode,
      contact: this.contact,
      phoenixScale: cfg.scale,
      dragon: creatureState.dragon,
      wingWakeEvents: this.wingWakeEvents,
      sceneFxEvents: this.sceneFxEvents,
      mobile: this.isMobileViewport,
      reduced,
      effectsEnabled: ctx.config.layers.vfx && !reduced,
      dragonVisible: ctx.config.layers.dragon,
      maskScale: this.budget.maskScale,
    });

    const phaseState: 'WAIT_READY' | 'INTRO' | 'AMBIENT' = t < INTRO_END && !reduced ? 'INTRO' : 'AMBIENT';
    if (phaseState !== this.lastPhaseState) {
      this.lastPhaseState = phaseState;
      this.callbacks.onPhaseChange(phaseState, this.playCount);
    }

    const tier = toLabTier(this.activeQuality, this.isMobileViewport, this.governor.tier);
    this.lastTelemetry = {
      runtime: 'cinematic-266',
      ready: true,
      fallback: false,
      loadError: null,
      t: Number(t.toFixed(3)),
      paused: this.paused,
      phase: shot.phase,
      state: phaseState,
      isMobileViewport: this.isMobileViewport,
      reducedMotion: reduced,
      quality: tier,
      pixelRatio: this.appliedPixelRatio,
      width: this.width,
      height: this.height,
      drawCalls,
      triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      assetLoadMs: this.assetLoadMs,
      textureProgress: this.textureProgress,
      phoenixVariant: 'anticipation266',
      dragonVariant: SELECTED_DRAGON,
      roofLoaded: Boolean(this.roofModel),
      terrainLoaded: Boolean(this.terrainModel),
      vfxMode: this.cinematicVfx?.mode ?? 'baseline',
      visibleTrails,
      atmosphereMode: this.atmosphereLook?.mode ?? 'baseline',
      atmosphereLayers: this.atmosphereLook?.layers ?? 0,
      depthMode: this.valleyDepth?.mode ?? 'baseline',
      waterMode: this.riverLook?.mode ?? 'baseline',
      fxStats,
      phoenixAmbient: ph.isAmbient,
      phoenixClipTime: Number(ph.clipTime.toFixed(4)),
      phoenixRootModel: this.phoenixRootNode.position.toArray().map((v) => Number(v.toFixed(4))),
      dragon: creatureState.dragon
        ? {
            p: creatureState.dragon.p.map((v) => Number(v.toFixed(3))),
            width: Number(creatureState.dragon.width.toFixed(3)),
            pitch: Number(creatureState.dragon.headingPitch.toFixed(4)),
            waterMask: creatureState.dragon.waterMask ?? null,
          }
        : null,
      birdsVisible: creatureState.birds.filter((b) => b.visible).length,
      goatReady: Boolean(this.goatOverlay?.isReady()),
    };
  }

  public dispose(): void {
    this.disposed = true;
    this.ready = false;
    this.glCanvas.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.mixer?.stopAllAction();
    if (this.phoenixModel) {
      this.mixer?.uncacheRoot(this.phoenixModel);
      disposeObjectTree(this.phoenixModel);
      this.phoenixModel = null;
    }
    disposeObjectTree(this.roofModel);
    this.roofModel = null;
    disposeObjectTree(this.terrainModel);
    this.terrainModel = null;
    this.cinematicVfx?.dispose();
    this.combined?.dispose();
    this.goatOverlay?.dispose();
    this.landscape?.dispose();
    this.fxOverlay.dispose();
    this.renderer?.dispose();
    this.renderer = null;
  }
}
