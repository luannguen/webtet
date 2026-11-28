/**
 * Strictly lazy-loaded runtime assets for OrderLetterDialog (LX-V2-LETTER-IMPLEMENT-01 / v2.5.8).
 * Imported ONLY inside the lazy OrderLetterDialog chunk so ZERO letter bytes or fonts load in Hero!
 * Derived natively from canonical verified sources in docs/art-references/loc-xuan-v2/production-sources/
 * (letter-257 & letter-ui-258) with zero upscaling and unique namespaced SVG <defs> IDs.
 */
import titleCalligraphyUrl from './seasonal/spring-2027/letter/title-calligraphy.webp';
import paperFiberTileUrl from './seasonal/spring-2027/letter/paper-fiber-tile.webp';
import fountainPenNibUrl from './seasonal/spring-2027/letter/fountain-pen-nib.webp';
import peachBranchUrl from './seasonal/spring-2027/letter/peach-branch.webp';
import apricotBranchUrl from './seasonal/spring-2027/letter/apricot-branch.webp';
import goldCloudOrnamentUrl from './seasonal/spring-2027/letter/gold-cloud-ornament.webp';
import envelopeBackUrl from './seasonal/spring-2027/letter/envelope-back.svg';
import envelopeFrontPocketUrl from './seasonal/spring-2027/letter/envelope-front-pocket.svg';
import envelopeFlapUrl from './seasonal/spring-2027/letter/envelope-flap.svg';
import goatWaxSealUrl from './seasonal/spring-2027/letter/goat-wax-seal.svg';
import paperCornerUrl from './seasonal/spring-2027/letter/paper-corner.svg';
import receiptDividerUrl from './seasonal/spring-2027/letter/receipt-divider.svg';

export const LETTER_ASSETS = {
  titleCalligraphy: titleCalligraphyUrl,
  paperFiberTile: paperFiberTileUrl,
  fountainPenNib: fountainPenNibUrl,
  peachBranch: peachBranchUrl,
  apricotBranch: apricotBranchUrl,
  goldCloudOrnament: goldCloudOrnamentUrl,
  envelopeBack: envelopeBackUrl,
  envelopeFrontPocket: envelopeFrontPocketUrl,
  envelopeFlap: envelopeFlapUrl,
  goatWaxSeal: goatWaxSealUrl,
  paperCorner: paperCornerUrl,
  receiptDivider: receiptDividerUrl,
} as const;

/**
 * Calibrated pen nib tip from 400% alpha audit on native 553x93 pen/01-fountain-pen-nib.png:
 * - Manifest candidate (8, 78) had alpha=2 (faint AA halo)
 * - Measured visible nib tip a>=64: (10, 76), solid metallic tip a>=128: (13, 75)
 * - Calibrated contact anchor: (11.5, 75.8) => transform-origin (2.0796%, 81.5054%)
 */
export const LETTER_PEN_ANCHOR = {
  nativeWidth: 553,
  nativeHeight: 93,
  nibX: 11.5,
  nibY: 75.8,
  originXPct: (11.5 / 553) * 100,
  originYPct: (75.8 / 93) * 100,
  writeAngleDeg: -38,
} as const;

/**
 * Shared 800px coordinate system for independent SVG envelope layers (letter-257/envelope/03..05):
 * - 03-back.svg & 04-front-pocket.svg: viewBox 0 0 800 480
 * - 05-flap.svg: viewBox 0 0 800 300, top crease hinge line y=9 (3.0% of flap height)
 */
export const LETTER_ENVELOPE_GEOMETRY = {
  viewBoxWidth: 800,
  bodyViewBoxHeight: 480,
  flapViewBoxHeight: 300,
  flapHingeY: 9,
  flapHingeOriginYPct: (9 / 300) * 100,
} as const;
