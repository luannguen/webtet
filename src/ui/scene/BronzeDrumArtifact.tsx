import React, { useEffect, useRef, useState } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { BronzeDrumMotion, seasonalEngine } from '@animation/index';

interface BronzeDrumArtifactProps {
  unboxingIntensity: number;
  className?: string;
}

/**
 * LX-V2-01 + LX-V2-04 Sculpted 3D-Rendered Đông Sơn Bronze Drum Artifact.
 * Replaces flat V1 SVG lines with Blender 5.3 Cycles-sculpted multi-layer relief bronze plates:
 * - Grounded central 14-ray raised bronze sun star & pearl ring (core)
 * - Counter-drifting sculpted 16 Lạc Bird relief ring
 * - Slowly rotating (120s/rev + scroll exit turn) outer sawtooth & ceremonial frieze ring
 * - Pointer-responsive warm metallic specular sheen & Reunion/Unboxing illumination halo.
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
    const outerRingRef = useRef<HTMLImageElement>(null);
    const lacRingRef = useRef<HTMLImageElement>(null);
    const sweepRef = useRef<HTMLDivElement>(null);
    const haloRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      hoveredRef.current = isHovered;
    }, [isHovered]);

    useEffect(() => {
      const motion = motionRef.current!;
      return seasonalEngine.subscribeFrame((ctx) => {
        if (!ctx.config.layers.drum) {
          if (containerRef.current) containerRef.current.style.opacity = '0';
          return;
        }
        const pose = motion.evaluate(ctx, hoveredRef.current, unboxingRef.current);

        if (containerRef.current) {
          containerRef.current.style.opacity = String(pose.scrollOpacity);
          containerRef.current.style.transform = `scale3d(${pose.scrollScale}, ${pose.scrollScale}, 1)`;
        }
        if (outerRingRef.current) {
          outerRingRef.current.style.transform = `rotate(${pose.outerRingDeg.toFixed(2)}deg)`;
        }
        if (lacRingRef.current) {
          lacRingRef.current.style.transform = `rotate(${pose.lacRingDeg.toFixed(2)}deg)`;
        }
        if (sweepRef.current) {
          sweepRef.current.style.transform = `rotate(${pose.metallicSweepDeg.toFixed(2)}deg)`;
          sweepRef.current.style.opacity = String(
            ctx.config.drum.lightSweepEnabled ? Math.min(0.75, 0.24 + pose.illumination * 0.42) : 0,
          );
        }
        if (haloRef.current) {
          const bloomMult = ctx.config.lighting.bloomIntensity;
          haloRef.current.style.opacity = String(
            Math.min(0.92, (0.45 + pose.illumination * 0.42) * pose.ambientPulse * (0.65 + bloomMult * 0.45)),
          );
          haloRef.current.style.background = `radial-gradient(circle at ${pose.pointerLightX.toFixed(1)}% ${pose.pointerLightY.toFixed(1)}%, rgba(255, 228, 160, 0.44) 0%, rgba(233, 184, 77, 0.22) 38%, rgba(184, 137, 59, 0.06) 62%, transparent 74%)`;
        }
      });
    }, []);

    return (
      <div
        ref={containerRef}
        className={`relative select-none will-change-transform ${className}`}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        aria-hidden="true"
      >
        {/* Warm luminous bronze halo reacting to pointer, Reunion & Unboxing */}
        <div
          ref={haloRef}
          className="pointer-events-none absolute -inset-10 rounded-full transition-opacity duration-500"
        />

        {/* Sculpted Relief Drum Plates (Blender 5.3 Cycles renders) */}
        <div className="relative h-full w-full overflow-hidden rounded-full drop-shadow-[0_18px_42px_rgba(16,2,3,0.72)]">
          {/* Anchored Sculpted Bronze Core + 14-Ray Sun Star */}
          <img
            src={ASSET_REGISTRY.bronzeDrum.core}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-92"
            style={{ filter: 'sepia(0.12) saturate(1.12) contrast(1.06)' }}
            draggable={false}
          />

          {/* Counter-Drifting Sculpted 16 Lạc Bird Relief Ring */}
          <img
            ref={lacRingRef}
            src={ASSET_REGISTRY.bronzeDrum.lacRing}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-95 will-change-transform"
            draggable={false}
          />

          {/* Slowly Rotating Outer Sawtooth & Ceremonial Motif Ring (120s/rev + Scroll Exit Turn) */}
          <img
            ref={outerRingRef}
            src={ASSET_REGISTRY.bronzeDrum.outerRing}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-95 will-change-transform"
            draggable={false}
          />

          {/* Masked Metallic Specular Reflection Sweep across Drum Relief */}
          <div
            ref={sweepRef}
            className="pointer-events-none absolute inset-0 mix-blend-screen will-change-transform"
            style={{
              background:
                'linear-gradient(105deg, transparent 36%, rgba(255, 246, 214, 0.36) 49%, rgba(233, 184, 77, 0.14) 55%, transparent 66%)',
            }}
          />

          {/* Subtle Golden Rim Depth Ring */}
          <div
            className="pointer-events-none absolute inset-[3.5%] rounded-full border border-[#FFE4A0]/35"
            style={{
              boxShadow: 'inset 0 0 28px rgba(42, 6, 8, 0.55), 0 0 22px rgba(233, 184, 77, 0.25)',
            }}
          />
        </div>
      </div>
    );
  },
);
BronzeDrumArtifact.displayName = 'BronzeDrumArtifact';
