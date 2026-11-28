import React from 'react';
import { ATMOSPHERE_ASSETS, LANDSCAPE_ASSETS } from '@asset/landscapeAssets';

interface HeroLandscapeStaticProps {
  visible?: boolean;
  className?: string;
}

/**
 * Same-Scene Static & Low/Mobile Fallback for LX-V2-LANDSCAPE-01 (v2.5.6).
 * Uses the exact same derived RGBA plates from `01-environment-source.png` layered over
 * Concept 16's warm dawn valley sky so static, reduced-motion, mobile, and WebGL failure
 * ALWAYS render the identical cohesive Vietnamese river landscape (never blank!).
 */
export const HeroLandscapeStatic: React.FC<HeroLandscapeStaticProps> = React.memo(
  ({ visible = true, className = '' }) => {
    if (!visible) return null;

    return (
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
        data-landscape-static-layer="true"
        aria-hidden="true"
      >
        {/* 1. Luminous Golden Dawn Sky matching Concept 16 */}
        <div
          className="absolute inset-0"
          style={{
            background: [
              'radial-gradient(circle at 63% 31%, rgba(255, 248, 212, 0.96) 0%, rgba(255, 206, 122, 0.78) 12%, rgba(218, 108, 66, 0.48) 32%, transparent 62%)',
              'linear-gradient(180deg, #3c0a14 0%, #5c1926 16%, #b45338 33%, #f0b265 48%, #476861 62%, #203734 80%, #1d1514 100%)',
            ].join(', '),
          }}
        />

        {/* 2. Far Layered Jade-Blue Mountain Ridges & Golden Sunrise */}
        <img
          src={LANDSCAPE_ASSETS.farMountainsDawn}
          alt=""
          className="absolute left-[14%] top-[21%] w-[94%] max-w-none object-contain opacity-95"
          draggable={false}
          decoding="async"
        />

        {/* 3. Mid Forested Limestone Ridges + Valley Haze */}
        <img
          src={ATMOSPHERE_ASSETS.mistValleyLow}
          alt=""
          className="absolute left-[32%] top-[33%] w-[44%] object-contain opacity-45"
          draggable={false}
          decoding="async"
        />
        <img
          src={LANDSCAPE_ASSETS.midLimestoneHills}
          alt=""
          className="absolute left-[18%] top-[33%] w-[88%] max-w-none object-contain"
          draggable={false}
          decoding="async"
        />
        <img
          src={ATMOSPHERE_ASSETS.mistValleyDrift}
          alt=""
          className="absolute left-[50%] top-[53%] w-[36%] object-contain opacity-38"
          draggable={false}
          decoding="async"
        />

        {/* 4. Winding Dawn River Water Plane */}
        <div
          className="absolute left-[34%] top-[47%] h-[36%] w-[56%] overflow-hidden"
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 84% 78% at 52% 52%, black 52%, transparent 98%)',
            maskImage:
              'radial-gradient(ellipse 84% 78% at 52% 52%, black 52%, transparent 98%)',
          }}
        >
          <img
            src={LANDSCAPE_ASSETS.waterReflectionSample}
            alt=""
            className="h-full w-full object-cover opacity-92"
            draggable={false}
            decoding="async"
          />
        </div>

        {/* 5. Sunlit Vietnamese Village & Terraced Fields (Left-Mid Bank) */}
        <img
          src={LANDSCAPE_ASSETS.villageTerracesBank}
          alt=""
          className="absolute left-[22%] top-[40%] w-[44%] object-contain"
          draggable={false}
          decoding="async"
        />

        {/* 6. Traditional Vietnamese Đình Làng Pavilion (Right Terrace) */}
        <img
          src={LANDSCAPE_ASSETS.dinhLangPavilion}
          alt=""
          className="absolute right-[-1%] top-[35%] w-[26.5%] min-w-[210px] object-contain drop-shadow-[0_12px_20px_rgba(24,8,6,0.45)]"
          draggable={false}
          decoding="async"
        />

        {/* 7. Stone Arch Bridge spanning the River */}
        <img
          src={LANDSCAPE_ASSETS.stoneArchBridge}
          alt=""
          className="absolute left-[66%] top-[49%] w-[16%] min-w-[130px] object-contain drop-shadow-[0_10px_18px_rgba(16,8,6,0.45)]"
          draggable={false}
          decoding="async"
        />

        {/* 8. Wooden River Sampan Boat with Lanterns */}
        <img
          src={LANDSCAPE_ASSETS.riverBoat}
          alt=""
          className="absolute left-[40%] top-[57%] w-[9.5%] min-w-[72px] object-contain"
          draggable={false}
          decoding="async"
        />

        {/* 9. Foreground Mossy Riverbank Rocks (Lower-Right & Lower-Left) */}
        <img
          src={LANDSCAPE_ASSETS.mossyRocksTall}
          alt=""
          className="absolute bottom-[4%] left-[12%] w-[14%] min-w-[100px] object-contain opacity-90"
          draggable={false}
          decoding="async"
        />
        <img
          src={LANDSCAPE_ASSETS.mossyRocksWide}
          alt=""
          className="absolute bottom-[1%] right-[1%] w-[22%] min-w-[160px] object-contain"
          draggable={false}
          decoding="async"
        />
        <img
          src={LANDSCAPE_ASSETS.apricotTree}
          alt=""
          className="absolute bottom-[10%] right-[17%] w-[12%] min-w-[90px] object-contain"
          draggable={false}
          decoding="async"
        />
      </div>
    );
  },
);
HeroLandscapeStatic.displayName = 'HeroLandscapeStatic';
