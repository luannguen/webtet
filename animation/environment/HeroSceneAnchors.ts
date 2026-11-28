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
  // Neutral sky compositions aligned to Concept 16 & existing Dragon/Phoenix WebGL overlays
  dragonSkyNeutral: { x: 0.425, y: 0.185 },
  phoenixSkyNeutral: { x: 0.805, y: 0.185 },
  // Bronze plinth & gift seat reuse BRONZE_PLINTH_ANCHOR directly!
  bronzePlinth: {
    x: BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.x - 0.05, // ~0.62 center-right matching Concept 16 valley balance
    y: BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.y + 0.04, // ~0.76 low wide drum seated into foreground clouds
  },
  giftBox: {
    x: BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.x - 0.05,
    y: BRONZE_PLINTH_ANCHOR.stageNormalizedCenter.y - 0.115, // ~0.605 seated flush atop low bronze tympanum
  },
} as const;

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
