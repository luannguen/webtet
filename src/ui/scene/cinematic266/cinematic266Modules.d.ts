declare module '*.png?url' {
  const src: string;
  export default src;
}

declare module '*motion-prep-265/scene-performance-266/performance.mjs' {
  import type * as THREE from 'three';

  export type LabQualityTier = 'high' | 'balanced' | 'low';

  export interface LayoutBudgetResult {
    pixelRatio: number;
    sceneW: number;
    sceneH: number;
    maskScale: number;
    cap: number;
  }

  export interface FrameBudgetGovernor {
    readonly tier: LabQualityTier;
    reset(): void;
    record(ms: number): boolean;
  }

  export interface TextureSlot {
    value: THREE.Texture | null;
  }

  export interface TextureProgress {
    total: number;
    loaded: number;
  }

  export function layoutBudget(w: number, h: number, quality: LabQualityTier): LayoutBudgetResult;
  export function createFrameBudget(initial?: LabQualityTier): FrameBudgetGovernor;
  export function textureSlots(scene: THREE.Object3D): TextureSlot[];
  export function textureProgress(slots: TextureSlot[]): TextureProgress;
  export function waitForTextures(
    slots: TextureSlot[],
    options?: {
      isDisposed?: () => boolean;
      onProgress?: (p: TextureProgress) => void;
      timeout?: number;
    },
  ): Promise<TextureProgress>;
}

declare module '*motion-prep-265/scene-director-266/scene-director.mjs' {
  export interface DirectorFrameState {
    t: number;
    phase: 'Anticipation' | 'Push' | 'Lift' | 'Ascent' | 'Ambient';
    pointerX: number;
    pointerY: number;
    directed: boolean;
  }

  export function directorFrame(
    time: number,
    options?: { reduced?: boolean; mobile?: boolean; enabled?: boolean },
  ): DirectorFrameState;
}

declare module '*motion-prep-265/cinematic-vfx-266/vfx-runtime.mjs' {
  import type * as THREE from 'three';

  export interface WingTipSample {
    t: number;
    root: number[];
    tip: number[];
  }

  export interface CinematicVfxController {
    readonly mode: 'baseline' | 'cinematic266';
    update(params: {
      enabled: boolean;
      t: number;
      model: THREE.Object3D;
      camera: THREE.Camera;
      samples: WingTipSample[][];
      mobile?: boolean;
      reduced?: boolean;
      release?: number;
    }): number;
    dispose(): void;
  }

  export function createCinematicVfx(scene: THREE.Scene): CinematicVfxController;
}

declare module '*motion-prep-265/cinematic-vfx-266/vfx-math.mjs' {
  export interface SplitMistWisp {
    kind: 'bank' | 'roof';
    p: [number, number, number];
    dir: [number, number, number];
    width: number;
    opacity: number;
  }

  export function splitMistAt(
    dragon: { emergenceOrigin?: number[]; v: number[] } | null | undefined,
    t: number,
    options?: { mobile?: boolean; reduced?: boolean },
  ): SplitMistWisp[];
}

declare module '*motion-prep-265/phoenix-takeoff-265/takeoff-reference.mjs' {
  export const RELEASE: number;
  export const INTRO_END: number;
}

declare module '*motion-prep-265/valley-atmosphere-266/atmosphere-look.mjs' {
  import type * as THREE from 'three';

  export interface SceneLightsRig {
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
  }

  export interface AtmosphereLookAdapter {
    readonly mode: 'baseline' | 'dawn266';
    readonly layers: number;
    apply(
      next: 'baseline' | 'dawn266',
      t: number,
      options?: { reduced?: boolean; mobile?: boolean },
    ): number;
  }

  export function createAtmosphereLook(
    scene: THREE.Scene,
    lights: SceneLightsRig,
    sun: { readonly x: number; readonly y: number; readonly z: number },
  ): AtmosphereLookAdapter;
}

declare module '*motion-prep-265/valley-depth-266/valley-depth.mjs' {
  import type * as THREE from 'three';

  export interface ValleyDepthAdapter {
    readonly mode: 'baseline' | 'relief266';
    readonly layers: string[];
    apply(next: 'baseline' | 'relief266'): void;
  }

  export function createValleyDepth(
    scene: THREE.Scene,
    eye: { readonly x: number; readonly y: number; readonly z: number },
  ): ValleyDepthAdapter;
}

declare module '*motion-prep-265/valley-water-266/river-look.mjs' {
  import type * as THREE from 'three';

  export interface RiverLookAdapter {
    readonly mode: 'baseline' | 'current266';
    apply(next: 'baseline' | 'current266'): void;
  }

  export function createRiverLook(material: THREE.Material): RiverLookAdapter;
}

declare module '*motion-prep-265/visual-resource-lab-265/combined-creatures.mjs' {
  import type * as THREE from 'three';

  export interface CombinedDragonState {
    p: [number, number, number];
    v: [number, number, number];
    width: number;
    emergenceOrigin: [number, number, number];
    waterMask?: number;
    worldRevealY?: number;
    emergenceProgress: number;
    emergenceAura: number;
    headingPitch: number;
    phase: number;
    amplitude: number;
    opacity: number;
  }

  export interface CombinedBirdState {
    index: number;
    frame: number;
    glide: number;
    bank: number;
    visible: boolean;
  }

  export interface CombinedCreaturesState {
    dragon: CombinedDragonState | null;
    birds: CombinedBirdState[];
  }

  export interface CombinedCreaturesController {
    update(
      t: number,
      camera: THREE.Camera,
      options?: {
        mobile?: boolean;
        reducedMotion?: boolean;
        visible?: boolean;
        dragonVariant?: string;
        dawnWarmth?: number;
      },
    ): CombinedCreaturesState;
    dispose(): void;
    getState(): CombinedCreaturesState;
  }

  export function createCombinedCreatures(scene: THREE.Scene): Promise<CombinedCreaturesController>;
}

declare module '*motion-prep-265/visual-resource-lab-265/combined-motion.mjs' {
  export interface PhoenixAmbientState {
    isAmbient: boolean;
    clipTime: number;
    rootModelPos: [number, number, number];
    velocity: [number, number, number];
  }

  export function phoenixAmbientAt(t: number): PhoenixAmbientState;
}

declare module '*motion-prep-265/visual-resource-lab-265/dragon-flight.mjs' {
  export const SELECTED_DRAGON: string;
}

declare module '*motion-prep-265/phoenix-roof-registration-265/roof-registration.mjs' {
  export function reliefPoint(cfg: Record<string, unknown>, px: number, py: number): [number, number, number];
}

declare module '*motion-prep-265/river-occlusion-reference.mjs' {
  export function worldAtUV(u: number, v: number): [number, number, number];
  export function shorelineMask(u: number, v: number): number;
}

declare module '*motion-prep-265/effects-resource-265/effect-motion.mjs' {
  export function contactShadow(height: number, visibility?: number): { opacity: number; scale: number };
  export function moteAt(
    index: number,
    age: number,
    options?: { mobile?: boolean; reducedMotion?: boolean },
  ): { visible: boolean; opacity: number; x: number; y: number };
}

declare module '*motion-prep-265/visual-resource-lab-265/wing-wake.mjs' {
  export interface WingWakeEvent {
    t: number;
    side: 'L' | 'R';
    origin: number[];
    strength: number;
    speed: number;
  }

  export interface ActiveWingWake {
    side: 'L' | 'R';
    emittedAt: number;
    p: [number, number, number];
    end: [number, number, number];
    opacity: number;
    width: number;
  }

  export function downstrokeEvents(
    samples: Array<{ t: number; root: number[]; tip: number[] }>,
    side: 'L' | 'R',
  ): WingWakeEvent[];

  export function activeWingWakes(
    events: WingWakeEvent[],
    t: number,
    options?: { mobile?: boolean; reducedMotion?: boolean },
  ): ActiveWingWake[];
}

declare module '*motion-prep-265/visual-resource-lab-265/scene-fx.mjs' {
  export interface SceneFxEvent {
    id: string;
    kind: 'bank' | 'roof';
    t: number;
    origin: number[];
    velocity: number[];
    life: number;
    strength: number;
    width: number;
  }

  export interface SceneFxWisp {
    id: string;
    kind: 'bank' | 'roof';
    p: [number, number, number];
    dir: [number, number, number];
    width: number;
    opacity: number;
    energy: number;
  }

  export function buildSceneFx(params: {
    launch: { readonly x: number; readonly y: number; readonly z: number };
    dragonVariant?: string;
    wingEvents?: Array<{
      t: number;
      side: 'L' | 'R';
      origin: number[];
      strength: number;
      speed: number;
    }>;
    roof: number[];
    modelOrigin: number[];
    scale: number;
  }): SceneFxEvent[];

  export function sceneFxAt(
    events: SceneFxEvent[],
    t: number,
    options?: { mobile?: boolean; reducedMotion?: boolean; dragonVisible?: boolean },
  ): { wisps: SceneFxWisp[]; bankActivity: number; roofActivity: number };
}

declare module '*motion-prep-265/phoenix-ankle-clearance-265/fit.json' {
  interface PhoenixPerchFitConfig {
    perchPixel: [number, number];
    modelContact: [number, number, number];
    scale: number;
    [key: string]: unknown;
  }

  const fitConfig: PhoenixPerchFitConfig;
  export default fitConfig;
}
