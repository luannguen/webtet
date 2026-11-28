export type QualityLevel = 'high' | 'balanced' | 'low' | 'static';

export type MasterPhase =
  | 'awakening'
  | 'dragon-rising'
  | 'phoenix-dance'
  | 'harmony'
  | 'reunion'
  | 'blessing'
  | 'return';

export type DragonState =
  | 'Hidden'
  | 'EmergingFromCloud'
  | 'Rising'
  | 'Gliding'
  | 'SerpentineFlight'
  | 'CirclingDrum'
  | 'LookingAtPhoenix'
  | 'ReunionDance'
  | 'Blessing'
  | 'DivingIntoCloud'
  | 'Returning';

export type PhoenixState =
  | 'Hidden'
  | 'Awakening'
  | 'WingOpening'
  | 'Rising'
  | 'Flapping'
  | 'Gliding'
  | 'Banking'
  | 'FeatherDance'
  | 'ReunionDance'
  | 'Blessing'
  | 'Returning';

export type SwallowFlightState =
  | 'Flapping'
  | 'Gliding'
  | 'Ascending'
  | 'Descending'
  | 'Banking'
  | 'FollowingFlock'
  | 'LeavingScene';

export type GiftBoxState =
  | 'Idle'
  | 'Hovered'
  | 'Opening'
  | 'Opened'
  | 'RevealingProducts'
  | 'ProductInspecting'
  | 'Closing'
  | 'Reset';

export type ScrollSceneProgress = number;

export interface Vec2 {
  x: number;
  y: number;
}

export interface ViewportMetrics {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  hasFinePointer: boolean;
  devicePixelRatio: number;
}

export interface PointerState {
  normalizedX: number; // -1..1
  normalizedY: number; // -1..1
  viewportX: number;   // 0..100%
  viewportY: number;   // 0..100%
  velocityX: number;
  velocityY: number;
  isInsideHero: boolean;
  isActive: boolean;
}

export interface SceneLightingConfig {
  enabled: boolean;
  lanternSpillIntensity: number; // 0..1.5
  lanternSpillRadiusPx: number;  // 160..420
  skyRaysIntensity: number;      // 0..1.5
  bloomIntensity: number;        // 0..1.2
  fogOpacity: number;            // 0..1
  windMultiplier: number;        // 0..2.0
}

export interface SceneLayerVisibility {
  landscape: boolean;
  clouds: boolean;
  drum: boolean;
  dragon: boolean;
  phoenix: boolean;
  swallows: boolean;
  lanterns: boolean;
  blossoms: boolean;
  vfx: boolean;
}

export interface SeasonalSceneConfig {
  schemaVersion: '2.3.0';
  enabled: boolean;
  quality: QualityLevel;
  masterCycleSeconds: number;
  dragon: {
    enabled: boolean;
    flightDuration: number;
    bodyWaveAmplitude: number;
    segmentCount: number;
    interactive: boolean;
    scale: number;
  };
  phoenix: {
    enabled: boolean;
    flightDuration: number;
    wingFlapDuration: number;
    tailMotionEnabled: boolean;
    scale: number;
  };
  birds: {
    enabled: boolean;
    maxSwallows: number;
    maxLacBirds: number;
  };
  petals: {
    enabled: boolean;
    maxParticles: number;
    interactiveWind: boolean;
    sparkleEnabled: boolean;
  };
  drum: {
    enabled: boolean;
    rotationDuration: number;
    lightSweepEnabled: boolean;
  };
  unboxing: {
    enabled: boolean;
    hoverEnabled: boolean;
    clickEnabled: boolean;
    scrollEnabled: boolean;
    hoverDwellMs: number;
  };
  parallax: {
    mouseEnabled: boolean;
    scrollEnabled: boolean;
    intensity: number;
    dampingK: number;
  };
  lighting: SceneLightingConfig;
  layers: SceneLayerVisibility;
}

export interface MasterTimelineSnapshot {
  cycleTime: number;      // 0..30s
  normalized: number;     // 0..1
  phase: MasterPhase;
  phaseProgress: number;  // 0..1 within phase
  dragonState: DragonState;
  phoenixState: PhoenixState;
  reunionIntensity: number;  // 0..1
  blessingIntensity: number; // 0..1
  windGust: number;          // 0..1
}

export interface EngineFrameContext {
  nowMs: number;
  dtSec: number;
  /** Real active wall-clock delta in seconds (0 on tab-resume spikes >1.2s or reduced motion; max 0.55s). */
  wallDtSec: number;
  elapsedSec: number;
  timeline: MasterTimelineSnapshot;
  pointer: PointerState;
  viewport: ViewportMetrics;
  heroExitProgress: number; // 0..1
  config: SeasonalSceneConfig;
  isReducedMotion: boolean;
}

export type FrameSubscriber = (ctx: EngineFrameContext) => void;
