import React from 'react';
import { LETTER_ASSETS } from '@asset/letterAssets';

export type SealCeremonyPhase = 'folding' | 'sealing' | 'receipt';

interface EnvelopeBackdropProps {
  animateOpen: boolean;
}

/**
 * Independent 3-layer SVG red envelope (back + front pocket + flap rotating on y=9 hinge)
 * placed behind the left edge of the desktop letter sheet. Uses namespaced SVGs only.
 */
export const EnvelopeBackdrop: React.FC<EnvelopeBackdropProps> = React.memo(({ animateOpen }) => (
  <div
    className={`lx-env-backdrop ${animateOpen ? 'lx-anim-open' : ''}`}
    data-letter-envelope="backdrop"
    aria-hidden="true"
  >
    <img src={LETTER_ASSETS.envelopeBack} alt="" className="lx-env-layer lx-env-back" draggable={false} />
    <img src={LETTER_ASSETS.envelopeFlap} alt="" className="lx-env-layer lx-env-flap" draggable={false} />
    <img src={LETTER_ASSETS.envelopeFrontPocket} alt="" className="lx-env-layer lx-env-pocket" draggable={false} />
    <img src={LETTER_ASSETS.goatWaxSeal} alt="" className="lx-env-backdrop-seal" draggable={false} />
  </div>
));
EnvelopeBackdrop.displayName = 'EnvelopeBackdrop';

interface EnvelopeSealCeremonyProps {
  phase: SealCeremonyPhase;
  customerName: string;
  editionName: string;
}

/**
 * Continuous post-save envelope choreography (ONLY triggered after verified successful local save):
 *   1) folding: letter sheet folds & slides down BETWEEN envelope-back and envelope-front-pocket
 *   2) sealing: SVG flap closes from rotateX(-166deg) -> 0deg around y=9 hinge + single Đinh Mùi goat wax seal stamps
 *   3) receipt: sealed SVG envelope with single goat wax seal rests above the truthful demo summary
 * Zero closed-reference raster and zero duplicate baked "Lộc" seal!
 */
export const EnvelopeSealCeremony: React.FC<EnvelopeSealCeremonyProps> = React.memo(
  ({ phase, customerName, editionName }) => (
    <div
      className="lx-ceremony-env"
      data-letter-envelope="ceremony"
      data-phase={phase}
      aria-hidden="true"
    >
      <img src={LETTER_ASSETS.envelopeBack} alt="" className="lx-env-layer lx-env-back" draggable={false} />

      <div className="lx-ceremony-sheet">
        <p
          className="text-base font-semibold text-[#821a1c]"
          style={{ fontFamily: 'var(--lx-letter-display)' }}
        >
          Thư gửi Lộc Xuân
        </p>
        <p className="mt-1 truncate max-w-full text-xs font-medium text-[#5c2b16]">
          {customerName || 'Quý khách'} · {editionName}
        </p>
        <div className="mt-2.5 h-[1px] w-24 bg-[#b88648]/65" />
      </div>

      <img src={LETTER_ASSETS.envelopeFrontPocket} alt="" className="lx-env-layer lx-env-pocket" draggable={false} />
      <img src={LETTER_ASSETS.envelopeFlap} alt="" className="lx-env-layer lx-env-flap" draggable={false} />
      <img
        src={LETTER_ASSETS.goatWaxSeal}
        alt=""
        className="lx-ceremony-seal"
        data-single-goat-seal="true"
        draggable={false}
      />
    </div>
  ),
);
EnvelopeSealCeremony.displayName = 'EnvelopeSealCeremony';
