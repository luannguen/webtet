import React, { useEffect, useRef, useState } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { BronzeDrumMotion, seasonalEngine } from '@animation/index';

interface BronzeDrumArtifactProps {
  unboxingIntensity: number;
  className?: string;
}

/**
 * LX-V2-BRONZE-01 (2.5.5) Grounded Antique Đông Sơn-Inspired Bronze Drum Gift Plinth.
 * - Matches Concept 16 low monumental pedestal supporting the Gift Box (replaces old upright disc behind box).
 * - Stationary grounded pedestal: ZERO whole-plinth rotation so the seated Gift Box never moves with the stand.
 * - Subtle alpha-masked localized metallic specular sheen & warm illumination reacting to pointer / Reunion / Unboxing.
 * - Companion watertight 3D GLB (asset/models/dong-son-bronze-plinth.glb) & BRONZE_PLINTH_ANCHOR ready for LANDSCAPE-01.
 */
export const BronzeDrumArtifact: React.FC<BronzeDrumArtifactProps> = React.memo(
  ({ unboxingIntensity, className = '' }) => {
    const [isHovered, setIsHovered] = useState(false);
    const hoveredRef = useRef(false);
    const unboxingRef = useRef(unboxingIntensity);
    unboxingRef.current = unboxingIntensity;

    const motionRef = useRef<BronzeDrumMotion | null>(null);
    if (!motionRef.current) motionRef.current = new BronzeDrumMotion();

    const containerRef = useRef<HTMLDivElement>(null);
    const sweepRef = useRef<HTMLDivElement>(null);
    const haloRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      hoveredRef.current = isHovered;
    }, [isHovered]);

    useEffect(() => {
      const motion = motionRef.current!;
      const applyVisibility = (visible: boolean) => {
        if (containerRef.current) {
          containerRef.current.style.opacity = visible ? '1' : '0';
        }
      };

      const unsubCfg = seasonalEngine.subscribeConfig((cfg) => {
        applyVisibility(cfg.layers.drum);
      });

      const unsub = seasonalEngine.subscribeFrame((ctx) => {
        if (!ctx.config.layers.drum) {
          applyVisibility(false);
          return;
        }
        const pose = motion.evaluate(ctx, hoveredRef.current, unboxingRef.current);

        if (containerRef.current) {
          containerRef.current.style.opacity = String(pose.scrollOpacity);
          containerRef.current.style.transform = `scale3d(${pose.scrollScale}, ${pose.scrollScale}, 1)`;
        }
        if (sweepRef.current) {
          const sweepEnabled =
            ctx.config.layers.vfx && ctx.config.drum.lightSweepEnabled && !ctx.isReducedMotion && ctx.config.enabled;
          sweepRef.current.style.opacity = sweepEnabled
            ? String(Math.min(0.52, 0.15 + pose.illumination * 0.32))
            : '0';
          sweepRef.current.style.transform = `translate3d(${pose.lightSweepOffsetPct.toFixed(1)}%, 0, 0) skewX(-22deg)`;
        }
        if (haloRef.current) {
          const bloomMult = ctx.config.lighting.bloomIntensity;
          haloRef.current.style.opacity = String(
            Math.min(0.72, (0.28 + pose.illumination * 0.35) * pose.ambientPulse * (0.65 + bloomMult * 0.45)),
          );
          haloRef.current.style.background = `radial-gradient(ellipse 68% 44% at ${pose.pointerLightX.toFixed(1)}% ${pose.pointerLightY.toFixed(1)}%, rgba(255, 224, 148, 0.42) 0%, rgba(233, 184, 77, 0.18) 44%, transparent 74%)`;
        }
      });

      return () => {
        unsub();
        unsubCfg();
      };
    }, []);

    const plinthUrl = ASSET_REGISTRY.bronzeDrum.plinth;

    return (
      <div
        ref={containerRef}
        data-bronze-artifact="plinth-v263"
        className={`relative select-none will-change-transform ${className}`}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        aria-hidden="true"
      >
        {/* Grounded pedestal ambient base shadow & warm gold rim halo */}
        <div
          className="pointer-events-none absolute inset-x-[10%] -bottom-2 h-8 rounded-full blur-xl"
          style={{ background: 'radial-gradient(ellipse at center, rgba(16, 2, 3, 0.86) 0%, transparent 72%)' }}
        />
        <div
          ref={haloRef}
          className="pointer-events-none absolute -inset-x-6 -top-8 bottom-0 transition-opacity duration-500"
        />

        {/* Stationary Low Wide Antique Dong Son Bronze Drum Pedestal (960x440 Cycles AgX, Concept 16 proportions) */}
        <div className="relative w-full drop-shadow-[0_14px_26px_rgba(14,2,3,0.72)]">
          {/* Preserve full undistorted Dong Son boat & Lac bird frieze; only softly ground lowest rim */}
          <div
            className="relative w-full overflow-hidden"
            style={{
              WebkitMaskImage:
                'linear-gradient(180deg, black 0%, black 88%, rgba(0, 0, 0, 0.85) 95%, transparent 100%)',
              maskImage:
                'linear-gradient(180deg, black 0%, black 88%, rgba(0, 0, 0, 0.85) 95%, transparent 100%)',
            }}
          >
            <img
              src={plinthUrl}
              alt=""
              className="pointer-events-none block h-auto w-full select-none object-contain brightness-[1.06] contrast-[1.06] saturate-[1.08]"
              draggable={false}
              decoding="async"
            />
          </div>

          {/* Warm Dawn Sunlight Gold Rim Kiss along the sculpted top tympanum rim */}
          <div
            className="pointer-events-none absolute left-[12%] right-[12%] top-[19%] h-[22%] rounded-full mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 232, 162, 0.44) 0%, rgba(233, 184, 77, 0.16) 58%, transparent 82%)',
            }}
          />

          {/* Alpha-masked subtle localized metallic specular sweep across engraved bronze relief */}
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              WebkitMaskImage: `url(${plinthUrl})`,
              maskImage: `url(${plinthUrl})`,
              WebkitMaskSize: '100% 100%',
              maskSize: '100% 100%',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
            }}
          >
            <div
              ref={sweepRef}
              className="pointer-events-none absolute -inset-y-4 left-0 w-[34%] mix-blend-screen will-change-transform"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255, 240, 192, 0.58) 50%, rgba(233, 184, 77, 0.18) 72%, transparent 100%)',
              }}
            />
          </div>
        </div>
      </div>
    );
  },
);
BronzeDrumArtifact.displayName = 'BronzeDrumArtifact';
