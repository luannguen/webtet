import React from 'react';

interface SwayingBlossomBranchProps {
  src: string;
  corner: 'top-left' | 'bottom-left' | 'top-right' | 'bottom-right';
  parallaxRef: React.RefObject<HTMLDivElement | null>;
  mainBranchRef: React.RefObject<HTMLDivElement | null>;
  twigLayerRef: React.RefObject<HTMLDivElement | null>;
  clusterLayerRef?: React.RefObject<HTMLDivElement | null>;
  warmRimRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
}

const ORIGIN_MAP: Record<SwayingBlossomBranchProps['corner'], string> = {
  'top-left': '0% 0%',
  'bottom-left': '0% 100%',
  'top-right': '100% 0%',
  'bottom-right': '100% 100%',
};

/**
 * LX-V2-04 Hierarchical Multi-Part Swaying Blossom Branch (Hoa Đào / Hoa Mai).
 * Strict wrapper separation:
 *   Outer Wrapper (Parallax Mouse + Scroll)
 *     -> Main Branch Pivot (base ±1.0° / 9.5s)
 *       -> Secondary Masked Twig Sub-Layer (±2.2° lagged 160ms)
 *       -> Tip Blossom Cluster Sub-Layer (±3.4° lagged 260ms)
 * Eliminates rigid single-image cardboard rotation while keeping full painted blossom craft!
 */
export const SwayingBlossomBranch: React.FC<SwayingBlossomBranchProps> = ({
  src,
  corner,
  parallaxRef,
  mainBranchRef,
  twigLayerRef,
  clusterLayerRef,
  warmRimRef,
  className = '',
}) => {
  const origin = ORIGIN_MAP[corner];
  const isLeft = corner.includes('left');
  const isTop = corner.includes('top');

  // Soft clip regions separate root trunk, mid-twig & outer flower cluster organically
  const twigClip = isLeft
    ? isTop
      ? 'polygon(26% 18%, 100% 0%, 100% 100%, 18% 100%)'
      : 'polygon(24% 0%, 100% 0%, 100% 82%, 18% 82%)'
    : isTop
      ? 'polygon(0% 0%, 74% 18%, 82% 100%, 0% 100%)'
      : 'polygon(0% 0%, 76% 0%, 82% 82%, 0% 82%)';

  const clusterClip = isLeft
    ? isTop
      ? 'circle(42% at 72% 68%)'
      : 'circle(42% at 72% 32%)'
    : isTop
      ? 'circle(42% at 28% 68%)'
      : 'circle(42% at 28% 32%)';

  return (
    <div
      ref={parallaxRef}
      data-blossom-corner={corner}
      className={`pointer-events-none will-change-transform ${className}`}
      aria-hidden="true"
    >
      {/* Main Structural Branch Pivot (anchored strictly at outer corner -> 0px root detachment!) */}
      <div
        ref={mainBranchRef}
        data-blossom-main={corner}
        className="relative h-full w-full will-change-transform"
        style={{ transformOrigin: origin }}
      >
        <img
          src={src}
          alt=""
          className="block h-auto w-full select-none opacity-92 drop-shadow-[0_12px_20px_rgba(20,2,4,0.52)]"
          draggable={false}
        />

        {/* Secondary Lagged Twig Layer (phase-delayed ~220ms, organic differential sway) */}
        <div
          ref={twigLayerRef}
          data-blossom-twig={corner}
          className="pointer-events-none absolute inset-0 will-change-transform"
          style={{ transformOrigin: origin, clipPath: twigClip }}
        >
          <img src={src} alt="" className="block h-auto w-full select-none opacity-75" draggable={false} />
        </div>

        {/* Outer Blossom Cluster Tip Accent (phase-delayed ~360ms, responsive to spring gusts) */}
        {clusterLayerRef && (
          <div
            ref={clusterLayerRef}
            data-blossom-cluster={corner}
            className="pointer-events-none absolute inset-0 will-change-transform"
            style={{ transformOrigin: isLeft ? '35% 35%' : '65% 35%', clipPath: clusterClip }}
          >
            <img src={src} alt="" className="block h-auto w-full select-none opacity-65" draggable={false} />
          </div>
        )}

        {/* Localized Masked Lantern Warm Rim Highlight on Receiving Flowers (tracks swinging lantern position!) */}
        {warmRimRef && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen"
            style={{
              WebkitMaskImage: `url(${src})`,
              maskImage: `url(${src})`,
              WebkitMaskSize: '100% 100%',
              maskSize: '100% 100%',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
            }}
          >
            <div
              ref={warmRimRef}
              data-blossom-lantern-rim={corner}
              className="pointer-events-none absolute -inset-6 will-change-transform"
              style={{
                background: isLeft
                  ? 'radial-gradient(circle at 46% 68%, rgba(255, 224, 138, 0.72) 0%, rgba(255, 162, 68, 0.34) 38%, transparent 72%)'
                  : 'radial-gradient(circle at 54% 68%, rgba(255, 224, 138, 0.72) 0%, rgba(255, 162, 68, 0.34) 38%, transparent 72%)',
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
