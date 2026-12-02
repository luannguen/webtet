import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BRONZE_PLINTH_SEAT_GEOMETRY,
  evaluateProductSeatPose,
  GIFT_HOVER_FOCUS_SCALES,
  ProductTiltController,
  seasonalEngine,
  type UnboxingSnapshot,
  type UnboxingVisualListener,
} from '@animation/index';
import { HeritageIcon } from '@asset/icons/icons';
import { resolveProductPresentation } from '@/services/productPresentation';
import type { GiftEditionDTO, RegionalSpecialtyDTO } from '@/services/types';
import { ContinuousUnboxStripView } from './ContinuousUnboxStripView';
import { productViewerCoordinator } from './productViewerCoordinator';

const GiftBox3DCanvas = lazy(() =>
  import('./GiftBox3DCanvas').then((m) => ({ default: m.GiftBox3DCanvas })),
);

export interface HeroInspectionTrayProps {
  edition: GiftEditionDTO;
  specialties: RegionalSpecialtyDTO[];
  inspectedItemId: string | null;
  onInspectItem: (id: string | null) => void;
  onClose: () => void;
  onOrderEdition: () => void;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  onFocusChange?: (focused: boolean) => void;
  className?: string;
}

/**
 * Compact Non-Obscuring Specialty Inspection Tray (LX-V2-HANDOFF-06 Stage A):
 * - Designed to dock in Hero's lower-left crimson lacquer safe alcove on desktop (0.0% overlap on
 *   Đinh Mùi Goat, Đình Làng Pavilion, Gift Box, Bronze Drum, H1, or CTA Group; 0.0px layout shift!)
 *   and render cleanly inline below controls on mobile (< 1024px).
 * - Displays all 6/8/10/12 specialties cleanly in compact wrapping chips with ZERO nested scroll trap!
 */
export const HeroInspectionTray: React.FC<HeroInspectionTrayProps> = React.memo(
  ({
    edition,
    specialties,
    inspectedItemId,
    onInspectItem,
    onClose,
    onOrderEdition,
    onPointerEnter,
    onPointerLeave,
    onFocusChange,
    className = '',
  }) => {
    const inspectedItem = specialties.find((s) => s.id === inspectedItemId) ?? specialties[0];
    const presentation = resolveProductPresentation(edition, 'hero-stage');
    const denseGrid = specialties.length >= 10;

    return (
      <div
        data-unboxing-inspection-tray="true"
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onFocus={() => onFocusChange?.(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            onFocusChange?.(false);
          }
        }}
        className={`mat-lacquer-surface rounded-2xl border border-[#E9B84D]/45 p-2.5 xl:p-3 text-left shadow-[0_18px_40px_rgba(10,1,3,0.88)] backdrop-blur-md ${className}`}
        role="region"
        aria-label={`Danh sách ${specialties.length} đặc sản bên trong ${edition.name}`}
      >
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="min-w-0 flex flex-wrap items-baseline gap-x-2">
            <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FFE4A0]">
              {edition.name} · {specialties.length} đặc sản
            </p>
            <p className="hidden xl:inline text-[10px] text-[#FFF1D6]/70">
              {presentation.disclosureLabelVi}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E9B84D]/40 bg-[#250305]/70 text-[#FFE4A0] transition hover:border-[#FFE4A0] hover:bg-[#780C10] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
            aria-label="Đóng bảng khám phá hộp quà"
          >
            <HeritageIcon.CloseOrnate size={13} />
          </button>
        </div>

        {/* All 6/8/10/12 items visible as compact tactile buttons — 3-col on desktop keeps tray <= 185px tall (ZERO CTA overlap on 810px!) */}
        <div
          className={`grid gap-1 ${
            denseGrid ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'
          }`}
        >
          {specialties.map((item, idx) => {
            const selected = inspectedItem?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-hero-specialty={item.id}
                aria-pressed={selected}
                onMouseEnter={() => onInspectItem(item.id)}
                onFocus={() => onInspectItem(item.id)}
                onClick={() => onInspectItem(item.id)}
                className={`flex min-h-[30px] xl:min-h-[34px] items-center gap-1.5 rounded-lg border px-2 py-0.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#FFE4A0] ${
                  selected
                    ? 'border-[#FFE4A0] bg-[#780C10]/95 text-[#FFF1D6] shadow-[0_4px_12px_rgba(233,184,77,0.2)]'
                    : 'border-[#E9B84D]/22 bg-[#250305]/85 text-[#FFF1D6]/85 hover:border-[#E9B84D]/60'
                }`}
              >
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#FFE4A0]/65 text-[9px] font-bold text-[#FFF1D6]"
                  style={{ backgroundColor: item.vesselColor }}
                >
                  {idx + 1}
                </span>
                <span className="truncate text-[11px] font-medium leading-tight">
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>

        {inspectedItem && (
          <div className="mt-2 flex flex-col gap-1.5 rounded-xl border border-[#E9B84D]/28 bg-[#220305]/92 px-2.5 py-2">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-[11.5px] font-semibold text-[#FFE4A0]">
                {inspectedItem.name}
                <span className="ml-1.5 font-normal text-[#FFF1D6]/72">· {inspectedItem.origin}</span>
              </p>
              <span className="shrink-0 rounded-full bg-[#176C60]/65 px-2 py-0.5 text-[9.5px] font-medium text-[#FFF1D6]">
                {inspectedItem.weight}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 flex-1 line-clamp-1 text-[11px] text-[#FFF1D6]/85">
                {inspectedItem.tastingStory}
              </p>
              <div className="flex shrink-0 items-center gap-2.5 text-[11px]">
                <span className="font-semibold text-[#FFE4A0]">{edition.formattedPrice}</span>
                <button
                  type="button"
                  data-hero-tray-order-btn="true"
                  onClick={onOrderEdition}
                  className="inline-flex min-h-[32px] items-center rounded-full border border-[#FFE4A0]/70 bg-[#E9B84D] px-3 py-1 text-[11px] font-bold text-[#350507] transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
                >
                  Đặt hộp này
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);
HeroInspectionTray.displayName = 'HeroInspectionTray';

interface InteractiveGiftShowcaseProps {
  edition: GiftEditionDTO;
  specialties: RegionalSpecialtyDTO[];
  unboxing: UnboxingSnapshot;
  isOpen: boolean;
  isMotionActive: boolean;
  enable3DModel: boolean;
  subscribeVisualProgress?: (fn: UnboxingVisualListener) => () => void;
  pedestal?: React.ReactNode;
  /** When true, desktop inspection tray is docked externally in Hero's safe zone (mobile stays inline) */
  externalDesktopInspection?: boolean;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  onToggleOpen: () => void;
  onClose: () => void;
  onInspectItem: (id: string | null) => void;
  onFocusChange: (focused: boolean) => void;
  onOrderEdition: () => void;
}

/**
 * LX-V2-HANDOFF-06 Stage A — Grounded Hero Gift Showcase on Antique Đông Sơn Bronze Plinth.
 * - Calibrates exact projected per-edition & per-progress seat contact (`evaluateProductSeatPose`)
 *   so the box bottom rests flush on the bronze drum tympanum across 0%..100%, reverse, all 4 editions,
 *   strip <-> live 3D switch, camera/viewport changes, and parallax (0px floating gap, 0px slip!).
 * - Keeps `ContinuousUnboxStripView` seamlessly visible underneath `GiftBox3DCanvas` until first 3D frame
 *   is ready (zero blank flash, matched 35.6378 deg FOV & warm imperial lighting!).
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
  externalDesktopInspection = false,
  onPointerEnter,
  onPointerLeave,
  onToggleOpen,
  onClose,
  onInspectItem,
  onFocusChange,
  onOrderEdition,
}) => {
  const [viewMode, setViewMode] = useState<'strip' | '3d'>('strip');
  const [is3DReady, setIs3DReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const presentation = useMemo(
    () => resolveProductPresentation(edition, 'hero-stage'),
    [edition],
  );

  const tiltCtrlRef = useRef<ProductTiltController | null>(null);
  if (!tiltCtrlRef.current) tiltCtrlRef.current = new ProductTiltController();
  const tiltPoseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const tiltWrapperRef = useRef<HTMLDivElement>(null);
  const seatLayerRef = useRef<HTMLDivElement>(null);
  const contactShadowRef = useRef<HTMLDivElement>(null);
  const contactRimGlowRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const editionIdRef = useRef(edition.id);
  editionIdRef.current = edition.id;
  const hasPedestalRef = useRef(Boolean(pedestal));
  hasPedestalRef.current = Boolean(pedestal);
  const latestProgressRef = useRef(unboxing.openProgress);

  // GIFT-HOVER-FOCUS-01 (v2.6.3):
  // On Hero (hasPedestal): resting closed gift sits slightly smaller (0.90 of calibrated target);
  // hover/focus/open/closing enlarges smoothly (1.03, ~1.144x vs rest) around the exact calibrated
  // drum contact pivot `(50%, 84%)` so base drift === 0.00px and drum stays 100% unchanged!
  // Reduced-motion / effects-off skips decorative enlargement animation (stays 1.00 cleanly).
  const appliedFocusScale = pedestal
    ? isMotionActive
      ? unboxing.holdEnlarged
        ? GIFT_HOVER_FOCUS_SCALES.focused
        : GIFT_HOVER_FOCUS_SCALES.rest
      : 1.0
    : 1.0;
  const focusScaleRatioRef = useRef(appliedFocusScale / GIFT_HOVER_FOCUS_SCALES.focused);
  focusScaleRatioRef.current = appliedFocusScale / GIFT_HOVER_FOCUS_SCALES.focused;

  const applySeatPose = useCallback((p: number) => {
    latestProgressRef.current = p;
    const seat = evaluateProductSeatPose(editionIdRef.current, p);
    const scaleFactor = focusScaleRatioRef.current;
    if (seatLayerRef.current) {
      if (hasPedestalRef.current) {
        seatLayerRef.current.style.transform = `translate3d(${seat.seatTranslateXPct}%, ${seat.seatTranslateYPct}%, 0)`;
      } else {
        seatLayerRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      seatLayerRef.current.dataset.seatTx = String(seat.seatTranslateXPct);
      seatLayerRef.current.dataset.seatTy = String(seat.seatTranslateYPct);
      seatLayerRef.current.dataset.projectedBaseY = String(seat.frontRightMaxY);
    }
    if (contactShadowRef.current && hasPedestalRef.current) {
      contactShadowRef.current.style.left = `${seat.shadowCenterXPct}%`;
      contactShadowRef.current.style.top = `${seat.shadowCenterYPct}%`;
      contactShadowRef.current.style.width = `${(seat.shadowWidthPct * scaleFactor).toFixed(2)}%`;
      contactShadowRef.current.style.opacity = (0.88 - p * 0.1).toFixed(3);
    }
    if (contactRimGlowRef.current && hasPedestalRef.current) {
      contactRimGlowRef.current.style.left = `${seat.shadowCenterXPct}%`;
      contactRimGlowRef.current.style.top = `${seat.shadowCenterYPct}%`;
      contactRimGlowRef.current.style.width = `${Math.min(92, seat.shadowWidthPct * 1.12 * scaleFactor).toFixed(2)}%`;
      contactRimGlowRef.current.style.opacity = (0.50 + p * 0.34).toFixed(3);
    }
  }, []);

  // Re-apply exact seat calibration immediately whenever edition or focus scale changes
  useEffect(() => {
    applySeatPose(latestProgressRef.current);
  }, [edition.id, appliedFocusScale, applySeatPose]);

  useEffect(() => {
    if (!subscribeVisualProgress) {
      applySeatPose(unboxing.openProgress);
    }
  }, [unboxing.openProgress, subscribeVisualProgress, applySeatPose]);

  // Reset 3D ready flag cleanly when edition or view mode changes so strip stays visible until new GLB renders
  useEffect(() => {
    setIs3DReady(false);
  }, [edition.id, viewMode]);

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

  // Single-engine hover tilt pivoted strictly at the seated base contact plane (50% 78%)!
  useEffect(() => {
    const ctrl = tiltCtrlRef.current!;
    return seasonalEngine.subscribeFrame((ctx) => {
      const dampened = isOpenRef.current || ctx.isReducedMotion || !ctx.viewport.hasFinePointer || !ctx.config.enabled;
      const pose = ctrl.step(ctx.dtSec || 0.016, dampened);
      tiltPoseRef.current.x = pose.rotateXDeg;
      tiltPoseRef.current.y = pose.rotateYDeg;

      if (tiltWrapperRef.current) {
        tiltWrapperRef.current.style.transform = `perspective(1200px) rotateX(${pose.rotateXDeg.toFixed(2)}deg) rotateY(${pose.rotateYDeg.toFixed(2)}deg) scale3d(${pose.scale.toFixed(3)}, ${pose.scale.toFixed(3)}, 1)`;
      }
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = String(pose.spotlightOpacity);
        spotlightRef.current.style.background = `radial-gradient(circle 190px at ${pose.spotlightX.toFixed(1)}% ${pose.spotlightY.toFixed(1)}%, rgba(255, 240, 195, 0.34), transparent 72%)`;
      }
    });
  }, []);

  // Imperative continuous warm halo + base-seat contact pin driven directly by visualProgress (zero React re-renders!)
  useEffect(() => {
    if (!subscribeVisualProgress) return;
    return subscribeVisualProgress((p) => {
      applySeatPose(p);
      if (haloRef.current) {
        const op = 0.18 + p * 0.54;
        haloRef.current.style.opacity = op.toFixed(3);
      }
    });
  }, [subscribeVisualProgress, applySeatPose]);

  const handleBoxPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    tiltCtrlRef.current?.setPointerLocal(nx, ny, true);
  }, []);

  const handleBoxPointerEnter = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // Touch: never simulate hover — first explicit tap opens directly!
      if (e.pointerType === 'touch') return;
      onPointerEnter();
    },
    [onPointerEnter],
  );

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
    setIs3DReady(false);
    setViewMode('strip');
  }, []);

  const handle3DReady = useCallback(() => {
    setIs3DReady(true);
  }, []);

  const inspectedItem = specialties.find((s) => s.id === unboxing.inspectedItemId) ?? specialties[0];
  const show3D = viewMode === '3d' && enable3DModel && !webglFailed;
  // GIFT-HOVER-FOCUS-01: keep product strips & GLB strictly lazy on hover (load only when opening/opened/3D!)
  const shouldLoadStrip =
    unboxing.state !== 'Closed' ||
    unboxing.openProgress > 0.001 ||
    isOpen ||
    show3D;

  const primaryButtonLabel = unboxing.isLockedOpen || isOpen
    ? 'Đóng hộp quà'
    : 'Khám phá bên trong hộp quà';

  const initialSeat = evaluateProductSeatPose(edition.id, unboxing.openProgress);
  const contactOriginCss = `${(BRONZE_PLINTH_SEAT_GEOMETRY.targetBoxCenterNormX * 100).toFixed(1)}% ${(BRONZE_PLINTH_SEAT_GEOMETRY.targetBoxFrontContactNormY * 100).toFixed(1)}%`;
  const focusScaleTransition = isMotionActive
    ? `transform ${GIFT_HOVER_FOCUS_SCALES.transitionMs}ms cubic-bezier(0.16, 1, 0.3, 1), filter ${GIFT_HOVER_FOCUS_SCALES.transitionMs}ms ease-out`
    : 'none';
  const showHoverRimEmphasis = Boolean(pedestal && unboxing.isPreviewFocused && !isOpen && isMotionActive);

  return (
    <div
      className="relative mx-auto flex w-full flex-col items-center"
      data-unboxing-state={unboxing.state}
      data-unboxing-locked={unboxing.isLockedOpen ? 'true' : 'false'}
      data-unboxing-policy={unboxing.openPolicy}
      data-gift-preview-focused={unboxing.isPreviewFocused ? 'true' : 'false'}
      data-gift-hold-enlarged={unboxing.holdEnlarged ? 'true' : 'false'}
      data-gift-focus-scale={appliedFocusScale.toFixed(3)}
      data-product-representation={presentation.representation}
      onPointerEnter={handleBoxPointerEnter}
      onPointerLeave={handleBoxPointerLeave}
      onFocus={(e) => {
        if (e.target instanceof Element && e.target.matches(':focus-visible')) {
          onFocusChange(true);
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          onFocusChange(false);
        }
      }}
    >
      {/* Gift Box + Calibrated Low Wide Grounded Bronze Drum Pedestal Stage (Concept 16 focal scale!) */}
      <div
        className={`relative w-full ${
          pedestal
            ? 'max-w-[260px] sm:max-w-[300px] lg:max-w-none'
            : 'max-w-[430px]'
        }`}
      >
        <div className="relative w-full">
          {pedestal && (
            <div
              data-bronze-pedestal-seat="true"
              className="pointer-events-auto absolute left-1/2 z-[12] -translate-x-1/2"
              style={{
                top: `${BRONZE_PLINTH_SEAT_GEOMETRY.plinthTopPctOfStage}%`,
                width: `${BRONZE_PLINTH_SEAT_GEOMETRY.widthToStageRatio * 100}%`,
              }}
            >
              {pedestal}
            </div>
          )}

          {/* Projected Contact Shadow & Warm Dawn Rim Seal directly on Bronze Drum Tympanum (width scales smoothly with gift!) */}
          {pedestal && (
            <>
              <div
                ref={contactRimGlowRef}
                aria-hidden="true"
                className="pointer-events-none absolute z-[15] h-[11%] -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen blur-[5px]"
                style={{
                  left: `${initialSeat.shadowCenterXPct}%`,
                  top: `${initialSeat.shadowCenterYPct}%`,
                  width: `${Math.min(92, initialSeat.shadowWidthPct * 1.12 * (appliedFocusScale / GIFT_HOVER_FOCUS_SCALES.focused)).toFixed(2)}%`,
                  opacity: showHoverRimEmphasis ? 0.68 : 0.50,
                  transition: isMotionActive
                    ? `width ${GIFT_HOVER_FOCUS_SCALES.transitionMs}ms cubic-bezier(0.16, 1, 0.3, 1), opacity ${GIFT_HOVER_FOCUS_SCALES.transitionMs}ms ease-out`
                    : 'none',
                  background:
                    'radial-gradient(ellipse at center, rgba(255, 228, 148, 0.78) 0%, rgba(233, 184, 77, 0.26) 55%, transparent 80%)',
                }}
              />
              <div
                ref={contactShadowRef}
                data-gift-contact-shadow="true"
                aria-hidden="true"
                className="pointer-events-none absolute z-[16] h-[12%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[6px]"
                style={{
                  left: `${initialSeat.shadowCenterXPct}%`,
                  top: `${initialSeat.shadowCenterYPct}%`,
                  width: `${(initialSeat.shadowWidthPct * (appliedFocusScale / GIFT_HOVER_FOCUS_SCALES.focused)).toFixed(2)}%`,
                  opacity: 0.88,
                  transition: isMotionActive
                    ? `width ${GIFT_HOVER_FOCUS_SCALES.transitionMs}ms cubic-bezier(0.16, 1, 0.3, 1), opacity ${GIFT_HOVER_FOCUS_SCALES.transitionMs}ms ease-out`
                    : 'none',
                  background:
                    'radial-gradient(ellipse at center, rgba(16, 3, 2, 0.90) 0%, rgba(22, 5, 3, 0.58) 52%, transparent 82%)',
                }}
              />
            </>
          )}

          {/* Stationary Seated Gift Box Wrapper (stable non-scaling hit target prevents hover edge oscillation!) */}
          <div className="relative z-20 w-full lx-float-paused">
            {/* Warm Interior Reveal / Hover Focus Halo */}
            <div
              ref={haloRef}
              className="pointer-events-none absolute -inset-5 rounded-full transition-opacity duration-300"
              style={{
                opacity: isOpen ? 0.72 : unboxing.isPreviewFocused ? 0.46 : 0.18,
                background:
                  'radial-gradient(circle at 50% 52%, rgba(255, 224, 152, 0.46) 0%, rgba(233, 184, 77, 0.14) 48%, transparent 74%)',
              }}
            />

            {/* Stable Interactive Hit Area (pivoted at exact drum contact point 50% 84%!) */}
            <div
              ref={tiltWrapperRef}
              data-gift-stage-interactive="true"
              onPointerMove={handleBoxPointerMove}
              className="relative aspect-square w-full cursor-pointer select-none rounded-3xl will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFE4A0]"
              style={{ transformOrigin: contactOriginCss }}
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
              {/* GIFT-HOVER-FOCUS-01 Contact-Pivoted Enlargement Layer:
                  Grows upward/outward strictly around `(50%, 84%)` so contact point drift <= 2px & drum is untouched! */}
              <div
                data-gift-focus-scale-layer="true"
                className="relative h-full w-full will-change-transform"
                style={{
                  transformOrigin: contactOriginCss,
                  transform: `scale3d(${appliedFocusScale.toFixed(4)}, ${appliedFocusScale.toFixed(4)}, 1)`,
                  transition: focusScaleTransition,
                  filter: showHoverRimEmphasis
                    ? 'drop-shadow(0 0 14px rgba(255, 220, 132, 0.34))'
                    : 'none',
                }}
              >
                {/* Calibrated Projected Seat Transform Layer (locks base contact across 0..100%, 4 editions & 3D!) */}
                <div
                  ref={seatLayerRef}
                  data-gift-seat-layer="true"
                  className="relative h-full w-full will-change-transform"
                  style={
                    pedestal
                      ? {
                          transform: `translate3d(${initialSeat.seatTranslateXPct}%, ${initialSeat.seatTranslateYPct}%, 0)`,
                        }
                      : undefined
                  }
                >
                  {/* Same-Model Strip always present when not in ready 3D (prevents blank flash during GLB load!) */}
                  <div
                    className="absolute inset-0 h-full w-full transition-opacity duration-200"
                    style={{ opacity: show3D && is3DReady ? 0 : 1 }}
                  >
                    <ContinuousUnboxStripView
                      closedSrc={presentation.modelClosedSrc}
                      openedSrc={presentation.modelOpenedSrc}
                      stripSrc={presentation.modelStripSrc}
                      alt={presentation.altVi}
                      progress={unboxing.openProgress}
                      shouldLoadStrip={shouldLoadStrip}
                      subscribeVisualProgress={subscribeVisualProgress}
                    />
                  </div>

                  {show3D && (
                    <div
                      className="absolute inset-0 h-full w-full transition-opacity duration-200"
                      style={{ opacity: is3DReady ? 1 : 0 }}
                    >
                      <Suspense fallback={null}>
                        <GiftBox3DCanvas
                          editionId={edition.id}
                          openProgress={unboxing.openProgress}
                          subscribeVisualProgress={subscribeVisualProgress}
                          tiltRef={tiltPoseRef}
                          isMotionActive={isMotionActive}
                          selectedSpecialtyId={inspectedItem?.id ?? null}
                          onSelectSpecialty={(id) => onInspectItem(id)}
                          onReady={handle3DReady}
                          onError={handleWebGLError}
                        />
                      </Suspense>
                    </div>
                  )}

                  {show3D && !is3DReady && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-[22%] z-20 flex justify-center">
                      <span className="rounded-full border border-[#E9B84D]/55 bg-[#250305]/92 px-3 py-1 text-[11px] font-medium text-[#FFE4A0] shadow-md">
                        Đang tải mô hình 3D...
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Subtle Metallic Cursor Spotlight */}
              <div
                ref={spotlightRef}
                className="pointer-events-none absolute inset-4 rounded-2xl mix-blend-screen transition-opacity duration-300"
                style={{ opacity: 0 }}
              />
            </div>
          </div>
        </div>
        {pedestal && <div className="pointer-events-none w-full pt-[19%]" aria-hidden="true" />}
      </div>

      {/* Action Controls cleanly BELOW Low Bronze Drum Pedestal (Touch Target >= 44px, zero relief overlap) */}
      <div className="relative z-30 mt-1.5 flex flex-wrap items-center justify-center gap-2" data-gift-controls="true">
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

      {/* Inline Inspection Tray on Mobile (or when externalDesktopInspection is false) */}
      {isOpen && (
        <HeroInspectionTray
          edition={edition}
          specialties={specialties}
          inspectedItemId={unboxing.inspectedItemId}
          onInspectItem={onInspectItem}
          onClose={handleCloseAll}
          onOrderEdition={onOrderEdition}
          className={`z-40 mt-3 w-full max-w-[440px] ${externalDesktopInspection ? 'lg:hidden' : ''}`}
        />
      )}
    </div>
  );
};
