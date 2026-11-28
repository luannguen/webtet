import { ASSET_REGISTRY } from '@asset/assetRegistry';
import type { EditionSlug, GiftEditionDTO } from './types';

export type ProductPresentationSurface =
  | 'hero-stage'
  | 'collection-spotlight'
  | 'collection-card'
  | 'chapter-04-unboxing'
  | 'closing-preview'
  | 'letter-receipt';

export type ProductRepresentationKind = 'model-render' | 'concept-artwork';

export interface ResolvedProductPresentation {
  editionId: EditionSlug;
  editionName: string;
  surface: ProductPresentationSurface;
  representation: ProductRepresentationKind;
  /** Primary display image matching the selected representation */
  primarySrc: string;
  /** Same-model studio closed render (0% endpoint) */
  modelClosedSrc: string;
  /** Same-model studio opened render (100% endpoint) */
  modelOpenedSrc: string;
  /** Same-model 12-frame continuous unboxing strip (lazy-loaded on interaction) */
  modelStripSrc: string;
  /** Same-model interactive 3D GLB URL (lazy-loaded on demand) */
  modelGlbSrc: string;
  /** Preserved immutable original upright concept illustration */
  conceptArtworkSrc: string;
  /** Truthful Vietnamese label distinguishing model visualization vs concept illustration */
  disclosureLabelVi: string;
  /** Concise accessible alt description matching exact edition & representation */
  altVi: string;
}

const MODEL_DISCLOSURE_VI = 'Mô hình minh họa thiết kế';
const CONCEPT_DISCLOSURE_VI = 'Minh họa ý tưởng thiết kế gốc';

/**
 * Single Canonical Product Presentation Resolver (LX-V2-HANDOFF-06 Stage A).
 *
 * Solves the visual inconsistency where Hero & Chapter 04 displayed the 3/4 Cycles same-model hamper
 * (`studio-closed-{id}.webp`) while Collection, Chapter 07 & OrderLetterDialog silently displayed the
 * upright front-on concept artwork (`edition-{id}.webp`) or crossfaded upright art into a different 3D open box.
 *
 * Rules:
 * 1. All primary product & commerce surfaces (`hero-stage`, `collection-spotlight`, `collection-card`,
 *    `chapter-04-unboxing`, `closing-preview`, `letter-receipt`) resolve by default to the unified
 *    same-model render family (`model-render`) so Hero, Collection, Ch.04, Ch.07 & OrderLetterDialog
 *    always show the exact same hamper identity, proportions & material finish.
 * 2. All 4 original upright concept artworks (`ASSET_REGISTRY.product.editions`) remain 100% preserved
 *    and immutable, available when explicitly requested (`representationOverride = 'concept-artwork'`,
 *    e.g. "Xem minh họa ý tưởng gốc" tab in Collection) with explicit honest labeling — NEVER silently
 *    crossfading conflicting designs or claiming real physical product photography.
 */
export function resolveProductPresentation(
  edition: GiftEditionDTO,
  surface: ProductPresentationSurface,
  representationOverride?: ProductRepresentationKind,
): ResolvedProductPresentation {
  const id = edition.id;
  const modelClosedSrc = ASSET_REGISTRY.product.studioClosedEditions[id] ?? edition.imageStudioClosed;
  const modelOpenedSrc = ASSET_REGISTRY.product.openedEditions[id] ?? edition.imageOpened;
  const modelStripSrc = ASSET_REGISTRY.product.unboxStrips[id] ?? edition.unboxStrip;
  const modelGlbSrc = ASSET_REGISTRY.models3D.giftBoxEditions[id] ?? ASSET_REGISTRY.models3D.giftBox;
  const conceptArtworkSrc = ASSET_REGISTRY.product.editions[id] ?? edition.imageClosed;

  // Interactive model surfaces can never silently fall back to mismatched upright concept art
  const allowConceptOverride = surface === 'collection-spotlight';
  const representation: ProductRepresentationKind =
    allowConceptOverride && representationOverride === 'concept-artwork'
      ? 'concept-artwork'
      : 'model-render';

  const primarySrc = representation === 'concept-artwork' ? conceptArtworkSrc : modelClosedSrc;
  const disclosureLabelVi =
    representation === 'concept-artwork' ? CONCEPT_DISCLOSURE_VI : MODEL_DISCLOSURE_VI;

  const altVi =
    representation === 'concept-artwork'
      ? `Minh họa ý tưởng thiết kế hộp quà Tết ${edition.name} (${edition.itemCount} đặc sản)`
      : `Mô hình minh họa thiết kế hộp quà Tết ${edition.name} gồm ${edition.itemCount} đặc sản`;

  return {
    editionId: id,
    editionName: edition.name,
    surface,
    representation,
    primarySrc,
    modelClosedSrc,
    modelOpenedSrc,
    modelStripSrc,
    modelGlbSrc,
    conceptArtworkSrc,
    disclosureLabelVi,
    altVi,
  };
}
