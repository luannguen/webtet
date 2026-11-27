import React, { useEffect, useRef, useState } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { PhoenixChoreography, seasonalEngine } from '@animation/index';

interface PhoenixDanceLayerProps {
  className?: string;
}

/**
 * Articulated Multi-Layer Vietnamese Phoenix Dance (§9).
 * - Wing pivots strictly at shoulder root (never rotates whole image as fake flap).
 * - Multi-plume silk tail feathers fan and ripple with phase-delayed wave.
 * - Hover opens wings gently without jarring restart; returns smoothly to flight.
 */
export const PhoenixDanceLayer: React.FC<PhoenixDanceLayerProps> = React.memo(
  ({ className = '' }) => {
    const [isHovered, setIsHovered] = useState(false);
    const hoveredRef = useRef(false);
    hoveredRef.current = isHovered;

    const choreoRef = useRef<PhoenixChoreography | null>(null);
    if (!choreoRef.current) choreoRef.current = new PhoenixChoreography();

    const rootRef = useRef<HTMLDivElement>(null);
    const bodyRef = useRef<HTMLDivElement>(null);
    const wingRightRef = useRef<HTMLImageElement>(null);
    const wingLeftRef = useRef<HTMLImageElement>(null);
    const tailPrimaryRef = useRef<HTMLImageElement>(null);
    const tailEchoRef = useRef<HTMLImageElement>(null);
    const auraRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const choreo = choreoRef.current!;
      return seasonalEngine.subscribeFrame((ctx) => {
        const pose = choreo.evaluate(ctx, hoveredRef.current);

        if (rootRef.current) {
          rootRef.current.style.transform = `translate3d(${pose.x.toFixed(2)}%, ${pose.y.toFixed(2)}%, 0)`;
        }
        if (bodyRef.current) {
          bodyRef.current.style.transform = `rotate(${pose.bodyBankDeg.toFixed(2)}deg)`;
        }
        if (wingRightRef.current) {
          wingRightRef.current.style.transform = `rotate(${pose.wingRightAngleDeg.toFixed(2)}deg) scale(${pose.wingSpreadScale.toFixed(3)})`;
        }
        if (wingLeftRef.current) {
          wingLeftRef.current.style.transform = `rotate(${pose.wingLeftAngleDeg.toFixed(2)}deg) scale(${(pose.wingSpreadScale * 0.88).toFixed(3)})`;
        }
        if (tailPrimaryRef.current && pose.tailPlumes[2]) {
          const p = pose.tailPlumes[2];
          tailPrimaryRef.current.style.transform = `rotate(${(p.waveDeg + pose.tailFanDeg * 0.16).toFixed(2)}deg) scaleY(${p.scaleY.toFixed(3)})`;
        }
        if (tailEchoRef.current && pose.tailPlumes[4]) {
          const p = pose.tailPlumes[4];
          tailEchoRef.current.style.transform = `rotate(${(p.waveDeg + pose.tailFanDeg * 0.42).toFixed(2)}deg) scale(${(p.scaleY * 0.94).toFixed(3)})`;
          tailEchoRef.current.style.opacity = String(0.55 + pose.auraIntensity * 0.35);
        }
        if (auraRef.current) {
          auraRef.current.style.opacity = String(0.24 + pose.auraIntensity * 0.48);
        }
      });
    }, []);

    return (
      <div className={`pointer-events-none h-full w-full ${className}`} aria-hidden="true">
        {/* Positioned in 0..100 viewport coordinate space using translate3d */}
        <div
          ref={rootRef}
          className="absolute left-0 top-0 h-full w-full will-change-transform"
          style={{ transform: 'translate3d(84%, 24%, 0)' }}
        >
          <div
            ref={bodyRef}
            className="pointer-events-auto relative -ml-[12%] -mt-[11%] w-[23%] min-w-[210px] max-w-[340px]"
            onPointerEnter={() => setIsHovered(true)}
            onPointerLeave={() => setIsHovered(false)}
          >
            {/* Luminous Golden Phoenix Aura */}
            <div
              ref={auraRef}
              className="pointer-events-none absolute -inset-6 rounded-full"
              style={{
                background:
                  'radial-gradient(circle at 46% 40%, rgba(255, 228, 160, 0.38) 0%, rgba(233, 184, 77, 0.12) 48%, transparent 72%)',
              }}
            />

            {/* Back Left Wing (pivoted cleanly at shoulder root) */}
            <img
              ref={wingLeftRef}
              src={ASSET_REGISTRY.phoenix.wingLeft}
              alt=""
              className="pointer-events-none absolute -left-[22%] -top-[28%] w-[82%] select-none opacity-85"
              style={{ transformOrigin: '84% 78%' }}
              draggable={false}
            />

            {/* Secondary Silk Tail Fan Plume (phase-delayed wave) */}
            <img
              ref={tailEchoRef}
              src={ASSET_REGISTRY.phoenix.tailFeathers}
              alt=""
              className="pointer-events-none absolute left-[24%] top-[44%] w-[94%] select-none opacity-75"
              style={{ transformOrigin: '18% 8%' }}
              draggable={false}
            />

            {/* Primary Flowing Silk Tail Feathers (Gold, Vermilion & Jade Eye Plumes) */}
            <img
              ref={tailPrimaryRef}
              src={ASSET_REGISTRY.phoenix.tailFeathers}
              alt=""
              className="pointer-events-none absolute left-[12%] top-[40%] w-[104%] select-none drop-shadow-[0_12px_24px_rgba(233,184,77,0.22)]"
              style={{ transformOrigin: '20% 8%' }}
              draggable={false}
            />

            {/* Phoenix Torso & Crowned Head facing Dragon */}
            <img
              src={ASSET_REGISTRY.phoenix.body}
              alt=""
              className="pointer-events-none relative z-10 w-[62%] select-none drop-shadow-[0_10px_22px_rgba(35,4,6,0.6)]"
              draggable={false}
            />

            {/* Foreground Right Spread Wing (pivoted strictly at shoulder root!) */}
            <img
              ref={wingRightRef}
              src={ASSET_REGISTRY.phoenix.wingRight}
              alt=""
              className="pointer-events-none absolute left-[22%] -top-[34%] z-20 w-[96%] select-none drop-shadow-[0_10px_24px_rgba(255,228,160,0.28)]"
              style={{ transformOrigin: '14% 78%' }}
              draggable={false}
            />
          </div>
        </div>
      </div>
    );
  },
);
PhoenixDanceLayer.displayName = 'PhoenixDanceLayer';
