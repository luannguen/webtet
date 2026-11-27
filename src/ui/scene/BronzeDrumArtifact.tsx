import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BronzeDrumMotion, seasonalEngine } from '@animation/index';

interface BronzeDrumArtifactProps {
  unboxingIntensity: number;
  className?: string;
}

const SUN_RAYS = Array.from({ length: 14 }, (_, i) => (i * 360) / 14);
const LAC_BIRD_ANGLES = Array.from({ length: 16 }, (_, i) => (i * 360) / 16);
const MOTIF_ANGLES = Array.from({ length: 12 }, (_, i) => (i * 360) / 12);
const SAWTOOTH_ANGLES = Array.from({ length: 48 }, (_, i) => (i * 360) / 48);

/**
 * Interactive Đông Sơn Bronze Drum Heritage Artifact (§11).
 * Note: Artistic motif inspired by Đông Sơn bronze drum geometry.
 * Drives transforms & illumination directly via DOM refs inside the unified rAF loop.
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
    const outerRingRef = useRef<SVGGElement>(null);
    const lacRingRef = useRef<SVGGElement>(null);
    const sweepRef = useRef<SVGGElement>(null);
    const rimGlowRef = useRef<SVGCircleElement>(null);
    const haloRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      hoveredRef.current = isHovered;
    }, [isHovered]);

    useEffect(() => {
      const motion = motionRef.current!;
      return seasonalEngine.subscribeFrame((ctx) => {
        const pose = motion.evaluate(ctx, hoveredRef.current, unboxingRef.current);

        if (containerRef.current) {
          containerRef.current.style.opacity = String(pose.scrollOpacity);
          containerRef.current.style.transform = `scale3d(${pose.scrollScale}, ${pose.scrollScale}, 1)`;
        }
        if (outerRingRef.current) {
          outerRingRef.current.setAttribute('transform', `rotate(${pose.outerRingDeg.toFixed(2)} 400 400)`);
        }
        if (lacRingRef.current) {
          lacRingRef.current.setAttribute('transform', `rotate(${pose.lacRingDeg.toFixed(2)} 400 400)`);
        }
        if (sweepRef.current) {
          sweepRef.current.setAttribute('transform', `rotate(${pose.metallicSweepDeg.toFixed(2)} 400 400)`);
          sweepRef.current.style.opacity = String(0.28 + pose.illumination * 0.45);
        }
        if (rimGlowRef.current) {
          rimGlowRef.current.style.opacity = String(0.38 + pose.illumination * 0.56);
        }
        if (haloRef.current) {
          haloRef.current.style.opacity = String(Math.min(0.95, (0.52 + pose.illumination * 0.4) * pose.ambientPulse));
          haloRef.current.style.background = `radial-gradient(circle at ${pose.pointerLightX.toFixed(1)}% ${pose.pointerLightY.toFixed(1)}%, rgba(255, 228, 160, 0.42) 0%, rgba(233, 184, 77, 0.22) 38%, rgba(184, 137, 59, 0.06) 62%, transparent 74%)`;
        }
      });
    }, []);

    const sawtoothPoints = useMemo(() => SAWTOOTH_ANGLES, []);

    return (
      <div
        ref={containerRef}
        className={`relative select-none ${className}`}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        aria-hidden="true"
      >
        {/* Warm luminous bronze halo behind drum */}
        <div
          ref={haloRef}
          className="pointer-events-none absolute -inset-8 rounded-full transition-opacity duration-500"
        />

        <svg viewBox="0 0 800 800" className="relative h-full w-full overflow-visible">
          <defs>
            <radialGradient id="ds-bronze-surface" cx="50%" cy="46%" r="52%">
              <stop offset="0%" stopColor="#FFE9AF" stopOpacity="0.24" />
              <stop offset="42%" stopColor="#C98D32" stopOpacity="0.22" />
              <stop offset="76%" stopColor="#854E14" stopOpacity="0.34" />
              <stop offset="94%" stopColor="#FFE4A0" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#B8893B" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ds-gold-metal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF0C2" />
              <stop offset="45%" stopColor="#E9B84D" />
              <stop offset="75%" stopColor="#B8893B" />
              <stop offset="100%" stopColor="#FFE4A0" />
            </linearGradient>
            <linearGradient id="ds-sweep-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFE4A0" stopOpacity="0" />
              <stop offset="48%" stopColor="#FFF7DC" stopOpacity="0.72" />
              <stop offset="56%" stopColor="#FFE4A0" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#E9B84D" stopOpacity="0" />
            </linearGradient>
            <clipPath id="ds-drum-clip">
              <circle cx="400" cy="400" r="376" />
            </clipPath>
          </defs>

          {/* Base Bronze Disc */}
          <circle cx="400" cy="400" r="376" fill="url(#ds-bronze-surface)" />

          {/* Luminous Outer Rim Lighting */}
          <circle
            ref={rimGlowRef}
            cx="400"
            cy="400"
            r="374"
            fill="none"
            stroke="#FFE4A0"
            strokeWidth="7"
            opacity="0.6"
          />

          {/* Outer Rotating Decorative Ring (120s/turn + Scroll Exit Turn) */}
          <g ref={outerRingRef}>
            <circle cx="400" cy="400" r="366" fill="none" stroke="url(#ds-gold-metal)" strokeWidth="2.5" />
            <circle cx="400" cy="400" r="352" fill="none" stroke="url(#ds-gold-metal)" strokeWidth="1.5" strokeDasharray="8 5" />
            {/* Sawtooth geometric band */}
            {sawtoothPoints.map((deg) => (
              <path
                key={`st-${deg}`}
                d="M396 46 L400 35 L404 46"
                fill="none"
                stroke="#FFE4A0"
                strokeWidth="1.4"
                opacity="0.75"
                transform={`rotate(${deg} 400 400)`}
              />
            ))}
            <circle cx="400" cy="400" r="332" fill="none" stroke="url(#ds-gold-metal)" strokeWidth="2.2" />

            {/* Stylized Ceremonial Motif Ring */}
            {MOTIF_ANGLES.map((deg) => (
              <g key={`human-${deg}`} transform={`rotate(${deg} 400 400)`} opacity="0.82">
                <path
                  d="M376 92 Q400 76 424 92 M386 104 L394 82 L400 94 L406 82 L414 104"
                  fill="none"
                  stroke="#FFE4A0"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="400" cy="77" r="3.2" fill="#FFE4A0" />
                <circle cx="384" cy="95" r="2" fill="#E9B84D" />
                <circle cx="416" cy="95" r="2" fill="#E9B84D" />
              </g>
            ))}
          </g>

          {/* Iconic Đông Sơn Lạc Bird Ring */}
          <circle cx="400" cy="400" r="284" fill="none" stroke="url(#ds-gold-metal)" strokeWidth="2.2" />
          <circle cx="400" cy="400" r="228" fill="none" stroke="url(#ds-gold-metal)" strokeWidth="2.2" />
          <g ref={lacRingRef}>
            {LAC_BIRD_ANGLES.map((deg) => (
              <g key={`lac-${deg}`} transform={`rotate(${deg} 400 400)`}>
                <path
                  d="M374 146 C384 140 398 139 415 142 C407 148 398 151 388 151 C395 157 404 162 414 164 C400 165 388 161 381 154 C374 156 368 156 362 154 C369 150 374 148 374 146 Z"
                  fill="#FFE4A0"
                  opacity="0.88"
                />
                <circle cx="417" cy="142" r="2.2" fill="#FFF3CE" />
              </g>
            ))}
          </g>

          {/* Inner Geometric Tangents & Concentric Rings (Grounded Center) */}
          <circle cx="400" cy="400" r="206" fill="none" stroke="#E9B84D" strokeWidth="1.4" strokeDasharray="3 6" />
          <circle cx="400" cy="400" r="176" fill="none" stroke="url(#ds-gold-metal)" strokeWidth="2" />
          <circle cx="400" cy="400" r="134" fill="none" stroke="url(#ds-gold-metal)" strokeWidth="1.6" />

          {/* Central 14-Ray Đông Sơn Sun Star (Anchored Calm Center) */}
          <g fill="url(#ds-gold-metal)" opacity="0.92">
            <circle cx="400" cy="400" r="40" />
            <circle cx="400" cy="400" r="26" fill="#6F0C10" opacity="0.55" />
            <circle cx="400" cy="400" r="14" fill="#FFE4A0" />
            {SUN_RAYS.map((deg) => (
              <path
                key={`ray-${deg}`}
                d="M400 268 L411 356 L400 368 L389 356 Z"
                transform={`rotate(${deg} 400 400)`}
              />
            ))}
          </g>

          {/* Rotating Metallic Reflection Sweep Clipped to Drum Face */}
          <g clipPath="url(#ds-drum-clip)">
            <g ref={sweepRef} opacity="0.4">
              <rect x="240" y="0" width="160" height="800" fill="url(#ds-sweep-grad)" />
            </g>
          </g>
        </svg>
      </div>
    );
  },
);
BronzeDrumArtifact.displayName = 'BronzeDrumArtifact';
