export * from './engine/types';
export * from './engine/sceneConfig';
export {
  AdaptiveBudgetGuard,
  getCanvas2DRenderScale,
  getQualityRenderScale,
  getRenderBudgetProfile,
  isSoftwareWebGLRenderer,
} from './engine/renderBudget';
export type { RenderBudgetProfile } from './engine/renderBudget';
export { TimelineController } from './engine/TimelineController';
export { MotionPathController } from './engine/MotionPathController';
export { ParallaxController, HERO_PARALLAX_LAYERS } from './engine/ParallaxController';
export { ScrollController } from './engine/ScrollController';
export { AccessibilityController } from './engine/AccessibilityController';
export { SeasonalExperienceEngine, seasonalEngine } from './engine/SeasonalExperienceEngine';
export {
  EntranceChoreographyController,
  ENTRANCE_DURATION_SEC,
  LATE_READY_CUTOFF_SEC,
  evaluateEntrancePose,
  getDragonNeutralSlot,
  getPhoenixNeutralSlot,
} from './engine/EntranceChoreography';
export type { EntrancePhaseState, EntranceSnapshot } from './engine/EntranceChoreography';

export { DragonKinematics } from './creatures/DragonKinematics';
export type { DragonFramePose, DragonSegmentPose } from './creatures/DragonKinematics';
export {
  DragonMeshDeformer,
  dragonRootPose,
  dragonWarpOffset,
  evaluateDragonMotionFrame,
  clampDragonRootOffset,
  DRAGON_RIG_META,
  DRAGON_RIG_ANCHORS,
  DRAGON_MESH_PACKED_VERTS,
  DRAGON_MESH_INDICES,
} from './creatures/DragonMeshRig';
export type { DragonEntranceOverride, DragonMotionFrame } from './creatures/DragonMeshRig';

export { PhoenixChoreography } from './creatures/PhoenixChoreography';
export type { PhoenixFramePose, TailPlumePose } from './creatures/PhoenixChoreography';
export {
  PhoenixMeshDeformer,
  evaluatePhoenixWingCurve,
  phoenixRootPose,
  evaluatePhoenixMotionFrame,
  clampPhoenixRootOffset,
  PHOENIX_RIG_META,
  PHOENIX_RIG_JOINTS,
  PHOENIX_MESH_PACKED_VERTS,
  PHOENIX_MESH_INDICES,
} from './creatures/PhoenixMeshRig';
export type { PhoenixEntranceOverride, PhoenixMotionFrame } from './creatures/PhoenixMeshRig';

export {
  GoatMeshDeformer,
  computeGoatGazePitchDeg,
  evaluateGoatMotionFrame,
  GOAT_PITCH_LIMITS_DEG,
  GOAT_MESH_META,
  GOAT_MESH_PACKED_VERTS,
  GOAT_MESH_INDICES,
} from './creatures/GoatMeshRig';
export type { GoatGazeMode, GoatGazeOverride, GoatMotionFrame } from './creatures/GoatMeshRig';

export { SwallowFlock } from './creatures/SwallowFlock';
export type { SwallowPose } from './creatures/SwallowFlock';

export { LacBirdFormation } from './creatures/LacBirdFormation';
export type { LacBirdPose } from './creatures/LacBirdFormation';

export { BronzeDrumMotion, BRONZE_PLINTH_ANCHOR } from './environment/BronzeDrumMotion';
export type { BronzeDrumPose, BronzePlinthAnchorContract } from './environment/BronzeDrumMotion';

export {
  HERO_WORLD_ANCHORS,
  HERO_NORMALIZED_DEFAULTS,
  GOAT_LEFT_CALIBRATION,
  CONCEPT16_ART_DIRECTION_CONTRACT,
  mapConceptNormToStage,
  mapConceptBoxToStage,
  computeVisibleAlphaRect,
  rectsOverlapAreaPx,
  computeDragonConceptSlot,
  computePhoenixConceptSlot,
  computeGoatConceptSlot,
  projectWorldPointDeterministic,
  getCameraPoseForPreset,
  resolveHeroSceneAnchors,
} from './environment/HeroSceneAnchors';
export type {
  Vec3Tuple,
  StagePoint,
  ProtectedRect,
  ConceptNormBox,
  SpriteAlphaNormBounds,
  ConceptStageSlot,
  HeroAnchorKey,
  HeroCameraPreset,
  ResolvedHeroAnchors,
} from './environment/HeroSceneAnchors';

export { PetalParticleSystem } from './environment/PetalParticleSystem';
export type { PetalParticle } from './environment/PetalParticleSystem';

export { evaluateBotanicalAndLanternPose } from './environment/BotanicalAndLanternMotion';
export type { EnvironmentalRigPose } from './environment/BotanicalAndLanternMotion';

export { sampleWindField, sampleFrameWind } from './environment/WindField';
export type { WindSample, WindSampleOptions } from './environment/WindField';

export {
  GiftUnboxingStateMachine,
  evaluateUnboxingChoreography,
  easeUnboxingProgress,
  inverseEaseUnboxingProgress,
  UNBOXING_MAX_LID_RAD,
  UNBOXING_MAX_CLASP_RAD,
} from './product/GiftUnboxingStateMachine';
export type {
  UnboxingState,
  UnboxingOpenPolicy,
  UnboxingSnapshot,
  UnboxingChoreographyPose,
  UnboxingListener,
  UnboxingVisualListener,
  UnboxingTimingConfig,
} from './product/GiftUnboxingStateMachine';
export { ProductTiltController } from './product/ProductTiltController';
export type { TiltPose } from './product/ProductTiltController';
export {
  BLENDER_PRODUCT_FOV_DEG,
  BRONZE_PLINTH_SEAT_GEOMETRY,
  GIFT_HOVER_FOCUS_SCALES,
  evaluateProductSeatPose,
} from './product/productSeatCalibration';
export type { ProductEditionId, ProjectedProductSeatPose } from './product/productSeatCalibration';
export { BoundedStripCache, sharedUnboxStripCache } from './product/unboxStripCache';
export type { StripCacheEntry } from './product/unboxStripCache';
