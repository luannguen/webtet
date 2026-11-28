import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  ProductTiltController,
  seasonalEngine,
  type UnboxingSnapshot,
  type UnboxingVisualListener,
} from '@animation/index';
import { HeritageIcon } from '@asset/icons/icons';
import type { GiftEditionDTO, RegionalSpecialtyDTO } from '@/services/types';
import { ContinuousUnboxStripView } from './ContinuousUnboxStripView';
import { productViewerCoordinator } from './productViewerCoordinator';

const GiftBox3DCanvas = lazy(() =>
  import('./GiftBox3DCanvas').then((m) => ({ default: m.GiftBox3DCanvas })),
);

interface InteractiveGiftShowcaseProps {
  edition: GiftEditionDTO;
  specialties: RegionalSpecialtyDTO[];
  unboxing: UnboxingSnapshot;
  isOpen: boolean;
  isMotionActive: boolean;
  enable3DModel: boolean;
  subscribeVisualProgress?: (fn: UnboxingVisualListener) => () => void;
  pedestal?: React.ReactNode;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  onToggleOpen: () => void;
  onClose: () => void;
  onInspectItem: (id: string | null) => void;
  onFocusChange: (focused: boolean) => void;
  onOrderEdition: () => void;
}

/**
 * LX-V2-UNBOX-01 Hero Gift Showcase — Same-Model Continuous Reversible Unboxing.
 * - Default Hero view uses `ContinuousUnboxStripView` (`studio-closed` @ 0% -> lazy 12-frame
 *   same-model Cycles strip -> `opened` @ 100%) for 60fps continuous clasp/hinge opening with
 *   ZERO initial GLB download, ZERO 2nd WebGL context, ZERO abrupt two-image swap & ZERO base slip.
 * - Optional on-demand interactive 3D GLB viewer shares the exact same model & camera arc via
 *   `productViewerCoordinator` (at most 1 active product WebGL canvas across the entire page!).
 * - Clicking while hover-open LOCKS OPEN (`onToggleOpen`); explicit close button closes & suppresses
 *   hover re-open until leave (`onClose`).
 * - Desktop inspection drawer sits cleanly BESIDE the opened box (0% overlap on the gift box,
 *   0.0px vertical shift on Hero Headline / CTA / Bronze Drum Pedestal!).
 */
export const InteractiveGiftShowcase: React.FC<InteractiveGiftShowcaseProps> = ({
  edition,
  specialties,
  unboxing,
  isOpen,
  isMotionActive,
  enable3DModel,
  subscribeVisualProgress,
  pedestal,
  onPointerEnter,
  onPointerLeave,
  onToggleOpen,
  onClose,
  onInspectItem,
  onFocusChange,
  onOrderEdition,
}) => {
  const [viewMode, setViewMode] = useState<'strip' | '3d'>('strip');
  const [webglFailed, setWebglFailed] = useState(false);

  const tiltCtrlRef = useRef<ProductTiltController | null>(null);
  if (!tiltCtrlRef.current) tiltCtrlRef.current = new ProductTiltController();
  const tiltPoseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const tiltWrapperRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  // Release 'hero' 3D slot if another viewer claims it (single active product WebGL viewer guarantee!)
  useEffect(() => {
    return productViewerCoordinator.subscribe((slot) => {
      if (slot !== 'hero') {
        setViewMode((prev) => (prev === '3d' ? 'strip' : prev));
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      productViewerCoordinator.release('hero');
    };
  }, []);

  // Single-engine hover tilt & subtle anticipation glow (ZERO React re-renders per frame!)
  useEffect(() => {
    const ctrl = tiltCtrlRef.current!;
    return seasonalEngine.subscribeFrame((ctx) => {
      const dampened = isOpenRef.current || ctx.isReducedMotion || !ctx.viewport.hasFinePointer || !ctx.config.enabled;
      const pose = ctrl.step(ctx.dtSec || 0.016, dampened);
      tiltPoseRef.current.x = pose.rotateXDeg;
      tiltPoseRef.current.y = pose.rotateYDeg;

      if (tiltWrapperRef.current) {
        tiltWrapperRef.current.style.transform = `perspective(1150px) rotateX(${pose.rotateXDeg.toFixed(2)}deg) rotateY(${pose.rotateYDeg.toFixed(2)}deg) scale3d(${pose.scale.toFixed(3)}, ${pose.scale.toFixed(3)}, 1)`;
      }
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = String(pose.spotlightOpacity);
        spotlightRef.current.style.background = `radial-gradient(circle 190px at ${pose.spotlightX.toFixed(1)}% ${pose.spotlightY.toFixed(1)}%, rgba(255, 240, 195, 0.38), transparent 72%)`;
      }
    });
  }, []);

  // Imperative continuous warm halo driven directly by visualProgress (zero React re-renders!)
  useEffect(() => {
    if (!subscribeVisualProgress) return;
    return subscribeVisualProgress((p) => {
      if (haloRef.current) {
        const op = 0.16 + p * 0.56;
        haloRef.current.style.opacity = op.toFixed(3);
      }
    });
  }, [subscribeVisualProgress]);

  const handleBoxPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    tiltCtrlRef.current?.setPointerLocal(nx, ny, true);
  }, []);

  const handleBoxPointerLeave = useCallback(() => {
    tiltCtrlRef.current?.setPointerLocal(0, 0, false);
    onPointerLeave();
  }, [onPointerLeave]);

  const handleCloseAll = useCallback(() => {
    productViewerCoordinator.release('hero');
    setViewMode('strip');
    onClose();
  }, [onClose]);

  const handleToggle3D = useCallback(() => {
    setViewMode((prev) => {
      if (prev === '3d') {
        productViewerCoordinator.release('hero');
        return 'strip';
      }
      productViewerCoordinator.claim('hero');
      return '3d';
    });
  }, []);

  const handleWebGLError = useCallback(() => {
    productViewerCoordinator.release('hero');
    setWebglFailed(true);
    setViewMode('strip');
  }, []);

  const inspectedItem = specialties.find((s) => s.id === unboxing.inspectedItemId) ?? specialties[0];
  const show3D = viewMode === '3d' && enable3DModel && !webglFailed;
  const shouldLoadStrip =
    unboxing.isHovered ||
    unboxing.state !== 'Closed' ||
    unboxing.openProgress > 0.001 ||
    isOpen;

  // Primary button label reflects honest hover-open -> click-to-lock semantics!
  const primaryButtonLabel = unboxing.isLockedOpen
    ? 'Đóng hộp quà'
    : isOpen
      ? 'Giữ mở hộp quà'
      : 'Khám phá bên trong hộp quà';

  return (
    <div
      className="relative mx-auto flex w-full flex-col items-center"
      data-unboxing-state={unboxing.state}
      data-unboxing-locked={unboxing.isLockedOpen ? 'true' : 'false'}
      onPointerEnter={onPointerEnter}
      onPointerLeave={handleBoxPointerLeave}
      onFocus={() => onFocusChange(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          onFocusChange(false);
        }
      }}
    >
      {/* Gift Box + Low Wide Grounded Bronze Drum Pedestal Stage (Base strictly anchored!) */}
      <div className={`relative w-full ${pedestal ? 'max-w-[258px] sm:max-w-[272px] lg:max-w-[260px] xl:max-w-[294px]' : 'max-w-[430px]'}`}>
        <div className="relative w-full">
          {pedestal && (
            <div className="pointer-events-auto absolute left-1/2 top-[67%] z-[12] w-[142%] -translate-x-1/2">
              {pedestal}
            </div>
          )}

          {/* Stationary Seated Gift Box Wrapper (never floats off bronze pedestal!) */}
          <div className="relative z-20 w-full lx-float-paused">
            {/* Warm Interior Reveal Halo when Hover-Armed / Opening / Opened */}
            <div
              ref={haloRef}
              className="pointer-events-none absolute -inset-6 rounded-full transition-opacity duration-300"
              style={{
                opacity: isOpen ? 0.72 : unboxing.isHovered ? 0.42 : 0.16,
                background:
                  'radial-gradient(circle at 50% 50%, rgba(255, 224, 152, 0.46) 0%, rgba(233, 184, 77, 0.14) 46%, transparent 72%)',
              }}
            />

            {/* Interactive Tilt & Click-to-Lock / Open Stage */}
            <div
              ref={tiltWrapperRef}
              data-gift-stage-interactive="true"
              onPointerMove={handleBoxPointerMove}
              className="relative aspect-square w-full cursor-pointer select-none will-change-transform"
              onClick={onToggleOpen}
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              aria-label={`Hộp quà ${edition.name} (${edition.itemCount} đặc sản). ${primaryButtonLabel}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggleOpen();
                }
              }}
            >
              {show3D ? (
                <div className="relative h-full w-full">
                  <Suspense
                    fallback={
                      <ContinuousUnboxStripView
                        closedSrc={edition.imageStudioClosed}
                        openedSrc={edition.imageOpened}
                        stripSrc={edition.unboxStrip}
                        alt={`Mô hình minh họa thiết kế hộp quà ${edition.name}`}
                        progress={unboxing.openProgress}
                        shouldLoadStrip={true}
                        subscribeVisualProgress={subscribeVisualProgress}
                      />
                    }
                  >
                    <GiftBox3DCanvas
                      editionId={edition.id}
                      openProgress={unboxing.openProgress}
                      subscribeVisualProgress={subscribeVisualProgress}
                      tiltRef={tiltPoseRef}
                      isMotionActive={isMotionActive}
                      selectedSpecialtyId={inspectedItem?.id ?? null}
                      onSelectSpecialty={(id) => onInspectItem(id)}
                      onError={handleWebGLError}
                    />
                  </Suspense>
                </div>
              ) : (
                <ContinuousUnboxStripView
                  closedSrc={edition.imageStudioClosed}
                  openedSrc={edition.imageOpened}
                  stripSrc={edition.unboxStrip}
                  alt={`Mô hình minh họa thiết kế hộp quà Tết ${edition.name} gồm ${edition.itemCount} đặc sản`}
                  progress={unboxing.openProgress}
                  shouldLoadStrip={shouldLoadStrip}
                  subscribeVisualProgress={subscribeVisualProgress}
                />
              )}

              {/* Subtle Metallic Cursor Spotlight */}
              <div
                ref={spotlightRef}
                className="pointer-events-none absolute inset-4 rounded-2xl mix-blend-screen transition-opacity duration-300"
                style={{ opacity: 0 }}
              />
            </div>
          </div>
        </div>
        {pedestal && <div className="pointer-events-none w-full pt-[52%]" aria-hidden="true" />}
      </div>

      {/* Action Controls cleanly BELOW Bronze Drum Pedestal (Touch Target >= 44px, zero relief overlap) */}
      <div className="relative z-30 mt-3 flex flex-wrap items-center justify-center gap-2" data-gift-controls="true">
        <button
          type="button"
          data-gift-toggle-btn="true"
          aria-expanded={isOpen}
          onClick={onToggleOpen}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E9B84D]/65 bg-[#3D0609]/95 px-4 py-2 text-xs font-semibold tracking-wide text-[#FFE4A0] shadow-[0_10px_28px_rgba(14,2,3,0.75)] transition hover:border-[#FFE4A0] hover:bg-[#6B0C11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
        >
          <HeritageIcon.UnboxSparkle size={15} />
          <span>{primaryButtonLabel}</span>
        </button>

        {isOpen && !unboxing.isLockedOpen && (
          <button
            type="button"
            onClick={handleCloseAll}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#E9B84D]/45 bg-[#2B0406]/92 px-3.5 py-2 text-xs font-medium text-[#FFF1D6]/90 hover:border-[#FFE4A0]"
          >
            <HeritageIcon.CloseOrnate size={13} />
            <span>Đóng</span>
          </button>
        )}

        {enable3DModel && !webglFailed && (
          <button
            type="button"
            data-gift-3d-toggle="true"
            onClick={handleToggle3D}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium shadow-[0_8px_22px_rgba(14,2,3,0.65)] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0] ${
              show3D
                ? 'border-[#FFE4A0] bg-[#E9B84D] text-[#350507]'
                : 'border-[#E9B84D]/40 bg-[#2B0406]/92 text-[#FFF1D6]/90 hover:border-[#E9B84D]/80 hover:text-[#FFE4A0]'
            }`}
            aria-pressed={show3D}
          >
            <HeritageIcon.Cube3D size={15} />
            <span>{show3D ? 'Xem chế độ mượt' : 'Xem mô hình 3D'}</span>
          </button>
        )}
      </div>

      {/* Compact Non-Obscuring Inspection Drawer:
          Positioned strictly BESIDE the opened box on desktop (0% box coverage, 0.0px H1/CTA shift!) */}
      {isOpen && (
        <div
          data-unboxing-inspection-tray="true"
          className={`mat-lacquer-surface z-40 mt-3 w-full max-w-[420px] rounded-2xl border border-[#E9B84D]/40 p-3.5 text-left shadow-[0_20px_42px_rgba(12,2,3,0.85)] ${
            pedestal
              ? 'relative lg:absolute lg:left-[calc(50%+134px)] lg:top-[-24px] lg:mt-0 lg:w-[214px] xl:left-[calc(50%+158px)] xl:w-[282px]'
              : 'relative'
          }`}
          role="region"
          aria-label={`Danh sách ${specialties.length} đặc sản bên trong ${edition.name}`}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#E9B84D]">
                {edition.name} · {specialties.length} món
              </p>
              <p className="text-[10.5px] text-[#FFF1D6]/75">Mô hình minh họa thiết kế</p>
            </div>
            <button
              type="button"
              onClick={handleCloseAll}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E9B84D]/40 text-[#FFE4A0] transition hover:bg-[#780C10]"
              aria-label="Đóng bảng khám phá hộp quà"
            >
              <HeritageIcon.CloseOrnate size={14} />
            </button>
          </div>

          <div className="grid max-h-[162px] grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2 lg:grid-cols-1">
            {specialties.map((item) => {
              const selected = inspectedItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-hero-specialty={item.id}
                  onMouseEnter={() => onInspectItem(item.id)}
                  onFocus={() => onInspectItem(item.id)}
                  onClick={() => onInspectItem(item.id)}
                  className={`flex min-h-[40px] items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition ${
                    selected
                      ? 'border-[#FFE4A0] bg-[#780C10]/92 text-[#FFF1D6]'
                      : 'border-[#E9B84D]/22 bg-[#2B0406]/82 text-[#FFF1D6]/85 hover:border-[#E9B84D]/55'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#FFE4A0]/70"
                    style={{ backgroundColor: item.vesselColor }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11.5px] font-semibold leading-tight text-[#FFF1D6]">
                      {item.name}
                    </span>
                    <span className="block truncate text-[10px] text-[#FFE4A0]/75">{item.origin}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {inspectedItem && (
            <div className="mt-2 rounded-xl border border-[#E9B84D]/26 bg-[#240305]/92 p-2.5">
              <div className="flex items-center justify-between gap-1.5">
                <p className="truncate text-[11.5px] font-semibold text-[#FFE4A0]">{inspectedItem.name}</p>
                <span className="shrink-0 rounded-full bg-[#176C60]/55 px-2 py-0.5 text-[9.5px] font-medium text-[#FFF1D6]">
                  {inspectedItem.weight}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#FFF1D6]/85">
                {inspectedItem.tastingStory}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#FFE4A0]/80">{edition.formattedPrice}</span>
                <button
                  type="button"
                  data-hero-tray-order-btn="true"
                  onClick={onOrderEdition}
                  className="font-semibold text-[#FFE4A0] underline decoration-[#E9B84D]/60 underline-offset-4 hover:text-[#FFF1D6]"
                >
                  Đặt hộp này
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
