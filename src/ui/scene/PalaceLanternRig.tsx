import React from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';

interface PalaceLanternRigProps {
  side: 'left' | 'right';
  parallaxRef: React.RefObject<HTMLDivElement | null>;
  swingRef: React.RefObject<HTMLDivElement | null>;
  tasselRef: React.RefObject<HTMLDivElement | null>;
  glowRef: React.RefObject<HTMLDivElement | null>;
  innerGlowRef?: React.RefObject<HTMLDivElement | null>;
  showPlaque?: boolean;
  className?: string;
}

/**
 * LX-V2-LANTERN-02 (v2.6.3) Sculpted Palace Lantern with True Top-Cord Pendulum Pivot,
 * Body-Clipped Incandescent Yellow-White Inner Candle Core + Vivid Crimson-Amber Silk Luminance,
 * Silk-Center-Anchored Local Aura Halo, and Phase-Lagged Multi-Strand Silk Tassel.
 *
 * All glow geometry is anchored to the actual silk globe center (~50% X, 66% Y of the lantern body
 * image, where the cord occupies the top ~36% and the bronze-ribbed silk globe occupies 38%..95%)
 * so the luminous core and halo scale cleanly across 1024/1280/1440/1920 and track actual pendulum swing.
 */
export const PalaceLanternRig: React.FC<PalaceLanternRigProps> = ({
  side,
  parallaxRef,
  swingRef,
  tasselRef,
  glowRef,
  innerGlowRef,
  showPlaque = false,
  className = '',
}) => {
  const bodyMaskStyle: React.CSSProperties = {
    WebkitMaskImage: `url(${ASSET_REGISTRY.lanterns.body})`,
    maskImage: `url(${ASSET_REGISTRY.lanterns.body})`,
    WebkitMaskSize: '100% 100%',
    maskSize: '100% 100%',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  };

  return (
    <div
      ref={parallaxRef}
      data-lantern-side={side}
      className={`pointer-events-none will-change-transform ${className}`}
      aria-hidden="true"
    >
      {/* Top-cord pendulum pivot */}
      <div
        ref={swingRef}
        data-lantern-swing={side}
        className="relative flex w-full flex-col items-center will-change-transform"
        style={{ transformOrigin: '50% 0%' }}
      >
        {/* Lantern Body Wrapper (anchors silk-globe core & proportional aura to exact silk body bounds!) */}
        <div className="relative w-full">
          {/* Proportional Warm Outer Aura Halo centered strictly on silk globe (50% X, 66% Y) */}
          <div
            ref={glowRef}
            data-lantern-aura={side}
            className="pointer-events-none absolute left-1/2 top-[66%] aspect-square w-[265%] -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(255, 232, 148, 0.72) 0%, rgba(255, 162, 54, 0.40) 28%, rgba(255, 92, 24, 0.14) 52%, transparent 74%)',
            }}
          />

          {/* Sculpted Blender Cycles Lantern Body (bronze ribs + silk globe) */}
          <img
            src={ASSET_REGISTRY.lanterns.body}
            alt=""
            className="relative z-10 block w-full select-none drop-shadow-[0_12px_24px_rgba(255,112,32,0.44)]"
            style={{ filter: 'saturate(1.28) contrast(1.06)' }}
            draggable={false}
          />

          {/* Body-Clipped Vivid Imperial Red-Orange Silk Tint (eliminates pale beige wash while preserving bronze ribs!) */}
          <div
            className="pointer-events-none absolute inset-0 z-[11] mix-blend-multiply"
            style={{
              ...bodyMaskStyle,
              background:
                'radial-gradient(ellipse 46% 32% at 50% 66%, rgba(255, 236, 178, 0.92) 0%, rgba(255, 114, 34, 0.88) 46%, rgba(196, 26, 12, 0.92) 78%, rgba(140, 14, 8, 0.72) 100%)',
            }}
          />

          {/* Body-Clipped Incandescent Yellow-White Inner Candle Core & Warm Silk Bloom (responds directly to lighting.enabled!) */}
          <div
            ref={innerGlowRef}
            data-lantern-core={side}
            className="pointer-events-none absolute inset-0 z-[12] mix-blend-screen"
            style={{
              ...bodyMaskStyle,
              background: [
                'radial-gradient(ellipse 30% 21% at 50% 66%, rgba(255, 255, 232, 0.98) 0%, rgba(255, 230, 126, 0.92) 42%, rgba(255, 144, 36, 0.56) 76%, transparent 100%)',
                'radial-gradient(ellipse 44% 30% at 50% 66%, rgba(255, 186, 68, 0.55) 0%, rgba(255, 86, 18, 0.34) 68%, transparent 100%)',
              ].join(', '),
            }}
          />
        </div>

        {/* Optional Imperial Calligraphic Plaque ("Xuân Đinh Mùi 2027") suspended cleanly below lantern finial */}
        {showPlaque && (
          <div className="relative z-10 -mt-1.5 flex w-[76%] flex-col items-center rounded-lg border-[1.5px] border-[#F3C65E]/92 bg-gradient-to-b from-[#820D14] via-[#66090E] to-[#3B0407] px-1 py-2 text-center shadow-[0_12px_24px_rgba(14,2,3,0.78),0_0_18px_rgba(255,142,42,0.28)]">
            <span className="pointer-events-none absolute inset-[3px] rounded border border-[#FFE9AD]/45" />
            <span className="text-[11px] font-semibold italic leading-tight text-[#FFF0BE]" style={{ fontFamily: 'var(--lx-font-display)' }}>
              Xuân
            </span>
            <span className="text-[11px] font-semibold italic leading-tight text-[#FFF0BE]" style={{ fontFamily: 'var(--lx-font-display)' }}>
              Đinh
            </span>
            <span className="text-[11px] font-semibold italic leading-tight text-[#FFF0BE]" style={{ fontFamily: 'var(--lx-font-display)' }}>
              Mùi
            </span>
            <span className="mt-0.5 text-[10px] font-bold tracking-wider text-[#F4C452]" style={{ fontFamily: 'var(--lx-font-display)' }}>
              2027
            </span>
          </div>
        )}

        {/* Separately Articulated Multi-Strand Silk Tassel (pivoted cleanly at top knot with lag & grounded shadow) */}
        <div
          ref={tasselRef}
          data-lantern-tassel={side}
          className={`relative z-10 w-[26%] will-change-transform ${showPlaque ? '-mt-0.5' : '-mt-1.5'}`}
          style={{ transformOrigin: '50% 0%' }}
        >
          <img
            src={ASSET_REGISTRY.lanterns.tassel}
            alt=""
            className="w-full select-none drop-shadow-[0_10px_16px_rgba(18,2,3,0.68)]"
            style={{ filter: 'saturate(1.22)' }}
            draggable={false}
          />
        </div>
      </div>
    </div>
  );
};
