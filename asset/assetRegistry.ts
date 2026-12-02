import dragonHeadUrl from './seasonal/spring-2027/dragon/head.webp';
import dragonPosterUrl from './seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp';
import dragonMobileUrl from './seasonal/spring-2027/dragon/dragon-artwork-v243-mobile.webp';
import phoenixBodyUrl from './seasonal/spring-2027/phoenix/body.webp';
import phoenixPosterUrl from './seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp';
import phoenixMobileUrl from './seasonal/spring-2027/phoenix/phoenix-artwork-v255-mobile.webp';
import swallowAtlasUrl from './seasonal/spring-2027/swallows/swallow-atlas-v255.webp';

import peachTopLeftUrl from './seasonal/spring-2027/peach-blossoms/branch-top-left.webp';
import peachBottomLeftUrl from './seasonal/spring-2027/peach-blossoms/branch-bottom-left.webp';
import apricotTopRightUrl from './seasonal/spring-2027/apricot-blossoms/branch-top-right.webp';
import apricotBottomRightUrl from './seasonal/spring-2027/apricot-blossoms/branch-bottom-right.webp';

import drumFullUrl from './seasonal/spring-2027/bronze-drum/drum-full.webp';
import drumCoreUrl from './seasonal/spring-2027/bronze-drum/drum-core.webp';
import drumLacRingUrl from './seasonal/spring-2027/bronze-drum/drum-lac-ring.webp';
import drumOuterRingUrl from './seasonal/spring-2027/bronze-drum/drum-outer-ring.webp';
import drumPlinthUrl from './seasonal/spring-2027/bronze-drum/drum-plinth-v263.webp';

import mountainFarUrl from './seasonal/spring-2027/mountains/layer-far.webp';
import mountainMidPavilionUrl from './seasonal/spring-2027/mountains/layer-mid-pavilion.webp';
import mountainForeUrl from './seasonal/spring-2027/mountains/layer-fore.webp';
import cloudVolumetricUrl from './seasonal/spring-2027/clouds/cloud-volumetric.webp';
import lanternBodyUrl from './seasonal/spring-2027/lanterns/palace-lantern-body.webp';
import lanternTasselUrl from './seasonal/spring-2027/lanterns/palace-lantern-tassel.webp';

import closedBoxUrl from './seasonal/spring-2027/product/closed-box.webp';
import studioClosedSonSonUrl from './seasonal/spring-2027/product/studio-closed-son-son.webp';
import studioClosedNgocBichUrl from './seasonal/spring-2027/product/studio-closed-ngoc-bich.webp';
import studioClosedHoangKimUrl from './seasonal/spring-2027/product/studio-closed-hoang-kim.webp';
import studioClosedTramHuongUrl from './seasonal/spring-2027/product/studio-closed-tram-huong.webp';

import openedSonSonUrl from './seasonal/spring-2027/product/opened-son-son.webp';
import openedNgocBichUrl from './seasonal/spring-2027/product/opened-ngoc-bich.webp';
import openedHoangKimUrl from './seasonal/spring-2027/product/opened-hoang-kim.webp';
import openedTramHuongUrl from './seasonal/spring-2027/product/opened-tram-huong.webp';

import unboxStripSonSonUrl from './seasonal/spring-2027/product/unbox-strip-son-son.webp';
import unboxStripNgocBichUrl from './seasonal/spring-2027/product/unbox-strip-ngoc-bich.webp';
import unboxStripHoangKimUrl from './seasonal/spring-2027/product/unbox-strip-hoang-kim.webp';
import unboxStripTramHuongUrl from './seasonal/spring-2027/product/unbox-strip-tram-huong.webp';

import editionSonSonUrl from './seasonal/spring-2027/product/edition-son-son.webp';
import editionNgocBichUrl from './seasonal/spring-2027/product/edition-ngoc-bich.webp';
import editionHoangKimUrl from './seasonal/spring-2027/product/edition-hoang-kim.webp';
import editionTramHuongUrl from './seasonal/spring-2027/product/edition-tram-huong.webp';

import lacBirdUrl from './seasonal/spring-2027/lac-birds/lac-bird.svg';
import peachPetalUrl from './seasonal/spring-2027/petals/peach-petal.svg';
import monogramUrl from './icons/loc-xuan-monogram.svg';

// Canonical Blender 5.3 Production GLB Assets (LX-V2.3.0)
import giftBoxSonSonUrl from './models/gift-box-son-son.glb?url';
import giftBoxNgocBichUrl from './models/gift-box-ngoc-bich.glb?url';
import giftBoxHoangKimUrl from './models/gift-box-hoang-kim.glb?url';
import giftBoxTramHuongUrl from './models/gift-box-tram-huong.glb?url';
import bronzeDrumModelUrl from './models/dong-son-bronze-drum.glb?url';
import bronzePlinthModelUrl from './models/dong-son-bronze-plinth.glb?url';
import palaceLanternModelUrl from './models/palace-lantern.glb?url';
import dragonModelUrl from './models/vietnamese-dragon.glb?url';
import phoenixModelUrl from './models/vietnamese-phoenix.glb?url';
import swallowModelUrl from './models/vietnamese-swallow.glb?url';

export interface AssetProvenance {
  id: string;
  url: string;
  kind: 'webp' | 'svg' | 'glb';
  origin: 'blender-5.3-local' | 'project-concept-art' | 'procedural-svg';
  representation: 'illustrative-design-render' | 'concept-artwork' | 'decorative-heritage-art';
  license: 'Project-Original (Local Blender / Repo Asset)' | 'Project-Original (Supplied Native Crop / Alpha WebP)';
}

export const ASSET_REGISTRY = {
  dragon: {
    head: dragonHeadUrl,
    poster: dragonPosterUrl,
    mobile: dragonMobileUrl,
  },
  phoenix: {
    body: phoenixBodyUrl,
    poster: phoenixPosterUrl,
    mobile: phoenixMobileUrl,
  },
  swallows: {
    atlas: swallowAtlasUrl,
  },
  bronzeDrum: {
    full: drumFullUrl,
    core: drumCoreUrl,
    lacRing: drumLacRingUrl,
    outerRing: drumOuterRingUrl,
    plinth: drumPlinthUrl,
  },
  lanterns: {
    body: lanternBodyUrl,
    tassel: lanternTasselUrl,
  },
  blossoms: {
    peachTopLeft: peachTopLeftUrl,
    peachBottomLeft: peachBottomLeftUrl,
    apricotTopRight: apricotTopRightUrl,
    apricotBottomRight: apricotBottomRightUrl,
  },
  environment: {
    auspiciousCloud: cloudVolumetricUrl,
    heritageLandscape: mountainMidPavilionUrl,
    mountainFar: mountainFarUrl,
    mountainMidPavilion: mountainMidPavilionUrl,
    mountainFore: mountainForeUrl,
    lacBird: lacBirdUrl,
    peachPetal: peachPetalUrl,
  },
  product: {
    closedBox: closedBoxUrl,
    openedBox: openedSonSonUrl,
    editions: {
      'son-son': editionSonSonUrl,
      'ngoc-bich': editionNgocBichUrl,
      'hoang-kim': editionHoangKimUrl,
      'tram-huong': editionTramHuongUrl,
    },
    studioClosedEditions: {
      'son-son': studioClosedSonSonUrl,
      'ngoc-bich': studioClosedNgocBichUrl,
      'hoang-kim': studioClosedHoangKimUrl,
      'tram-huong': studioClosedTramHuongUrl,
    },
    openedEditions: {
      'son-son': openedSonSonUrl,
      'ngoc-bich': openedNgocBichUrl,
      'hoang-kim': openedHoangKimUrl,
      'tram-huong': openedTramHuongUrl,
    },
    unboxStrips: {
      'son-son': unboxStripSonSonUrl,
      'ngoc-bich': unboxStripNgocBichUrl,
      'hoang-kim': unboxStripHoangKimUrl,
      'tram-huong': unboxStripTramHuongUrl,
    },
  },
  icons: {
    monogram: monogramUrl,
  },
  models3D: {
    giftBox: giftBoxSonSonUrl,
    giftBoxEditions: {
      'son-son': giftBoxSonSonUrl,
      'ngoc-bich': giftBoxNgocBichUrl,
      'hoang-kim': giftBoxHoangKimUrl,
      'tram-huong': giftBoxTramHuongUrl,
    },
    bronzeDrum: bronzeDrumModelUrl,
    bronzePlinth: bronzePlinthModelUrl,
    palaceLantern: palaceLanternModelUrl,
    dragon: dragonModelUrl,
    phoenix: phoenixModelUrl,
    swallow: swallowModelUrl,
  },
} as const;

export const ASSET_MANIFEST: AssetProvenance[] = [
  { id: 'dragon-artwork-v243-hero', url: dragonPosterUrl, kind: 'webp', origin: 'project-concept-art', representation: 'decorative-heritage-art', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'dragon-artwork-v243-mobile', url: dragonMobileUrl, kind: 'webp', origin: 'project-concept-art', representation: 'decorative-heritage-art', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'phoenix-artwork-v255-hero', url: phoenixPosterUrl, kind: 'webp', origin: 'project-concept-art', representation: 'decorative-heritage-art', license: 'Project-Original (Supplied Native Crop / Alpha WebP)' },
  { id: 'phoenix-artwork-v255-mobile', url: phoenixMobileUrl, kind: 'webp', origin: 'project-concept-art', representation: 'decorative-heritage-art', license: 'Project-Original (Supplied Native Crop / Alpha WebP)' },
  { id: 'model-dragon', url: dragonModelUrl, kind: 'glb', origin: 'blender-5.3-local', representation: 'decorative-heritage-art', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'model-phoenix', url: phoenixModelUrl, kind: 'glb', origin: 'blender-5.3-local', representation: 'decorative-heritage-art', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'model-swallow', url: swallowModelUrl, kind: 'glb', origin: 'blender-5.3-local', representation: 'decorative-heritage-art', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'swallow-atlas-v255', url: swallowAtlasUrl, kind: 'webp', origin: 'project-concept-art', representation: 'decorative-heritage-art', license: 'Project-Original (Supplied Native Crop / Alpha WebP)' },
  { id: 'model-bronze-drum', url: bronzeDrumModelUrl, kind: 'glb', origin: 'blender-5.3-local', representation: 'decorative-heritage-art', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'model-bronze-plinth', url: bronzePlinthModelUrl, kind: 'glb', origin: 'blender-5.3-local', representation: 'decorative-heritage-art', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'bronze-plinth-v255', url: drumPlinthUrl, kind: 'webp', origin: 'project-concept-art', representation: 'decorative-heritage-art', license: 'Project-Original (Supplied Native Crop / Alpha WebP)' },
  { id: 'model-palace-lantern', url: palaceLanternModelUrl, kind: 'glb', origin: 'blender-5.3-local', representation: 'decorative-heritage-art', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'model-gift-son-son', url: giftBoxSonSonUrl, kind: 'glb', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'model-gift-ngoc-bich', url: giftBoxNgocBichUrl, kind: 'glb', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'model-gift-hoang-kim', url: giftBoxHoangKimUrl, kind: 'glb', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'model-gift-tram-huong', url: giftBoxTramHuongUrl, kind: 'glb', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'studio-closed-son-son', url: studioClosedSonSonUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'studio-closed-ngoc-bich', url: studioClosedNgocBichUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'studio-closed-hoang-kim', url: studioClosedHoangKimUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'studio-closed-tram-huong', url: studioClosedTramHuongUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'unbox-strip-son-son', url: unboxStripSonSonUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'unbox-strip-ngoc-bich', url: unboxStripNgocBichUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'unbox-strip-hoang-kim', url: unboxStripHoangKimUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'unbox-strip-tram-huong', url: unboxStripTramHuongUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'opened-son-son', url: openedSonSonUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'opened-ngoc-bich', url: openedNgocBichUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'opened-hoang-kim', url: openedHoangKimUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'opened-tram-huong', url: openedTramHuongUrl, kind: 'webp', origin: 'blender-5.3-local', representation: 'illustrative-design-render', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'edition-son-son', url: editionSonSonUrl, kind: 'webp', origin: 'project-concept-art', representation: 'concept-artwork', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'edition-ngoc-bich', url: editionNgocBichUrl, kind: 'webp', origin: 'project-concept-art', representation: 'concept-artwork', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'edition-hoang-kim', url: editionHoangKimUrl, kind: 'webp', origin: 'project-concept-art', representation: 'concept-artwork', license: 'Project-Original (Local Blender / Repo Asset)' },
  { id: 'edition-tram-huong', url: editionTramHuongUrl, kind: 'webp', origin: 'project-concept-art', representation: 'concept-artwork', license: 'Project-Original (Local Blender / Repo Asset)' },
];

const preloadedUrls = new Set<string>();

/**
 * Deferred non-LCP decorative preload triggered via requestIdleCallback after initial paint
 * so above-the-fold Hero LCP (headline + closed gift hamper) is never delayed.
 */
export function preloadDecorativeAssets(): void {
  const run = () => {
    const isDesktop = typeof window === 'undefined' || window.innerWidth >= 1024;
    const urls = [
      ASSET_REGISTRY.swallows.atlas,
      isDesktop ? ASSET_REGISTRY.dragon.poster : ASSET_REGISTRY.dragon.mobile,
      isDesktop ? ASSET_REGISTRY.phoenix.poster : ASSET_REGISTRY.phoenix.mobile,
      ASSET_REGISTRY.product.openedEditions['son-son'],
    ];
    for (const url of urls) {
      if (preloadedUrls.has(url)) continue;
      preloadedUrls.add(url);
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    }
  };
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    (window as Window & { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(run);
  } else {
    setTimeout(run, 600);
  }
}
