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
        {/* 1. Unified Warm Dawn Sunrise & Deep Crimson-Plum Sky matching WebGL HeroLandscapePass & Concept 16 */}
        <div
          className="absolute inset-0"
          style={{
            background: [
              'radial-gradient(circle at 63.1% 31.4%, rgba(255, 252, 232, 0.98) 0%, rgba(255, 240, 178, 0.92) 1.5%, rgba(255, 206, 114, 0.62) 6.5%, rgba(226, 122, 62, 0.34) 19%, transparent 44%)',
              'radial-gradient(ellipse 46% 32% at 88% 58%, rgba(28, 62, 54, 0.92) 0%, rgba(28, 56, 48, 0.55) 55%, transparent 90%)',
              'linear-gradient(180deg, #2e060e 0%, #521322 18%, #a84233 34%, #f2a956 46%, #2b534d 56%, #1a302d 74%, #18100f 100%)',
            ].join(', '),
          }}
        />

        {/* 2. Far Layered Jade-Blue Mountain Ridges aligned to unified sunrise saddle */}
        <img
          src={LANDSCAPE_ASSETS.farMountainsDawn}
          alt=""
          className="absolute left-[13%] top-[20%] w-[96%] max-w-none object-contain opacity-95"
          draggable={false}
          decoding="sync"
        />

        {/* 2b. Crisp Soft-Edge Visible Sunrise Solar Disc above Ridge Saddle (retains clear dawn sun in Static / Effects-Off!) */}
        <div
          data-static-sun-disc="true"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen"
          style={{
            left: '63.1%',
            top: '31.4%',
            width: 'clamp(160px, 14vw, 260px)',
            height: 'clamp(160px, 14vw, 260px)',
            background:
              'radial-gradient(circle at 50% 50%, rgba(255, 254, 238, 0.98) 0%, rgba(255, 244, 198, 0.94) 11%, rgba(255, 214, 118, 0.56) 26%, rgba(255, 168, 72, 0.22) 50%, transparent 74%)',
          }}
        />

        {/* 3. Mid Forested Limestone Ridges + Right-Edge Continuity + Low Valley Haze */}
        <img
          src={ATMOSPHERE_ASSETS.mistValleyLow}
          alt=""
          className="absolute left-[32%] top-[36%] w-[44%] object-contain opacity-40"
          draggable={false}
          decoding="sync"
        />
        <img
          src={LANDSCAPE_ASSETS.midLimestoneHills}
          alt=""
          className="absolute left-[17%] top-[36%] w-[88%] max-w-none object-contain"
          draggable={false}
          decoding="sync"
        />
        <img
          src={LANDSCAPE_ASSETS.midLimestoneHills}
          alt=""
          className="absolute right-[-8%] top-[37%] w-[42%] max-w-none object-contain opacity-92"
          style={{
            WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 26%, black 100%)',
            maskImage: 'linear-gradient(90deg, transparent 0%, black 26%, black 100%)',
          }}
          draggable={false}
          decoding="sync"
        />
        <img
          src={ATMOSPHERE_ASSETS.mistValleyDrift}
          alt=""
          className="absolute left-[50%] top-[53%] w-[36%] object-contain opacity-38"
          draggable={false}
          decoding="sync"
        />

        {/* 4. Winding Dawn River Water Plane with turquoise-gold sunrise reflection & feathered banks */}
        <div
          className="absolute left-[26%] right-0 top-[46%] h-[42%] overflow-hidden"
          style={{
            WebkitMaskImage:
              'linear-gradient(90deg, transparent 0%, black 16%, black 80%, rgba(0, 0, 0, 0.35) 94%, transparent 100%)',
            maskImage:
              'linear-gradient(90deg, transparent 0%, black 16%, black 80%, rgba(0, 0, 0, 0.35) 94%, transparent 100%)',
          }}
        >
          <img
            src={LANDSCAPE_ASSETS.waterReflectionSample}
            alt=""
            className="h-full w-full object-cover opacity-90"
            style={{ filter: 'saturate(1.25) brightness(1.06)' }}
            draggable={false}
            decoding="sync"
          />
          <div
            className="pointer-events-none absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 18% 72% at 55% 22%, rgba(255, 224, 134, 0.52) 0%, rgba(255, 178, 76, 0.24) 48%, transparent 80%)',
            }}
          />
        </div>

        {/* 5. Sunlit Vietnamese Village & Terraced Fields (Left-Mid + Right-Bank Foliage Continuity) */}
        <img
          src={LANDSCAPE_ASSETS.villageTerracesBank}
          alt=""
          className="absolute left-[22%] top-[40%] w-[44%] object-contain"
          draggable={false}
          decoding="sync"
        />
        <img
          src={LANDSCAPE_ASSETS.villageTerracesBank}
          alt=""
          className="absolute right-[-4%] top-[43%] w-[34%] object-contain opacity-92"
          style={{
            WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 26%, black 100%)',
            maskImage: 'linear-gradient(90deg, transparent 0%, black 26%, black 100%)',
          }}
          draggable={false}
          decoding="sync"
        />
        <img
          src={LANDSCAPE_ASSETS.peachTree}
          alt=""
          className="absolute right-[19%] top-[38%] w-[16%] min-w-[110px] object-contain"
          draggable={false}
          decoding="sync"
        />
        <img
          src={LANDSCAPE_ASSETS.peachTree}
          alt=""
          className="absolute right-[-2%] top-[43%] w-[15%] min-w-[100px] object-contain opacity-95"
          draggable={false}
          decoding="sync"
        />

        {/* 6. Traditional Vietnamese Đình Làng Pavilion (Right Terrace) */}
        <img
          src={LANDSCAPE_ASSETS.dinhLangPavilion}
          alt=""
          className="absolute right-[-1%] top-[35%] w-[26.5%] min-w-[210px] object-contain drop-shadow-[0_12px_20px_rgba(24,8,6,0.45)]"
          draggable={false}
          decoding="sync"
        />

        {/* 7. Stone Arch Bridge spanning the River */}
        <img
          src={LANDSCAPE_ASSETS.stoneArchBridge}
          alt=""
          className="absolute left-[66%] top-[49%] w-[16%] min-w-[130px] object-contain drop-shadow-[0_10px_18px_rgba(16,8,6,0.45)]"
          draggable={false}
          decoding="sync"
        />

        {/* 8. Wooden River Sampan Boat with Lanterns */}
        <img
          src={LANDSCAPE_ASSETS.riverBoat}
          alt=""
          className="absolute left-[40%] top-[57%] w-[9.5%] min-w-[72px] object-contain"
          draggable={false}
          decoding="sync"
        />

        {/* 9. Foreground Mossy Riverbank Rocks & Reeds (Lower-Right & Lower-Left) */}
        <img
          src={LANDSCAPE_ASSETS.mossyRocksTall}
          alt=""
          className="absolute bottom-[4%] left-[12%] w-[14%] min-w-[100px] object-contain opacity-90"
          draggable={false}
          decoding="sync"
        />
        <img
          src={LANDSCAPE_ASSETS.riverReeds}
          alt=""
          className="absolute bottom-[5%] right-[16%] w-[19%] min-w-[130px] object-contain"
          draggable={false}
          decoding="sync"
        />
        <img
          src={LANDSCAPE_ASSETS.mossyRocksWide}
          alt=""
          className="absolute bottom-0 right-0 w-[27%] min-w-[180px] object-contain"
          draggable={false}
          decoding="sync"
        />
        <img
          src={LANDSCAPE_ASSETS.apricotTree}
          alt=""
          className="absolute bottom-[10%] right-[17%] w-[12%] min-w-[90px] object-contain"
          draggable={false}
          decoding="sync"
        />
      </div>
    );
  },
);
HeroLandscapeStatic.displayName = 'HeroLandscapeStatic';
