import { BRONZE_PLINTH_ANCHOR } from './BronzeDrumMotion';

export interface Vec3Tuple {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface StagePoint {
  /** Normalized stage X (0 = left, 1 = right). */
  normX: number;
  /** Normalized stage Y (0 = top, 1 = bottom). */
  normY: number;
  /** Projected CSS pixels relative to Hero stage top-left. */
  cssX: number;
  /** Projected CSS pixels relative to Hero stage top-left. */
  cssY: number;
  /** World-space position in shared Three.js PerspectiveCamera coordinates (if world-anchored). */
  world?: Vec3Tuple;
}

export interface ProtectedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Normalized visible bounds box inside full Concept 16 composition (1672x941, x right [0..1], y down [0..1],
 * including the fixed top navigation header so desktop `#top` stage maps 1:1 without hidden offsets).
 */
export interface ConceptNormBox {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/**
 * Measured non-transparent alpha bounding box within an artwork/sprite image [0..1].
 * Used to compare TRUE visible silhouettes rather than transparent DOM/canvas wrappers.
 */
export interface SpriteAlphaNormBounds {
  readonly widthPx: number;
  readonly heightPx: number;
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly visWFrac: number;
  readonly visHFrac: number;
}

export interface ConceptStageSlot {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly visibleBox: ProtectedRect;
}

/**
 * Single authoritative Art Direction Coordinate Contract calibrated directly against canonical
 * `docs/art-references/loc-xuan-v2/16-zodiac-hero-concept.png` (1672x941 RGB, SHA-256 4cb911e9...).
 *
 * All Hero desktop stages, WebGL creature overlays, static fallbacks, and Entrance choreography
 * MUST consume this contract and `BRONZE_PLINTH_ANCHOR` rather than per-component hardcoded offsets.
 */
export const CONCEPT16_ART_DIRECTION_CONTRACT = {
  referenceWidth: 1672,
  referenceHeight: 941,
  referenceAspect: 1672 / 941,
  /** Approximate normalized visible bounds in full 16:9 composition (including fixed navbar header). */
  targets: {
    header: { x0: 0.0, y0: 0.015, x1: 1.0, y1: 0.065 } as ConceptNormBox,
    logo: { x0: 0.125, y0: 0.015, x1: 0.245, y1: 0.065 } as ConceptNormBox,
    navOrderCta: { x0: 0.81, y0: 0.015, x1: 0.91, y1: 0.065 } as ConceptNormBox,
    title: { x0: 0.105, y0: 0.235, x1: 0.38, y1: 0.47 } as ConceptNormBox,
    leftCopyColumn: { x0: 0.095, y0: 0.19, x1: 0.425, y1: 0.83 } as ConceptNormBox,
    dragonFinal: { x0: 0.23, y0: 0.06, x1: 0.56, y1: 0.35 } as ConceptNormBox,
    phoenixFinal: { x0: 0.68, y0: 0.07, x1: 0.96, y1: 0.35 } as ConceptNormBox,
    sunDisc: {
      centerX: 0.638,
      centerY: 0.31,
      diameterNormW: 0.032,
      measuredConceptCenterX: 0.6594,
      measuredConceptCenterY: 0.3215,
    },
    pavilion: { x0: 0.79, y0: 0.35, x1: 0.96, y1: 0.55 } as ConceptNormBox,
    pavilionRoofCrest: { x: 0.88, y: 0.36 },
    stoneBridge: { x0: 0.72, y0: 0.49, x1: 0.82, y1: 0.58 } as ConceptNormBox,
    giftClosed: { x0: 0.53, y0: 0.41, x1: 0.72, y1: 0.73 } as ConceptNormBox,
    giftHoverFocus: {
      restScaleOfTarget: 0.9,
      hoverScaleOfTarget: 1.03,
      relativeHoverGain: 1.03 / 0.9,
      transitionMs: 260,
      maxContactDriftPx: 2.0,
    },
    bronzeDrum: { x0: 0.475, y0: 0.69, x1: 0.765, y1: 0.88, topSurfaceY: 0.72 } as ConceptNormBox & {
      readonly topSurfaceY: number;
    },
    goat: { x0: 0.8, y0: 0.53, x1: 1.0, y1: 0.89 } as ConceptNormBox,
    lanternLeft: { x0: 0.016, y0: 0.09, x1: 0.086, y1: 0.23 } as ConceptNormBox,
    lanternRight: { x0: 0.94, y0: 0.09, x1: 0.995, y1: 0.22 } as ConceptNormBox,
    foregroundCloudsBand: { x0: 0.0, y0: 0.78, x1: 1.0, y1: 1.0 } as ConceptNormBox,
  },
  /** Measured visible alpha bounds of active runtime sprites (Stage A audit `calibration-audit.json`). */
  spriteAlphaBounds: {
    dragonHero: {
      widthPx: 1200,
      heightPx: 645,
      x0: 0.0325,
      y0: 0.0605,
      x1: 0.9675,
      y1: 0.9395,
      visWFrac: 0.935,
      visHFrac: 0.8791,
    } as SpriteAlphaNormBounds,
    phoenixHero: {
      widthPx: 887,
      heightPx: 498,
      x0: 0.0271,
      y0: 0.0482,
      x1: 0.9729,
      y1: 0.9518,
      visWFrac: 0.9459,
      visHFrac: 0.9036,
    } as SpriteAlphaNormBounds,
    goatLeft: {
      widthPx: 441,
      heightPx: 470,
      x0: 0.0249,
      y0: 0.0043,
      x1: 0.9569,
      y1: 0.983,
      visWFrac: 0.932,
      visHFrac: 0.9787,
    } as SpriteAlphaNormBounds,
    drumPlinth: {
      widthPx: 593,
      heightPx: 475,
      x0: 0.0202,
      y0: 0.0253,
      x1: 0.9798,
      y1: 0.9747,
      visWFrac: 0.9595,
      visHFrac: 0.9495,
    } as SpriteAlphaNormBounds,
    editionSonSonUpright: {
      widthPx: 740,
      heightPx: 660,
      x0: 0.0095,
      y0: 0.0106,
      x1: 0.9905,
      y1: 0.9894,
      visWFrac: 0.9811,
      visHFrac: 0.9788,
    } as SpriteAlphaNormBounds,
    studioClosedSonSonBaseline: {
      widthPx: 840,
      heightPx: 840,
      x0: 0.0274,
      y0: 0.2881,
      x1: 0.8917,
      y1: 0.8,
      visWFrac: 0.8643,
      visHFrac: 0.5119,
    } as SpriteAlphaNormBounds,
    lanternBody: {
      widthPx: 244,
      heightPx: 444,
      x0: 0.0246,
      y0: 0.0135,
      x1: 0.9754,
      y1: 0.9865,
      visWFrac: 0.9508,
      visHFrac: 0.973,
    } as SpriteAlphaNormBounds,
  },
} as const;

export type HeroAnchorKey =
  | 'sunHorizon'
  | 'groundLaunch'
  | 'pavilionRoof'
  | 'stoneBridge'
  | 'dragonSkyNeutral'
  | 'phoenixSkyNeutral'
  | 'goatGround'
  | 'goatNeckPivot'
  | 'goatEye'
  | 'bronzePlinth'
  | 'giftBox';

export interface ResolvedHeroAnchors {
  stageWidth: number;
  stageHeight: number;
  cameraPreset: HeroCameraPreset;
  points: Record<HeroAnchorKey, StagePoint>;
  /** Visible projected width (px) of Đình Làng pavilion roof for Stage E Phoenix takeoff scaling. */
  pavilionRoofWidthPx: number;
  protectedRects: {
    navbar: ProtectedRect;
    headline: ProtectedRect;
    ctaGroup: ProtectedRect;
    giftBox: ProtectedRect;
  };
}

export type HeroCameraPreset = 'default' | 'camera-left' | 'camera-center' | 'camera-right' | 'camera-elevated';

/**
 * Single authoritative 3D world-space scene layout shared between:
 *  - Stage A (`HeroLandscapePass` Perspective 3D terrain, pavilion, bridge, river, rocks)
 *  - Stage B (`WATER-01` river shader & shoreline occlusion)
 *  - Stage C (`ATMOSPHERE-01` clouds, mist & sunrise rays)
 *  - Stage D (`ZODIAC-01` left-facing Đinh Mùi goat ground/neck/eye pivots)
 *  - Stage E (`ENTRANCE-01` Dragon lower-left ground launch + Phoenix Đình Làng roof launch + Goat gaze)
 *
 * Coordinate convention: Three.js right-handed Y-up; camera near z = +18.5 looking toward z = -18.
 * Reuses `BRONZE_PLINTH_ANCHOR` from `BronzeDrumMotion.ts` (zero duplicate constants).
 */
export const HERO_WORLD_ANCHORS = {
  camera: {
    fovDeg: 34,
    near: 0.5,
    far: 160,
    basePos: { x: 0.0, y: 2.35, z: 18.5 } as Vec3Tuple,
    baseTarget: { x: 0.4, y: 1.05, z: -18.0 } as Vec3Tuple,
  },
  sunHorizon: { x: 4.8, y: 6.2, z: -56.0 } as Vec3Tuple,
  groundLaunch: { x: -4.4, y: -3.85, z: -11.4 } as Vec3Tuple,
  pavilionCenter: { x: 12.2, y: 0.25, z: -19.2 } as Vec3Tuple,
  pavilionRoof: { x: 12.05, y: 1.95, z: -18.8 } as Vec3Tuple,
  pavilionRoofWidthWorld: 5.4,
  stoneBridge: { x: 8.15, y: -0.92, z: -17.8 } as Vec3Tuple,
  goatGround: { x: 10.25, y: -5.12, z: -11.0 } as Vec3Tuple,
} as const;

/**
 * Calibrated left-facing Đinh Mùi goat pivot offsets (in normalized 441x470 left-facing image space,
 * derived directly after horizontal mirror from `supplement-256/goat/01-standing-alpha-candidate.png`).
 */
export const GOAT_LEFT_CALIBRATION = {
  facing: 'screen-left' as const,
  nativeWidth: 441,
  nativeHeight: 470,
  /** Hoof baseline average normalized Y (4 hooves at 0.9404, 0.9809, 0.9447, 0.9660). */
  groundLineNormY: 0.962,
  /** Normalized horizontal center of grounded stance (front/hind hooves). */
  stanceCenterNormX: 0.52,
  neckPivot: { x: 0.2358, y: 0.1957 },
  lowerNeckPivot: { x: 0.2449, y: 0.3532 },
  eyePivot: { x: 0.1995, y: 0.1064 },
  earPivot: { x: 0.2766, y: 0.1362 },
  hooves: {
    frontFar: { x: 0.2368, y: 0.9404 },
    frontNear: { x: 0.3493, y: 0.9809 },
    hindFar: { x: 0.5912, y: 0.9447 },
    hindNear: { x: 0.8864, y: 0.9660 },
  },
  /** Desktop secondary mascot width as fraction of Hero stage width (Concept 16 lower-right scale). */
  stageWidthFrac: 0.162,
} as const;

export const HERO_NORMALIZED_DEFAULTS = {
  // Neutral sky compositions derived directly from CONCEPT16_ART_DIRECTION_CONTRACT
  dragonSkyNeutral: {
    x: (CONCEPT16_ART_DIRECTION_CONTRACT.targets.dragonFinal.x0 + CONCEPT16_ART_DIRECTION_CONTRACT.targets.dragonFinal.x1) * 0.5,
    y: (CONCEPT16_ART_DIRECTION_CONTRACT.targets.dragonFinal.y0 + CONCEPT16_ART_DIRECTION_CONTRACT.targets.dragonFinal.y1) * 0.5,
  },
  phoenixSkyNeutral: {
    x: (CONCEPT16_ART_DIRECTION_CONTRACT.targets.phoenixFinal.x0 + CONCEPT16_ART_DIRECTION_CONTRACT.targets.phoenixFinal.x1) * 0.5,
    y: (CONCEPT16_ART_DIRECTION_CONTRACT.targets.phoenixFinal.y0 + CONCEPT16_ART_DIRECTION_CONTRACT.targets.phoenixFinal.y1) * 0.5,
  },
  // Bronze plinth & gift seat consume BRONZE_PLINTH_ANCHOR directly (ZERO hardcoded -0.05/+0.04 drift!)
  bronzePlinth: {
    x: BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.x,
    y: BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.y,
  },
  giftBox: {
    x: BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.x,
    y: (CONCEPT16_ART_DIRECTION_CONTRACT.targets.giftClosed.y0 + CONCEPT16_ART_DIRECTION_CONTRACT.targets.giftClosed.y1) * 0.5,
  },
} as const;

/**
 * Maps a full-composition Concept 16 normalized coordinate [0..1] into concrete Hero stage CSS pixels.
 * When the Hero section includes the fixed top navbar (`headerInsetPx = 0`), mapping is direct `norm * dim`.
 * When mapping into a sub-stage positioned below a header (`headerInsetPx > 0`), Y is explicitly offset
 * against the full viewport height `(stageH + headerInsetPx)` so vertical hierarchy stays locked.
 */
export function mapConceptNormToStage(
  normX: number,
  normY: number,
  stageWidth: number,
  stageHeight: number,
  headerInsetPx = 0,
): { cssX: number; cssY: number; stageNormX: number; stageNormY: number } {
  const w = Math.max(320, stageWidth);
  const h = Math.max(320, stageHeight);
  const fullH = h + Math.max(0, headerInsetPx);
  const cssX = normX * w;
  const cssY = normY * fullH - Math.max(0, headerInsetPx);
  return {
    cssX: Number(cssX.toFixed(2)),
    cssY: Number(cssY.toFixed(2)),
    stageNormX: Number((cssX / w).toFixed(4)),
    stageNormY: Number((cssY / h).toFixed(4)),
  };
}

/**
 * Maps a Concept 16 normalized bounding box into concrete stage CSS pixel coordinates.
 */
export function mapConceptBoxToStage(
  box: ConceptNormBox,
  stageWidth: number,
  stageHeight: number,
  headerInsetPx = 0,
): ProtectedRect {
  const tl = mapConceptNormToStage(box.x0, box.y0, stageWidth, stageHeight, headerInsetPx);
  const br = mapConceptNormToStage(box.x1, box.y1, stageWidth, stageHeight, headerInsetPx);
  return {
    x: Number(tl.cssX.toFixed(2)),
    y: Number(tl.cssY.toFixed(2)),
    width: Number(Math.max(0, br.cssX - tl.cssX).toFixed(2)),
    height: Number(Math.max(0, br.cssY - tl.cssY).toFixed(2)),
  };
}

/**
 * Converts a wrapper rect + sprite alpha bounds into TRUE visible pixel bounds.
 */
export function computeVisibleAlphaRect(
  wrapper: ProtectedRect,
  alpha: SpriteAlphaNormBounds,
): ProtectedRect {
  return {
    x: Number((wrapper.x + wrapper.width * alpha.x0).toFixed(2)),
    y: Number((wrapper.y + wrapper.height * alpha.y0).toFixed(2)),
    width: Number((wrapper.width * alpha.visWFrac).toFixed(2)),
    height: Number((wrapper.height * alpha.visHFrac).toFixed(2)),
  };
}

/**
 * Computes intersection area (CSS px^2) between two rectangles (0 means strictly non-overlapping).
 */
export function rectsOverlapAreaPx(a: ProtectedRect, b: ProtectedRect): number {
  const ox = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const oy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  return Number((ox * oy).toFixed(2));
}

/**
 * Computes the single authoritative Concept 16 desktop Dragon neutral sky slot
 * (visible alpha bounds aligned to `dragonFinal: x .23-.56, y .06-.35`, zero 575px cap!).
 */
export function computeDragonConceptSlot(stageWidth: number, stageHeight: number): ConceptStageSlot {
  const w = Math.max(320, stageWidth);
  const h = Math.max(320, stageHeight);
  const target = CONCEPT16_ART_DIRECTION_CONTRACT.targets.dragonFinal;
  const alpha = CONCEPT16_ART_DIRECTION_CONTRACT.spriteAlphaBounds.dragonHero;
  const aspect = alpha.heightPx / alpha.widthPx;

  const targetVisW = (target.x1 - target.x0) * w;
  const targetVisH = (target.y1 - target.y0) * h;
  const fitByW = targetVisW / alpha.visWFrac;
  const fitByH = targetVisH / (aspect * alpha.visHFrac);
  // Fit generously inside target band without collapsing on ultrawide or short viewports
  const width = Math.max(300, Math.min(fitByW, fitByH * 1.12));
  const height = width * aspect;

  const targetCenterX = ((target.x0 + target.x1) * 0.5) * w;
  const targetCenterY = ((target.y0 + target.y1) * 0.5) * h;
  const alphaCenterOffsetX = ((alpha.x0 + alpha.x1) * 0.5 - 0.5) * width;
  const alphaCenterOffsetY = ((alpha.y0 + alpha.y1) * 0.5 - 0.5) * height;

  const left = Math.max(w * 0.21, targetCenterX - width * 0.5 - alphaCenterOffsetX);
  const top = Math.max(h * 0.052, targetCenterY - height * 0.5 - alphaCenterOffsetY);
  const wrapper: ProtectedRect = { x: left, y: top, width, height };
  return {
    left: Number(left.toFixed(2)),
    top: Number(top.toFixed(2)),
    width: Number(width.toFixed(2)),
    height: Number(height.toFixed(2)),
    centerX: Number((left + width * 0.5).toFixed(2)),
    centerY: Number((top + height * 0.5).toFixed(2)),
    visibleBox: computeVisibleAlphaRect(wrapper, alpha),
  };
}

/**
 * Computes the single authoritative Concept 16 desktop Phoenix neutral sky slot
 * (visible alpha bounds aligned to `phoenixFinal: x .68-.96, y .07-.35`, zero 455px cap!).
 */
export function computePhoenixConceptSlot(stageWidth: number, stageHeight: number): ConceptStageSlot {
  const w = Math.max(320, stageWidth);
  const h = Math.max(320, stageHeight);
  const target = CONCEPT16_ART_DIRECTION_CONTRACT.targets.phoenixFinal;
  const alpha = CONCEPT16_ART_DIRECTION_CONTRACT.spriteAlphaBounds.phoenixHero;
  const aspect = alpha.heightPx / alpha.widthPx;

  const targetVisW = (target.x1 - target.x0) * w;
  const targetVisH = (target.y1 - target.y0) * h;
  const fitByW = targetVisW / alpha.visWFrac;
  const fitByH = targetVisH / (aspect * alpha.visHFrac);
  const width = Math.max(260, Math.min(fitByW, fitByH * 1.12));
  const height = width * aspect;

  const rightMargin = Math.max(12, w * (1 - target.x1));
  const left = Math.min(w - width - rightMargin, Math.max(w * 0.64, target.x0 * w - width * alpha.x0));
  const targetCenterY = ((target.y0 + target.y1) * 0.5) * h;
  const top = Math.max(h * 0.062, targetCenterY - height * 0.5);
  const wrapper: ProtectedRect = { x: left, y: top, width, height };
  return {
    left: Number(left.toFixed(2)),
    top: Number(top.toFixed(2)),
    width: Number(width.toFixed(2)),
    height: Number(height.toFixed(2)),
    centerX: Number((left + width * 0.5).toFixed(2)),
    centerY: Number((top + height * 0.5).toFixed(2)),
    visibleBox: computeVisibleAlphaRect(wrapper, alpha),
  };
}

/**
 * Computes the grounded desktop Goat bounding rect anchored to projected `goatGround`
 * while matching Concept 16 lower-right presence (`x .80-1.0, y .53-.89`, no 248px cap!).
 */
export function computeGoatConceptSlot(
  stageWidth: number,
  stageHeight: number,
  goatGroundCss: { cssX: number; cssY: number },
): ConceptStageSlot {
  const w = Math.max(320, stageWidth);
  const h = Math.max(320, stageHeight);
  const target = CONCEPT16_ART_DIRECTION_CONTRACT.targets.goat;
  const alpha = CONCEPT16_ART_DIRECTION_CONTRACT.spriteAlphaBounds.goatLeft;
  const aspect = GOAT_LEFT_CALIBRATION.nativeHeight / GOAT_LEFT_CALIBRATION.nativeWidth;

  const targetVisW = (target.x1 - target.x0) * w;
  const targetVisH = (target.y1 - target.y0) * h;
  const width = Math.max(156, Math.min(targetVisW / alpha.visWFrac, targetVisH / (aspect * alpha.visHFrac)));
  const height = width * aspect;

  const left = Math.min(w - width * 0.92, Math.max(w * 0.77, goatGroundCss.cssX - width * GOAT_LEFT_CALIBRATION.stanceCenterNormX));
  const top = Math.min(h - height * 0.97, Math.max(h * 0.48, goatGroundCss.cssY - height * GOAT_LEFT_CALIBRATION.groundLineNormY));
  const wrapper: ProtectedRect = { x: left, y: top, width, height };
  return {
    left: Number(left.toFixed(2)),
    top: Number(top.toFixed(2)),
    width: Number(width.toFixed(2)),
    height: Number(height.toFixed(2)),
    centerX: Number((left + width * 0.5).toFixed(2)),
    centerY: Number((top + height * 0.5).toFixed(2)),
    visibleBox: computeVisibleAlphaRect(wrapper, alpha),
  };
}

export interface CameraProjectionFn {
  (world: Vec3Tuple): { normX: number; normY: number };
}

/**
 * Pure deterministic perspective pinhole projection fallback (matches Three.js PerspectiveCamera
 * when static/fallback mode has no WebGL camera instance, guaranteeing 100% anchor parity!).
 */
export function projectWorldPointDeterministic(
  world: Vec3Tuple,
  stageWidth: number,
  stageHeight: number,
  camPos: Vec3Tuple = HERO_WORLD_ANCHORS.camera.basePos,
  camTarget: Vec3Tuple = HERO_WORLD_ANCHORS.camera.baseTarget,
  fovDeg: number = HERO_WORLD_ANCHORS.camera.fovDeg,
): { normX: number; normY: number } {
  const aspect = Math.max(0.5, stageWidth / Math.max(1, stageHeight));
  // Forward unit vector (camPos -> camTarget)
  let fx = camTarget.x - camPos.x;
  let fy = camTarget.y - camPos.y;
  let fz = camTarget.z - camPos.z;
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl;
  fy /= fl;
  fz /= fl;

  // Right = normalize(cross(forward, up(0,1,0)))
  let rx = -fz;
  let ry = 0;
  let rz = fx;
  const rl = Math.hypot(rx, ry, rz) || 1;
  rx /= rl;
  rz /= rl;

  // True Up = cross(right, forward)
  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;

  const dx = world.x - camPos.x;
  const dy = world.y - camPos.y;
  const dz = world.z - camPos.z;

  const cx = dx * rx + dy * ry + dz * rz;
  const cy = dx * ux + dy * uy + dz * uz;
  const cz = dx * fx + dy * fy + dz * fz;

  const tanHalf = Math.tan(((fovDeg * Math.PI) / 180) * 0.5);
  const depth = Math.max(0.1, cz);
  const ndcX = cx / (depth * tanHalf * aspect);
  const ndcY = cy / (depth * tanHalf);

  return {
    normX: (ndcX + 1) * 0.5,
    normY: (1 - ndcY) * 0.5,
  };
}

export function getCameraPoseForPreset(
  preset: HeroCameraPreset,
  pointerNormX = 0,
  pointerNormY = 0,
  scrollExitProgress = 0,
): { pos: Vec3Tuple; target: Vec3Tuple } {
  const base = HERO_WORLD_ANCHORS.camera.basePos;
  const tgt = HERO_WORLD_ANCHORS.camera.baseTarget;
  const scrollT = Math.min(1, Math.max(0, scrollExitProgress));
  switch (preset) {
    case 'camera-left':
      // Pure lateral 3D camera truck proves strict monotonic perspective parallax (|nearDx| > |midDx| > |farDx|)
      return {
        pos: { x: base.x - 2.4, y: base.y + 0.1, z: base.z },
        target: { x: tgt.x - 2.4, y: tgt.y, z: tgt.z },
      };
    case 'camera-right':
      return {
        pos: { x: base.x + 2.4, y: base.y + 0.1, z: base.z },
        target: { x: tgt.x + 2.4, y: tgt.y, z: tgt.z },
      };
    case 'camera-elevated':
      return {
        pos: { x: base.x + 0.6, y: base.y + 3.6, z: base.z + 1.5 },
        target: { x: tgt.x, y: tgt.y - 0.7, z: tgt.z },
      };
    case 'camera-center':
      return { pos: base, target: tgt };
    case 'default':
    default:
      return {
        pos: {
          x: base.x + pointerNormX * 0.58,
          y: base.y - pointerNormY * 0.26 + scrollT * 0.52,
          z: base.z - scrollT * 1.1,
        },
        target: {
          x: tgt.x + pointerNormX * 0.22,
          y: tgt.y - pointerNormY * 0.08 - scrollT * 0.28,
          z: tgt.z,
        },
      };
  }
}

export function resolveHeroSceneAnchors(
  stageWidth: number,
  stageHeight: number,
  options?: {
    cameraPreset?: HeroCameraPreset;
    projectWorld?: CameraProjectionFn;
    pointerNormX?: number;
    pointerNormY?: number;
    protectedRects?: Partial<ResolvedHeroAnchors['protectedRects']>;
    giftCenterOverride?: { normX: number; normY: number };
    plinthCenterOverride?: { normX: number; normY: number };
  },
): ResolvedHeroAnchors {
  const w = Math.max(320, stageWidth);
  const h = Math.max(320, stageHeight);
  const preset = options?.cameraPreset ?? 'default';
  const cam = getCameraPoseForPreset(preset, options?.pointerNormX ?? 0, options?.pointerNormY ?? 0);

  const project =
    options?.projectWorld ??
    ((pt: Vec3Tuple) => projectWorldPointDeterministic(pt, w, h, cam.pos, cam.target));

  const makeWorldPoint = (world: Vec3Tuple): StagePoint => {
    const p = project(world);
    return {
      normX: Number(p.normX.toFixed(4)),
      normY: Number(p.normY.toFixed(4)),
      cssX: Number((p.normX * w).toFixed(1)),
      cssY: Number((p.normY * h).toFixed(1)),
      world,
    };
  };

  const makeNormPoint = (nx: number, ny: number): StagePoint => ({
    normX: Number(nx.toFixed(4)),
    normY: Number(ny.toFixed(4)),
    cssX: Number((nx * w).toFixed(1)),
    cssY: Number((ny * h).toFixed(1)),
  });

  const sunHorizon = makeWorldPoint(HERO_WORLD_ANCHORS.sunHorizon);
  const groundLaunch = makeWorldPoint(HERO_WORLD_ANCHORS.groundLaunch);
  const pavilionRoof = makeWorldPoint(HERO_WORLD_ANCHORS.pavilionRoof);
  const stoneBridge = makeWorldPoint(HERO_WORLD_ANCHORS.stoneBridge);
  const goatGround = makeWorldPoint(HERO_WORLD_ANCHORS.goatGround);

  // Measure real projected width of the Đình Làng pavilion roof for Stage E Phoenix takeoff!
  const halfRoof = HERO_WORLD_ANCHORS.pavilionRoofWidthWorld * 0.5;
  const roofL = project({
    x: HERO_WORLD_ANCHORS.pavilionRoof.x - halfRoof,
    y: HERO_WORLD_ANCHORS.pavilionRoof.y,
    z: HERO_WORLD_ANCHORS.pavilionRoof.z,
  });
  const roofR = project({
    x: HERO_WORLD_ANCHORS.pavilionRoof.x + halfRoof,
    y: HERO_WORLD_ANCHORS.pavilionRoof.y,
    z: HERO_WORLD_ANCHORS.pavilionRoof.z,
  });
  const pavilionRoofWidthPx = Math.max(48, Math.abs(roofR.normX - roofL.normX) * w);

  // Derive Goat neck & eye pivots directly from grounded lower-right goat rect!
  const goatW = Math.min(248, Math.max(128, w * GOAT_LEFT_CALIBRATION.stageWidthFrac));
  const goatH = goatW * (GOAT_LEFT_CALIBRATION.nativeHeight / GOAT_LEFT_CALIBRATION.nativeWidth);
  const goatLeftPx = goatGround.cssX - goatW * GOAT_LEFT_CALIBRATION.stanceCenterNormX;
  const goatTopPx = goatGround.cssY - goatH * GOAT_LEFT_CALIBRATION.groundLineNormY;

  const goatNeckPivot = makeNormPoint(
    (goatLeftPx + goatW * GOAT_LEFT_CALIBRATION.neckPivot.x) / w,
    (goatTopPx + goatH * GOAT_LEFT_CALIBRATION.neckPivot.y) / h,
  );
  const goatEye = makeNormPoint(
    (goatLeftPx + goatW * GOAT_LEFT_CALIBRATION.eyePivot.x) / w,
    (goatTopPx + goatH * GOAT_LEFT_CALIBRATION.eyePivot.y) / h,
  );

  const giftOverride = options?.giftCenterOverride;
  const plinthOverride = options?.plinthCenterOverride;

  const bronzePlinth = makeNormPoint(
    plinthOverride?.normX ?? HERO_NORMALIZED_DEFAULTS.bronzePlinth.x,
    plinthOverride?.normY ?? HERO_NORMALIZED_DEFAULTS.bronzePlinth.y,
  );
  const giftBox = makeNormPoint(
    giftOverride?.normX ?? HERO_NORMALIZED_DEFAULTS.giftBox.x,
    giftOverride?.normY ?? HERO_NORMALIZED_DEFAULTS.giftBox.y,
  );

  const dragonSkyNeutral = makeNormPoint(
    HERO_NORMALIZED_DEFAULTS.dragonSkyNeutral.x,
    HERO_NORMALIZED_DEFAULTS.dragonSkyNeutral.y,
  );
  const phoenixSkyNeutral = makeNormPoint(
    HERO_NORMALIZED_DEFAULTS.phoenixSkyNeutral.x,
    HERO_NORMALIZED_DEFAULTS.phoenixSkyNeutral.y,
  );

  return {
    stageWidth: w,
    stageHeight: h,
    cameraPreset: preset,
    pavilionRoofWidthPx: Number(pavilionRoofWidthPx.toFixed(1)),
    points: {
      sunHorizon,
      groundLaunch,
      pavilionRoof,
      stoneBridge,
      dragonSkyNeutral,
      phoenixSkyNeutral,
      goatGround,
      goatNeckPivot,
      goatEye,
      bronzePlinth,
      giftBox,
    },
    protectedRects: {
      navbar: options?.protectedRects?.navbar ?? { x: 0, y: 0, width: w, height: 68 },
      headline: options?.protectedRects?.headline ?? { x: w * 0.07, y: h * 0.18, width: w * 0.34, height: h * 0.36 },
      ctaGroup: options?.protectedRects?.ctaGroup ?? { x: w * 0.07, y: h * 0.56, width: w * 0.34, height: 110 },
      giftBox: options?.protectedRects?.giftBox ?? {
        x: giftBox.cssX - 135,
        y: giftBox.cssY - 140,
        width: 270,
        height: 310,
      },
    },
  };
}
