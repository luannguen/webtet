import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ProductTiltController, seasonalEngine } from '@animation/index';
import { HeritageIcon } from '@asset/icons/icons';
import type { GiftEditionDTO, RegionalSpecialtyDTO } from '@/services/types';
import type { UnboxingSnapshot } from '@animation/index';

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
 * LX-V2-06A + LX-V2-06 Conflict-Free Gift Box Unboxing & 2.5D/3D Interactive Showcase.
 * - Uses canonical per-edition Blender 5.3 GLB & edition-specific opened render (6/8/10/12 items).
 * - Two-way specialty inspection sync (click/hover 3D vessels <-> HTML specialty grid).
 * - Strict wrapper hierarchy: FloatingWrapper -> TiltWrapper -> UnboxingStage (zero transform conflict).
 * - Honest visual labeling ("Mô hình 3D minh họa thiết kế" / "Xem hình minh họa") and non-blank fallback.
 */
export const InteractiveGiftShowcase: React.FC<InteractiveGiftShowcaseProps> = ({
  edition,
  specialties,
  unboxing,
  isOpen,
  isMotionActive,
  enable3DModel,
  pedestal,
  onPointerEnter,
  onPointerLeave,
  onToggleOpen,
  onClose,
  onInspectItem,
  onFocusChange,
  onOrderEdition,
}) => {
  const [viewMode, setViewMode] = useState<'art' | '3d'>('art');
  const [webglFailed, setWebglFailed] = useState(false);
  const [tiltState, setTiltState] = useState({ x: 0, y: 0 });
  const tiltCtrlRef = useRef<ProductTiltController | null>(null);
  if (!tiltCtrlRef.current) tiltCtrlRef.current = new ProductTiltController();

  const tiltWrapperRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  useEffect(() => {
    const ctrl = tiltCtrlRef.current!;
    return seasonalEngine.subscribeFrame((ctx) => {
      const dampened = isOpenRef.current || ctx.isReducedMotion || !ctx.viewport.hasFinePointer;
      const pose = ctrl.step(ctx.dtSec || 0.016, dampened);
      if (tiltWrapperRef.current) {
        tiltWrapperRef.current.style.transform = `perspective(1150px) rotateX(${pose.rotateXDeg.toFixed(2)}deg) rotateY(${pose.rotateYDeg.toFixed(2)}deg) scale3d(${pose.scale.toFixed(3)}, ${pose.scale.toFixed(3)}, 1)`;
      }
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = String(pose.spotlightOpacity);
        spotlightRef.current.style.background = `radial-gradient(circle 190px at ${pose.spotlightX.toFixed(1)}% ${pose.spotlightY.toFixed(1)}%, rgba(255, 240, 195, 0.44), transparent 72%)`;
      }
      if (viewMode === '3d') {
        setTiltState((prev) =>
          Math.abs(prev.x - pose.rotateXDeg) > 0.3 || Math.abs(prev.y - pose.rotateYDeg) > 0.3
            ? { x: pose.rotateXDeg, y: pose.rotateYDeg }
            : prev,
        );
      }
    });
  }, [viewMode]);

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
    setViewMode('art');
    onClose();
  }, [onClose]);

  const handleToggleAndSync = useCallback(() => {
    if (isOpen) {
      onClose();
    } else {
      onToggleOpen();
    }
  }, [isOpen, onClose, onToggleOpen]);

  const handleWebGLError = useCallback(() => {
    setWebglFailed(true);
    setViewMode('art');
  }, []);

  const inspectedItem = specialties.find((s) => s.id === unboxing.inspectedItemId) ?? specialties[0];
  const show3D = viewMode === '3d' && enable3DModel && !webglFailed;

  return (
    <div
      className="relative mx-auto flex w-full flex-col items-center"
      onPointerEnter={onPointerEnter}
      onPointerLeave={handleBoxPointerLeave}
      onFocus={() => onFocusChange(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          onFocusChange(false);
        }
      }}
    >
      {/* Gift Box + Low Wide Grounded Bronze Drum Pedestal Stage (Concept 16 balanced scale, locked pedestal) */}
      <div className={`relative w-full ${pedestal ? 'max-w-[248px] sm:max-w-[266px] lg:max-w-[274px]' : 'max-w-[430px]'}`}>
        <div className="relative w-full">
          {pedestal && (
            <div className="pointer-events-auto absolute left-1/2 top-[67%] z-[12] w-[148%] -translate-x-1/2">
              {pedestal}
            </div>
          )}

          {/* Gift Box Wrapper (seated stationary on bronze pedestal when provided; pauses when open) */}
          <div
            className={`relative z-20 w-full ${
              pedestal ? 'lx-float-paused' : isMotionActive && !isOpen ? 'lx-float-idle' : 'lx-float-paused'
            }`}
          >
            {/* Warm Interior Reveal Halo when Opening/Opened (restrained, zero washout) */}
            <div
              className="pointer-events-none absolute -inset-6 rounded-full transition-opacity duration-500"
              style={{
                opacity: isOpen ? 0.72 : unboxing.isHovered ? 0.42 : 0.18,
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255, 224, 152, 0.46) 0%, rgba(233, 184, 77, 0.14) 46%, transparent 72%)',
              }}
            />

            {/* Tilt Wrapper */}
            <div
              ref={tiltWrapperRef}
              onPointerMove={handleBoxPointerMove}
              className="relative aspect-[1.04/1] w-full cursor-pointer select-none will-change-transform"
              onClick={handleToggleAndSync}
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              aria-label={`Hộp quà ${edition.name} (${edition.itemCount} đặc sản). Nhấn để ${isOpen ? 'đóng' : 'khám phá bên trong'} hộp quà`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleToggleAndSync();
                }
              }}
            >
              {show3D ? (
                <div className="relative h-full w-full">
                  <Suspense
                    fallback={
                      <img
                        src={isOpen ? edition.imageOpened : edition.imageClosed}
                        alt={`Hình minh họa hộp quà ${edition.name}`}
                        className="h-full w-full object-contain"
                      />
                    }
                  >
                    <GiftBox3DCanvas
                      editionId={edition.id}
                      openProgress={unboxing.openProgress}
                      tiltXDeg={tiltState.x}
                      tiltYDeg={tiltState.y}
                      isMotionActive={isMotionActive}
                      selectedSpecialtyId={inspectedItem?.id ?? null}
                      onSelectSpecialty={(id) => onInspectItem(id)}
                      onError={handleWebGLError}
                    />
                  </Suspense>
                </div>
              ) : (
                <div className="relative h-full w-full">
                  <img
                    src={edition.imageClosed}
                    alt={`Hình minh họa hộp quà Tết ${edition.name} khi đóng`}
                    className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_24px_38px_rgba(20,2,4,0.72)] transition-all duration-700"
                    style={{
                      opacity: isOpen ? 0 : 1,
                      transform: isOpen ? 'scale(0.96) translateY(8px)' : 'scale(1)',
                      transitionTimingFunction: 'var(--lx-ease-out-expo)',
                    }}
                    draggable={false}
                  />
                  <img
                    src={edition.imageOpened}
                    alt={`Hình minh họa thiết kế hộp quà ${edition.name} khi mở nắp gồm ${edition.itemCount} đặc sản`}
                    className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_28px_46px_rgba(233,184,77,0.30)] transition-all duration-700"
                    style={{
                      opacity: isOpen ? 1 : 0,
                      transform: isOpen
                        ? pedestal
                          ? 'scale(1.03) translateY(8px)'
                          : 'scale(1.03) translateY(-4px)'
                        : 'scale(0.94) translateY(10px)',
                      transitionTimingFunction: 'var(--lx-ease-out-expo)',
                    }}
                    draggable={false}
                  />
                </div>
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
        {pedestal && <div className="pointer-events-none w-full pt-[56%]" aria-hidden="true" />}
      </div>

      {/* Action Controls cleanly BELOW Bronze Drum Pedestal (Touch Target >= 44px, zero relief overlap) */}
      <div className="relative z-30 mt-3.5 flex flex-wrap items-center justify-center gap-2.5" data-gift-controls="true">
        <button
          type="button"
          onClick={handleToggleAndSync}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E9B84D]/65 bg-[#3D0609]/95 px-4 py-2 text-xs font-semibold tracking-wide text-[#FFE4A0] shadow-[0_10px_28px_rgba(14,2,3,0.75)] transition hover:border-[#FFE4A0] hover:bg-[#6B0C11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
        >
          <HeritageIcon.UnboxSparkle size={15} />
          <span>{isOpen ? 'Đóng hộp quà' : 'Khám phá bên trong hộp quà'}</span>
        </button>

        {enable3DModel && !webglFailed && (
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'art' ? '3d' : 'art'))}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium shadow-[0_8px_22px_rgba(14,2,3,0.65)] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0] ${
              show3D
                ? 'border-[#FFE4A0] bg-[#E9B84D] text-[#350507]'
                : 'border-[#E9B84D]/40 bg-[#2B0406]/92 text-[#FFF1D6]/90 hover:border-[#E9B84D]/80 hover:text-[#FFE4A0]'
            }`}
            aria-pressed={show3D}
          >
            <HeritageIcon.Cube3D size={15} />
            <span>{show3D ? 'Xem hình minh họa' : 'Xem mô hình 3D'}</span>
          </button>
        )}
      </div>

      {/* Opened Box Interior Product Reveal & Full Edition Inspection Tray:
          On Desktop with pedestal, anchored as a non-reflow overlay panel so Hero H1/CTA/Pedestal shift === 0px! */}
      {isOpen && (
        <div
          data-unboxing-inspection-tray="true"
          className={`mat-lacquer-surface z-40 mt-3 w-full max-w-[456px] rounded-2xl p-4 text-left shadow-[0_24px_48px_rgba(12,2,3,0.82)] ${
            pedestal
              ? 'relative lg:absolute lg:bottom-[58px] lg:left-1/2 lg:mt-0 lg:-translate-x-1/2'
              : 'relative'
          }`}
          role="region"
          aria-label={`Danh sách ${specialties.length} đặc sản bên trong ${edition.name}`}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E9B84D]">
                Bên trong hộp {edition.name}
              </p>
              <p className="text-xs text-[#FFF1D6]/78">
                Đủ {specialties.length} đặc sản tuyển chọn · Mô hình minh họa thiết kế
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseAll}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E9B84D]/40 text-[#FFE4A0] transition hover:bg-[#780C10]"
              aria-label="Đóng bảng khám phá hộp quà"
            >
              <HeritageIcon.CloseOrnate size={15} />
            </button>
          </div>

          <div className="grid max-h-[210px] grid-cols-2 gap-2 overflow-y-auto pr-0.5">
            {specialties.map((item, idx) => {
              const selected = inspectedItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => onInspectItem(item.id)}
                  onFocus={() => onInspectItem(item.id)}
                  onClick={() => onInspectItem(item.id)}
                  style={{ animationDelay: `${Math.min(idx, 7) * 55}ms` }}
                  className={`lx-unbox-item flex min-h-[52px] items-start gap-2 rounded-xl border p-2.5 text-left transition ${
                    selected
                      ? 'border-[#FFE4A0] bg-[#780C10]/90 text-[#FFF1D6]'
                      : 'border-[#E9B84D]/22 bg-[#2B0406]/80 text-[#FFF1D6]/85 hover:border-[#E9B84D]/55'
                  }`}
                >
                  <span
                    className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full border border-[#FFE4A0]/70"
                    style={{ backgroundColor: item.vesselColor }}
                  />
                  <span className="min-w-0">
                    <span className="line-clamp-2 block text-xs font-semibold leading-snug text-[#FFF1D6]">
                      {item.name}
                    </span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-[#FFE4A0]/78">
                      {item.origin}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {inspectedItem && (
            <div className="mt-3 rounded-xl border border-[#E9B84D]/28 bg-[#240305]/90 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#FFE4A0]">{inspectedItem.name}</p>
                <span className="shrink-0 rounded-full bg-[#176C60]/45 px-2 py-0.5 text-[10px] font-medium text-[#FFF1D6]">
                  {inspectedItem.regionLabel}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#FFF1D6]/85">{inspectedItem.tastingStory}</p>
              <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#FFE4A0]/80">
                <span>{inspectedItem.weight}</span>
                <button
                  type="button"
                  onClick={onOrderEdition}
                  className="font-semibold text-[#FFE4A0] underline decoration-[#E9B84D]/60 underline-offset-4 hover:text-[#FFF1D6]"
                >
                  Đặt hộp này ({edition.formattedPrice})
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
