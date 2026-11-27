import dragonHeadUrl from './seasonal/spring-2027/dragon/head.webp';
import phoenixBodyUrl from './seasonal/spring-2027/phoenix/body.webp';
import phoenixWingLeftUrl from './seasonal/spring-2027/phoenix/wing-left.webp';
import phoenixWingRightUrl from './seasonal/spring-2027/phoenix/wing-right.webp';
import phoenixTailUrl from './seasonal/spring-2027/phoenix/tail-feathers.webp';

import peachTopLeftUrl from './seasonal/spring-2027/peach-blossoms/branch-top-left.webp';
import peachBottomLeftUrl from './seasonal/spring-2027/peach-blossoms/branch-bottom-left.webp';
import apricotTopRightUrl from './seasonal/spring-2027/apricot-blossoms/branch-top-right.webp';
import apricotBottomRightUrl from './seasonal/spring-2027/apricot-blossoms/branch-bottom-right.webp';

import closedBoxUrl from './seasonal/spring-2027/product/closed-box.webp';
import openedBoxUrl from './seasonal/spring-2027/product/opened-box.webp';
import editionSonSonUrl from './seasonal/spring-2027/product/edition-son-son.webp';
import editionNgocBichUrl from './seasonal/spring-2027/product/edition-ngoc-bich.webp';
import editionHoangKimUrl from './seasonal/spring-2027/product/edition-hoang-kim.webp';
import editionTramHuongUrl from './seasonal/spring-2027/product/edition-tram-huong.webp';

import auspiciousCloudUrl from './seasonal/spring-2027/clouds/auspicious-cloud.svg';
import heritageLandscapeUrl from './seasonal/spring-2027/mountains/heritage-landscape.svg';
import lacBirdUrl from './seasonal/spring-2027/lac-birds/lac-bird.svg';
import peachPetalUrl from './seasonal/spring-2027/petals/peach-petal.svg';
import monogramUrl from './icons/loc-xuan-monogram.svg';

import giftBoxModelUrl from './models/loc-xuan-gift-box.glb?url';
import bronzeDrumModelUrl from './models/dong-son-bronze-drum.glb?url';
import palaceLanternModelUrl from './models/palace-lantern.glb?url';

export interface AssetProvenance {
  id: string;
  url: string;
  kind: 'webp' | 'svg' | 'glb';
  origin: 'ai-generated-bespoke' | 'procedural-svg' | 'procedural-glb' | 'color-graded-edition';
  license: 'Project-Original / Commercial-Safe';
}

export const ASSET_REGISTRY = {
  dragon: {
    head: dragonHeadUrl,
  },
  phoenix: {
    body: phoenixBodyUrl,
    wingLeft: phoenixWingLeftUrl,
    wingRight: phoenixWingRightUrl,
    tailFeathers: phoenixTailUrl,
  },
  blossoms: {
    peachTopLeft: peachTopLeftUrl,
    peachBottomLeft: peachBottomLeftUrl,
    apricotTopRight: apricotTopRightUrl,
    apricotBottomRight: apricotBottomRightUrl,
  },
  environment: {
    auspiciousCloud: auspiciousCloudUrl,
    heritageLandscape: heritageLandscapeUrl,
    lacBird: lacBirdUrl,
    peachPetal: peachPetalUrl,
  },
  product: {
    closedBox: closedBoxUrl,
    openedBox: openedBoxUrl,
    editions: {
      'son-son': editionSonSonUrl,
      'ngoc-bich': editionNgocBichUrl,
      'hoang-kim': editionHoangKimUrl,
      'tram-huong': editionTramHuongUrl,
    },
  },
  icons: {
    monogram: monogramUrl,
  },
  models3D: {
    giftBox: giftBoxModelUrl,
    bronzeDrum: bronzeDrumModelUrl,
    palaceLantern: palaceLanternModelUrl,
  },
} as const;

export const ASSET_MANIFEST: AssetProvenance[] = [
  { id: 'dragon-head', url: dragonHeadUrl, kind: 'webp', origin: 'ai-generated-bespoke', license: 'Project-Original / Commercial-Safe' },
  { id: 'phoenix-body', url: phoenixBodyUrl, kind: 'webp', origin: 'ai-generated-bespoke', license: 'Project-Original / Commercial-Safe' },
  { id: 'phoenix-wing-right', url: phoenixWingRightUrl, kind: 'webp', origin: 'ai-generated-bespoke', license: 'Project-Original / Commercial-Safe' },
  { id: 'phoenix-wing-left', url: phoenixWingLeftUrl, kind: 'webp', origin: 'ai-generated-bespoke', license: 'Project-Original / Commercial-Safe' },
  { id: 'phoenix-tail', url: phoenixTailUrl, kind: 'webp', origin: 'ai-generated-bespoke', license: 'Project-Original / Commercial-Safe' },
  { id: 'gift-box-closed', url: closedBoxUrl, kind: 'webp', origin: 'ai-generated-bespoke', license: 'Project-Original / Commercial-Safe' },
  { id: 'gift-box-opened', url: openedBoxUrl, kind: 'webp', origin: 'ai-generated-bespoke', license: 'Project-Original / Commercial-Safe' },
  { id: 'edition-ngoc-bich', url: editionNgocBichUrl, kind: 'webp', origin: 'ai-generated-bespoke', license: 'Project-Original / Commercial-Safe' },
  { id: 'edition-hoang-kim', url: editionHoangKimUrl, kind: 'webp', origin: 'color-graded-edition', license: 'Project-Original / Commercial-Safe' },
  { id: 'edition-tram-huong', url: editionTramHuongUrl, kind: 'webp', origin: 'color-graded-edition', license: 'Project-Original / Commercial-Safe' },
  { id: 'apricot-branch', url: apricotTopRightUrl, kind: 'webp', origin: 'ai-generated-bespoke', license: 'Project-Original / Commercial-Safe' },
  { id: 'peach-branch', url: peachTopLeftUrl, kind: 'webp', origin: 'color-graded-edition', license: 'Project-Original / Commercial-Safe' },
  { id: 'auspicious-cloud', url: auspiciousCloudUrl, kind: 'svg', origin: 'procedural-svg', license: 'Project-Original / Commercial-Safe' },
  { id: 'heritage-landscape', url: heritageLandscapeUrl, kind: 'svg', origin: 'procedural-svg', license: 'Project-Original / Commercial-Safe' },
  { id: 'model-gift-box', url: giftBoxModelUrl, kind: 'glb', origin: 'procedural-glb', license: 'Project-Original / Commercial-Safe' },
  { id: 'model-bronze-drum', url: bronzeDrumModelUrl, kind: 'glb', origin: 'procedural-glb', license: 'Project-Original / Commercial-Safe' },
  { id: 'model-palace-lantern', url: palaceLanternModelUrl, kind: 'glb', origin: 'procedural-glb', license: 'Project-Original / Commercial-Safe' },
];

const preloadedUrls = new Set<string>();

/** Preload non-LCP decorative assets lazily without duplicating requests */
export function preloadDecorativeAssets(): void {
  const urls = [
    ASSET_REGISTRY.dragon.head,
    ASSET_REGISTRY.phoenix.body,
    ASSET_REGISTRY.phoenix.wingRight,
    ASSET_REGISTRY.phoenix.tailFeathers,
    ASSET_REGISTRY.product.openedBox,
  ];
  for (const url of urls) {
    if (preloadedUrls.has(url)) continue;
    preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}
