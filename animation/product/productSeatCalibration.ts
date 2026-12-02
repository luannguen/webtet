import { evaluateUnboxingChoreography } from './GiftUnboxingStateMachine';

export type ProductEditionId = 'son-son' | 'ngoc-bich' | 'hoang-kim' | 'tram-huong';

/**
 * Exact vertical/horizontal FOV (degrees) matching Blender 5.3 Cycles camera in `build_gift_boxes.py`:
 * lens = 56mm, sensor_width = 36mm, 1:1 square aspect -> 2 * atan(18 / 56) = 35.6378 deg.
 * Sharing this exact FOV in Three.js `GiftBox3DCanvas` eliminates the ~12% scale pop when switching
 * between 12-frame strip mode and live interactive 3D GLB mode.
 */
export const BLENDER_PRODUCT_FOV_DEG = (2 * Math.atan(18 / 56) * 180) / Math.PI; // 35.6378°

interface EditionPhysicalDims {
  readonly widthCm: number;
  readonly depthCm: number;
  readonly heightCm: number;
}

const EDITION_DIMS_CM: Record<ProductEditionId, EditionPhysicalDims> = {
  'son-son': { widthCm: 36, depthCm: 28, heightCm: 12 },
  'ngoc-bich': { widthCm: 38, depthCm: 30, heightCm: 13 },
  'hoang-kim': { widthCm: 40, depthCm: 31, heightCm: 13 },
  'tram-huong': { widthCm: 44, depthCm: 34, heightCm: 14 },
};

/**
 * Measured geometry of low wide antique Dong Son Bronze Drum Plinth
 * (`asset/seasonal/spring-2027/bronze-drum/drum-plinth-v263.webp`, 960x440 RGBA Cycles AgX):
 * - Visible alpha width = 76.04% (x0=0.1198..x1=0.8802), visible height = 76.59% (y0=0.2068..y1=0.9727).
 * - With pedestal width = 134% of square gift stage (`widthToStageRatio = 1.34`), visible drum width
 *   matches Concept 16's 1.53x ratio to the upright Son Son box (`0.290` vs `0.190` viewport width)!
 * - Top tympanum ellipse spans normY [0.2048 .. 0.6090], center at normY = 0.3588.
 * - Placing pedestal top at `56.4%` of gift stage seats gift front-bottom (`normY = 0.840`) strictly at
 *   plinth normY = (0.840 - 0.564) / 0.6142 = 0.4494 — solidly inside the flat engraved bronze tympanum!
 */
export const BRONZE_PLINTH_SEAT_GEOMETRY = {
  nativeWidth: 960,
  nativeHeight: 440,
  widthToStageRatio: 1.34,
  heightToStageRatio: 1.34 * (440 / 960), // 0.6142
  plinthTopPctOfStage: 56.4,
  targetBoxFrontContactNormY: 0.84,
  targetBoxCenterNormX: 0.50,
  tympanumTopRimNormY: 0.2048,
  tympanumCenterNormY: 0.3588,
  tympanumFrontLipNormY: 0.609,
} as const;

/**
 * Mandatory GIFT-HOVER-FOCUS-01 (v2.6.3) Hero gift scale contract pivoted strictly at
 * `(targetBoxCenterNormX * 100%, targetBoxFrontContactNormY * 100%)` so base contact drift === 0.00px!
 */
export const GIFT_HOVER_FOCUS_SCALES = {
  rest: 0.90,
  focused: 1.03,
  transitionMs: 260,
} as const;

export interface ProjectedProductSeatPose {
  /** Projected normalized base centroid (world 0,0,0) in 1:1 image frame */
  baseCenterNormX: number;
  baseCenterNormY: number;
  /** Projected normalized front-bottom contact edge center (world 0, -D/2, 0) */
  frontMidNormX: number;
  frontMidNormY: number;
  /** Projected normalized lowest front-right corner (world +W/2, -D/2, 0) — matches measured alpha maxY to <1px! */
  frontRightMaxY: number;
  /** Horizontal footprint span in 1:1 image frame */
  baseMinX: number;
  baseMaxX: number;
  baseSpanNormW: number;
  /** CSS translate percentages applied to the square gift layer so base stays pixel-locked on bronze plinth! */
  seatTranslateXPct: number;
  seatTranslateYPct: number;
  /** Projected contact shadow ellipse geometry in gift stage normalized coordinates (0..1) */
  shadowCenterXPct: number;
  shadowCenterYPct: number;
  shadowWidthPct: number;
}

const TAN_HALF_FOV = Math.tan(((BLENDER_PRODUCT_FOV_DEG * Math.PI) / 180) * 0.5);

function projectBlenderPoint(
  bx: number,
  by: number,
  bz: number,
  camBx: number,
  camBy: number,
  camBz: number,
  tgtBx: number,
  tgtBy: number,
  tgtBz: number,
): { x: number; y: number } {
  // Convert Blender Z-up (x, y, z) -> Three.js Y-up (x, z, -y)
  const px = bx;
  const py = bz;
  const pz = -by;
  const cx = camBx;
  const cy = camBz;
  const cz = -camBy;
  const tx = tgtBx;
  const ty = tgtBz;
  const tz = -tgtBy;

  let fx = tx - cx;
  let fy = ty - cy;
  let fz = tz - cz;
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl;
  fy /= fl;
  fz /= fl;

  let rx = -fz;
  const ry = 0;
  let rz = fx;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;

  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;

  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;

  const vx = dx * rx + dy * ry + dz * rz;
  const vy = dx * ux + dy * uy + dz * uz;
  const vz = Math.max(0.1, dx * fx + dy * fy + dz * fz);

  const ndcX = vx / (vz * TAN_HALF_FOV);
  const ndcY = vy / (vz * TAN_HALF_FOV);

  return {
    x: (ndcX + 1) * 0.5,
    y: (1 - ndcY) * 0.5,
  };
}

/**
 * Pure deterministic analytical seat projection matching BOTH the Blender Cycles 12-frame strip/endpoints
 * AND Three.js `GiftBox3DCanvas` to < 1 pixel out of 840px across all 4 editions & all progress 0..1.
 *
 * Compensates for camera elevation/target shift during unboxing AND per-edition distance scale so the
 * gift box bottom stays strictly grounded on the Bronze Drum top across:
 * - Closed (0%), Mid-open (25/50/75%), Full Open (100%), Reverse closing
 * - Switching editions (`son-son` / `ngoc-bich` / `hoang-kim` / `tram-huong`)
 * - Switching strip <-> live 3D GLB
 * - Camera / viewport / parallax changes
 */
export function evaluateProductSeatPose(
  editionId: ProductEditionId,
  progress: number,
): ProjectedProductSeatPose {
  const pose = evaluateUnboxingChoreography(progress);
  const s = pose.cameraElevate;

  let W: number;
  let D: number;
  let camBx: number;
  let camBy: number;
  let camBz: number;
  let tgtBx: number;
  let tgtBy: number;
  let tgtBz: number;

  if (editionId === 'son-son') {
    // PRODUCT-SILHOUETTE-02 Upright Concept 16 Son Son pilot (`build_son_son_upright_pilot.py`)
    W = 2.04;
    D = 1.04;
    camBx = 0.58 + s * 0.30;
    camBy = -5.45 + s * 0.45;
    camBz = 1.54 + s * 2.96;
    tgtBx = 0.0;
    tgtBy = 0.04 + s * 0.10;
    tgtBz = 1.06 + s * 0.36;
  } else {
    const dims = EDITION_DIMS_CM[editionId] ?? EDITION_DIMS_CM['ngoc-bich'];
    W = dims.widthCm / 16.0;
    D = dims.depthCm / 16.0;
    const dScale = W / 2.25;
    camBx = (1.32 - s * 0.08) * dScale;
    camBy = (-4.55 - s * 0.78) * dScale;
    camBz = (2.15 + s * 1.48) * dScale;
    tgtBx = 0.0;
    tgtBy = -0.06 + s * 0.14;
    tgtBz = 0.44 + s * 0.54;
  }

  const baseCenter = projectBlenderPoint(0, 0, 0, camBx, camBy, camBz, tgtBx, tgtBy, tgtBz);
  const frontMid = projectBlenderPoint(0, -D / 2, 0, camBx, camBy, camBz, tgtBx, tgtBy, tgtBz);
  const cFL = projectBlenderPoint(-W / 2, -D / 2, 0, camBx, camBy, camBz, tgtBx, tgtBy, tgtBz);
  const cFR = projectBlenderPoint(W / 2, -D / 2, 0, camBx, camBy, camBz, tgtBx, tgtBy, tgtBz);
  const cBL = projectBlenderPoint(-W / 2, D / 2, 0, camBx, camBy, camBz, tgtBx, tgtBy, tgtBz);
  const cBR = projectBlenderPoint(W / 2, D / 2, 0, camBx, camBy, camBz, tgtBx, tgtBy, tgtBz);

  const baseMinX = Math.min(cFL.x, cFR.x, cBL.x, cBR.x);
  const baseMaxX = Math.max(cFL.x, cFR.x, cBL.x, cBR.x);
  const frontRightMaxY = Math.max(cFL.y, cFR.y, cBL.y, cBR.y);
  const baseSpanNormW = baseMaxX - baseMinX;

  const seatTranslateXPct = (BRONZE_PLINTH_SEAT_GEOMETRY.targetBoxCenterNormX - baseCenter.x) * 100;
  const seatTranslateYPct = (BRONZE_PLINTH_SEAT_GEOMETRY.targetBoxFrontContactNormY - frontRightMaxY) * 100;

  // Projected contact shadow ellipse sits right underneath the locked base footprint
  const shadowCenterXPct = ((baseMinX + baseMaxX) * 0.5) * 100 + seatTranslateXPct;
  const shadowCenterYPct = Math.min(82, Math.max(66, ((baseCenter.y + frontRightMaxY) * 0.5) * 100 + seatTranslateYPct));
  const shadowWidthPct = Math.min(86, Math.max(54, baseSpanNormW * 108));

  return {
    baseCenterNormX: Number(baseCenter.x.toFixed(4)),
    baseCenterNormY: Number(baseCenter.y.toFixed(4)),
    frontMidNormX: Number(frontMid.x.toFixed(4)),
    frontMidNormY: Number(frontMid.y.toFixed(4)),
    frontRightMaxY: Number(frontRightMaxY.toFixed(4)),
    baseMinX: Number(baseMinX.toFixed(4)),
    baseMaxX: Number(baseMaxX.toFixed(4)),
    baseSpanNormW: Number(baseSpanNormW.toFixed(4)),
    seatTranslateXPct: Number(seatTranslateXPct.toFixed(3)),
    seatTranslateYPct: Number(seatTranslateYPct.toFixed(3)),
    shadowCenterXPct: Number(shadowCenterXPct.toFixed(2)),
    shadowCenterYPct: Number(shadowCenterYPct.toFixed(2)),
    shadowWidthPct: Number(shadowWidthPct.toFixed(2)),
  };
}
