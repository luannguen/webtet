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
        data-bronze-artifact="plinth-v255"
        className={`relative select-none will-change-transform ${className}`}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        aria-hidden="true"
      >
        {/* Grounded pedestal ambient base shadow & warm gold rim halo */}
        <div
          className="pointer-events-none absolute inset-x-[6%] -bottom-3 h-9 rounded-full blur-xl"
          style={{ background: 'radial-gradient(ellipse at center, rgba(16, 2, 3, 0.85) 0%, transparent 72%)' }}
        />
        <div
          ref={haloRef}
          className="pointer-events-none absolute -inset-x-6 -top-8 bottom-0 transition-opacity duration-500"
        />

        {/* Stationary Wide Low Antique Bronze Drum Pedestal (Concept 16 proportions — ZERO squashing of Đông Sơn relief!) */}
        <div className="relative w-full drop-shadow-[0_18px_32px_rgba(14,2,3,0.72)]">
          {/* Lower soft mask trims tall bottom skirt seamlessly into auspicious clouds while preserving crisp top relief */}
          <div
            className="relative w-full overflow-hidden"
            style={{
              WebkitMaskImage:
                'linear-gradient(180deg, black 0%, black 66%, rgba(0, 0, 0, 0.82) 78%, transparent 94%)',
              maskImage:
                'linear-gradient(180deg, black 0%, black 66%, rgba(0, 0, 0, 0.82) 78%, transparent 94%)',
            }}
          >
            <img
              src={plinthUrl}
              alt=""
              className="pointer-events-none block h-auto w-full select-none object-contain brightness-[1.14] contrast-[1.06] saturate-[1.15]"
              draggable={false}
              decoding="async"
            />
          </div>

          {/* Warm Dawn Sunlight Gold Rim Kiss along the sculpted top tympanum rim */}
          <div
            className="pointer-events-none absolute left-[10%] right-[10%] top-[6%] h-[16%] rounded-full mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 232, 162, 0.56) 0%, rgba(233, 184, 77, 0.18) 54%, transparent 80%)',
            }}
          />

          {/* Soft contact shadow cast directly onto top drum face under the seated Gift Box */}
          <div
            className="pointer-events-none absolute left-[16%] right-[16%] top-[10%] h-[22%] rounded-full blur-md"
            style={{ background: 'radial-gradient(ellipse at center, rgba(24, 5, 4, 0.62) 0%, rgba(24, 5, 4, 0.18) 60%, transparent 82%)' }}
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
