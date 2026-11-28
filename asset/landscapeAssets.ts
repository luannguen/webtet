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
