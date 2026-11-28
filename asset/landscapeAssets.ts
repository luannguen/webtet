import farMountainsDawnUrl from './seasonal/spring-2027/landscape/far-mountains-dawn.webp';
import midLimestoneHillsUrl from './seasonal/spring-2027/landscape/mid-limestone-hills.webp';
import villageTerracesBankUrl from './seasonal/spring-2027/landscape/village-terraces-bank.webp';
import dinhLangPavilionUrl from './seasonal/spring-2027/landscape/dinh-lang-pavilion.webp';
import stoneArchBridgeUrl from './seasonal/spring-2027/landscape/stone-arch-bridge.webp';
import riverBoatUrl from './seasonal/spring-2027/landscape/river-boat.webp';
import lakesideGazeboUrl from './seasonal/spring-2027/landscape/lakeside-gazebo.webp';
import mossyRocksWideUrl from './seasonal/spring-2027/landscape/mossy-rocks-wide.webp';
import mossyRocksTallUrl from './seasonal/spring-2027/landscape/mossy-rocks-tall.webp';
import peachTreeUrl from './seasonal/spring-2027/landscape/peach-tree.webp';
import apricotTreeUrl from './seasonal/spring-2027/landscape/apricot-tree.webp';
import riverReedsUrl from './seasonal/spring-2027/landscape/river-reeds.webp';
import waterReflectionSampleUrl from './seasonal/spring-2027/landscape/water-reflection-sample.webp';

import cloudAuspiciousLargeUrl from './seasonal/spring-2027/atmosphere/cloud-auspicious-large.webp';
import cloudAuspiciousWideUrl from './seasonal/spring-2027/atmosphere/cloud-auspicious-wide.webp';
import mistValleyLowUrl from './seasonal/spring-2027/atmosphere/mist-valley-low.webp';
import mistValleyDriftUrl from './seasonal/spring-2027/atmosphere/mist-valley-drift.webp';
import goatDinhMuiLeftUrl from './seasonal/spring-2027/zodiac/goat-dinh-mui-left.webp';

/**
 * LX-V2-LANDSCAPE-01 (v2.5.6) — Clean Native RGBA Landscape Plates
 * Derived strictly from canonical `docs/art-references/loc-xuan-v2/production-sources/landscape/01-environment-source.png`
 * with connected-component isolation & white-matte fringe decontamination (0% upscaling).
 */
export const LANDSCAPE_ASSETS = {
  farMountainsDawn: farMountainsDawnUrl,
  midLimestoneHills: midLimestoneHillsUrl,
  villageTerracesBank: villageTerracesBankUrl,
  dinhLangPavilion: dinhLangPavilionUrl,
  stoneArchBridge: stoneArchBridgeUrl,
  riverBoat: riverBoatUrl,
  lakesideGazebo: lakesideGazeboUrl,
  mossyRocksWide: mossyRocksWideUrl,
  mossyRocksTall: mossyRocksTallUrl,
  peachTree: peachTreeUrl,
  apricotTree: apricotTreeUrl,
  riverReeds: riverReedsUrl,
  waterReflectionSample: waterReflectionSampleUrl,
} as const;

/**
 * LX-V2-ATMOSPHERE-01 (v2.5.6) — Clean Native RGBA Clouds & Mist
 * Derived strictly from canonical `supplement-256/atmosphere/01..04` with edge-seam fade masks
 * (`leftEdgeMaxAlpha === 0`, `topEdgeMaxAlpha === 0`, zero upscaling).
 */
export const ATMOSPHERE_ASSETS = {
  cloudAuspiciousLarge: cloudAuspiciousLargeUrl,
  cloudAuspiciousWide: cloudAuspiciousWideUrl,
  mistValleyLow: mistValleyLowUrl,
  mistValleyDrift: mistValleyDriftUrl,
} as const;

/**
 * LX-V2-ZODIAC-01 (v2.5.6) — Canonical Left-Facing Đinh Mùi 2027 Goat Mascot
 * Horizontally mirrored once in asset preparation from `supplement-256/goat/01-standing-alpha-candidate.png`
 * so the mascot stands on the lower-right riverbank looking screen-left toward the valley sun, Dragon & Phoenix
 * without any duplicate CSS flip.
 */
export const ZODIAC_ASSETS = {
  goatDinhMuiLeft: goatDinhMuiLeftUrl,
} as const;
