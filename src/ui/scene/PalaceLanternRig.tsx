import React from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';

interface PalaceLanternRigProps {
  side: 'left' | 'right';
  parallaxRef: React.RefObject<HTMLDivElement | null>;
  swingRef: React.RefObject<HTMLDivElement | null>;
  tasselRef: React.RefObject<HTMLDivElement | null>;
  glowRef: React.RefObject<HTMLDivElement | null>;
  showPlaque?: boolean;
  className?: string;
}

/**
 * LX-V2-04 Sculpted Blender 5.3 Palace Lantern with True Top-Cord Pendulum Pivot,
 * Phase-Lagged Multi-Strand Silk Tassel & Breathing Warm Inner Candle Glow.
 * Works together with HeroScene's coordinate-tracked Background Light Spill layer
 * so swaying lanterns physically illuminate nearby crimson lacquer & blossoms.
 */
export const PalaceLanternRig: React.FC<PalaceLanternRigProps> = ({
  side,
  parallaxRef,
  swingRef,
  tasselRef,
  glowRef,
  showPlaque = false,
  className = '',
}) => {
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
        {/* Warm Outer Aura Halo moving strictly with lantern body (fixed circular size prevents clipping seams) */}
        <div
          ref={glowRef}
          className="pointer-events-none absolute left-1/2 top-[68px] h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(255, 224, 152, 0.44) 0%, rgba(255, 166, 68, 0.18) 38%, rgba(255, 108, 42, 0.04) 62%, transparent 74%)',
          }}
        />

        {/* Sculpted Blender Cycles Lantern Body (tightly cropped continuous bronze ribs + glowing crimson-amber silk) */}
        <img
          src={ASSET_REGISTRY.lanterns.body}
          alt=""
          className="relative z-10 w-full select-none drop-shadow-[0_10px_22px_rgba(255,148,62,0.34)]"
          draggable={false}
        />

        {/* Optional Imperial Calligraphic Plaque ("Xuân Đinh Mùi 2027") suspended cleanly below lantern finial */}
        {showPlaque && (
          <div className="relative z-10 -mt-1.5 flex w-[76%] flex-col items-center rounded-lg border border-[#E9B84D]/85 bg-gradient-to-b from-[#6B0A0F] to-[#3B0508] px-1 py-2 text-center shadow-[0_10px_20px_rgba(14,2,3,0.72)]">
            <span className="pointer-events-none absolute inset-[3px] rounded border border-[#FFE4A0]/35" />
            <span className="text-[11px] italic leading-tight text-[#FFE4A0]" style={{ fontFamily: 'var(--lx-font-display)' }}>
              Xuân
            </span>
            <span className="text-[11px] italic leading-tight text-[#FFE4A0]" style={{ fontFamily: 'var(--lx-font-display)' }}>
              Đinh
            </span>
            <span className="text-[11px] italic leading-tight text-[#FFE4A0]" style={{ fontFamily: 'var(--lx-font-display)' }}>
              Mùi
            </span>
            <span className="mt-0.5 text-[10px] font-bold tracking-wider text-[#E9B84D]" style={{ fontFamily: 'var(--lx-font-display)' }}>
              2027
            </span>
          </div>
        )}

        {/* Separately Articulated Multi-Strand Silk Tassel (tightly cropped, pivoted cleanly at top knot with 260ms lag!) */}
        <div
          ref={tasselRef}
          data-lantern-tassel={side}
          className={`relative z-10 w-[24%] will-change-transform ${showPlaque ? '-mt-0.5' : '-mt-1.5'}`}
          style={{ transformOrigin: '50% 0%' }}
        >
          <img
            src={ASSET_REGISTRY.lanterns.tassel}
            alt=""
            className="w-full select-none drop-shadow-[0_8px_14px_rgba(18,2,3,0.55)]"
            draggable={false}
          />
        </div>
      </div>
    </div>
  );
};
