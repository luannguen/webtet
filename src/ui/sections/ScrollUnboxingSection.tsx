import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { seasonalEngine } from '@animation/index';
import { HeritageIcon } from '@asset/icons/icons';
import { resolveProductPresentation } from '@/services/productPresentation';
import type { EditionSlug, GiftEditionDTO, RegionalSpecialtyDTO } from '@/services/types';
import { ContinuousUnboxStripView } from '../scene/ContinuousUnboxStripView';
import { productViewerCoordinator } from '../scene/productViewerCoordinator';

const GiftBox3DCanvas = lazy(() =>
  import('../scene/GiftBox3DCanvas').then((m) => ({ default: m.GiftBox3DCanvas })),
);

interface ScrollUnboxingSectionProps {
  editions: GiftEditionDTO[];
  edition: GiftEditionDTO;
  specialties: RegionalSpecialtyDTO[];
  isMotionActive: boolean;
  onSelectEdition: (id: EditionSlug) => void;
  onOrderEdition: () => void;
}

const UNBOXING_MILESTONES = [
  { threshold: 0.12, step: '01', label: 'Hộp đan mây đóng kín', desc: 'Quai đồng đúc, khóa gài và nơ lụa gấm giữ trọn hương vị.' },
  { threshold: 0.36, step: '02', label: 'Mở chốt & bản lề 96 độ', desc: 'Chốt đồng nhả nhẹ, nắp mở liên tục lộ lót gấm vàng kim & mặt dây treo.' },
  { threshold: 0.62, step: '03', label: 'Khay nhung chia ngăn', desc: 'Từng hộp thiếc, lọ thủy tinh, hộp gỗ trầm đặt vừa khít theo phiên bản.' },
  { threshold: 0.84, step: '04', label: 'Thưởng vị và trao lộc', desc: 'Chọn từng món trên mô hình 3D hoặc danh sách để xem nguồn gốc.' },
] as const;

/**
 * LX-V2-UNBOX-01 Chapter 04 — Mở Lộc · Scroll-Driven & Interactive Unboxing (#ben-trong-hop).
 * - ZERO initial Hero GLB download or offscreen WebGL context leak: strictly gated behind
 *   `IntersectionObserver` (`rootMargin: '220px'`) AND `productViewerCoordinator` (at most 1
 *   active product WebGL viewer across the entire app!).
 * - Zero hard 0.45 image swap: non-3D / static / offscreen stage uses `ContinuousUnboxStripView`
 *   (same-model 12-frame Cycles sequence 0%..100%) synced seamlessly to native scroll & manual slider!
 * - Explicit controlMode ownership ('scroll' | 'manual'): manual slider or "Mở hộp ngay lập tức"
 *   remains locked even across scrolling and opening/closing `OrderLetterDialog`.
 */
export const ScrollUnboxingSection: React.FC<ScrollUnboxingSectionProps> = ({
  editions,
  edition,
  specialties,
  isMotionActive,
  onSelectEdition,
  onOrderEdition,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [scrollOpen, setScrollOpen] = useState(0);
  const [manualOpen, setManualOpen] = useState<number | null>(null);
  // Default cleanly to smooth same-model 12-frame strip until user enters viewport on capable WebGL tier OR clicks 3D!
  const [wants3D, setWants3D] = useState(false);
  const [is3DReady, setIs3DReady] = useState(false);
  const [hasUserChosenMode, setHasUserChosenMode] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string>(specialties[0]?.id ?? '');

  const presentation = useMemo(
    () => resolveProductPresentation(edition, 'chapter-04-unboxing'),
    [edition],
  );

  useEffect(() => {
    setIs3DReady(false);
  }, [edition.id, wants3D]);

  useEffect(() => {
    if (specialties.length > 0 && !specialties.some((s) => s.id === selectedItemId)) {
      setSelectedItemId(specialties[0].id);
    }
  }, [specialties, selectedItemId]);

  // Strict lazy viewport observer: NEVER download GLB or create WebGL context while user is on Hero!
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const near = Boolean(entries[0]?.isIntersecting);
        setIsNearViewport(near);
        if (!near) {
          productViewerCoordinator.release('chapter-04');
        }
      },
      { rootMargin: '220px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      productViewerCoordinator.release('chapter-04');
    };
  }, []);

  // Auto-upgrade to live interactive 3D GLB ONLY when scrolled into Chapter 04 on capable hardware WebGL (never SwiftShader/static!)
  useEffect(() => {
    if (!isNearViewport || hasUserChosenMode || webglFailed) return;
    const cfg = seasonalEngine.getConfig();
    const isSoftware = seasonalEngine.isSoftwareRendererDetected();
    if (
      isMotionActive &&
      cfg.enabled &&
      (cfg.quality === 'high' || cfg.quality === 'balanced') &&
      !isSoftware &&
      productViewerCoordinator.getActiveSlot() !== 'hero'
    ) {
      productViewerCoordinator.claim('chapter-04');
      setWants3D(true);
    }
  }, [isNearViewport, hasUserChosenMode, webglFailed, isMotionActive]);

  // Respect single active product WebGL coordinator
  useEffect(() => {
    return productViewerCoordinator.subscribe((slot) => {
      if (slot !== 'chapter-04') {
        setWants3D((prev) => (prev ? false : prev));
      }
    });
  }, []);

  // Reversible native scroll progress
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    seasonalEngine.scroll.registerScene('unboxing-scene', el, (progress) => {
      const normalized = Math.min(1, Math.max(0, (progress - 0.16) / 0.52));
      setScrollOpen(normalized);
    });
    return () => {
      seasonalEngine.scroll.unregisterScene('unboxing-scene');
    };
  }, []);

  const isManual = manualOpen !== null;
  const effectiveProgress = isManual ? manualOpen : isMotionActive ? scrollOpen : 1;
  const activeItem = specialties.find((s) => s.id === selectedItemId) ?? specialties[0];
  const show3D = isNearViewport && wants3D && !webglFailed;

  const handleWebGLError = useCallback(() => {
    productViewerCoordinator.release('chapter-04');
    setWebglFailed(true);
    setWants3D(false);
  }, []);

  const handleToggle3D = useCallback(() => {
    setHasUserChosenMode(true);
    setWants3D((prev) => {
      if (prev) {
        productViewerCoordinator.release('chapter-04');
        return false;
      }
      productViewerCoordinator.claim('chapter-04');
      return true;
    });
  }, []);

  const handleToggleQuickOpen = () => {
    if (isManual) {
      setManualOpen(null);
    } else {
      setManualOpen(1);
    }
  };

  return (
    <section
      id="ben-trong-hop"
      ref={sectionRef}
      data-unbox-control-mode={isManual ? 'manual' : 'scroll'}
      data-unbox-viewer-mode={show3D ? '3d-glb' : 'strip-continuous'}
      className="lx-section-seam relative overflow-hidden bg-[#240305] py-20 sm:py-28"
      aria-labelledby="heading-ben-trong-hop"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end" data-reveal="fade-up">
          <div className="max-w-2xl">
            <p className="lx-chapter-eyebrow text-[#E9B84D]">
              Chương 04 · Mở Lộc Đầu Xuân
            </p>
            <h2
              id="heading-ben-trong-hop"
              className="mt-3 text-[clamp(2rem,4vw,3.15rem)] font-semibold leading-[1.15] text-[#FFF1D6]"
              style={{ fontFamily: 'var(--lx-font-display)' }}
            >
              Trải nghiệm mở hộp {edition.name}
            </h2>
            <p className="mt-2 text-xs text-[#FFE4A0]/78">
              Kích thước tham chiếu {edition.dimensionsCm} · Đủ {specialties.length} đặc sản trong khay nhung · Mô hình minh họa thiết kế 3D
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-ch4-quick-open="true"
              onClick={handleToggleQuickOpen}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E9B84D]/55 bg-[#46070B] px-4 py-2 text-xs font-semibold text-[#FFE4A0] transition hover:border-[#FFE4A0]"
            >
              <HeritageIcon.UnboxSparkle size={15} />
              <span>{isManual ? 'Trả về nhịp cuộn trang' : 'Mở hộp ngay lập tức'}</span>
            </button>
            {!webglFailed && (
              <button
                type="button"
                data-ch4-3d-toggle="true"
                onClick={handleToggle3D}
                aria-pressed={show3D}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition ${
                  show3D
                    ? 'border-[#FFE4A0] bg-[#E9B84D] text-[#350507]'
                    : 'border-[#E9B84D]/35 bg-[#350507] text-[#FFF1D6]/85 hover:border-[#E9B84D]'
                }`}
              >
                <HeritageIcon.Cube3D size={15} />
                <span>{show3D ? 'Xem chuỗi mở mượt' : 'Xem mô hình 3D tương tác'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick 4-Edition Switcher synced with Catalog & Hero */}
        <div className="mt-6 flex flex-wrap items-center gap-2" role="tablist" aria-label="Chọn phiên bản hộp quà để xem bên trong">
          {editions.map((ed) => {
            const active = ed.id === edition.id;
            return (
              <button
                key={ed.id}
                type="button"
                role="tab"
                data-ch4-edition-tab={ed.id}
                aria-selected={active}
                onClick={() => onSelectEdition(ed.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold ${
                  active
                    ? 'border-[#FFE4A0] bg-[#E9B84D] text-[#350507]'
                    : 'border-[#E9B84D]/28 bg-[#350507]/70 text-[#FFF1D6]/90 hover:border-[#E9B84D]/70'
                }`}
              >
                <span>{ed.name}</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-[#350507]/15 text-[#350507]' : 'bg-[#1D0305]/70 text-[#FFE4A0]'}`}>
                  {ed.itemCount} món
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Scroll-Driven & Manual Unboxing Stage */}
        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Same-Model Continuous 12-Frame Strip or Live Interactive 3D GLB Stage */}
          <div className="mat-lacquer-surface relative flex flex-col items-center rounded-3xl border border-[#E9B84D]/32 p-5 sm:p-7 lg:col-span-6">
            <div className="mb-2.5 flex w-full items-center justify-between text-xs text-[#FFE4A0]/88">
              <span>
                Độ mở nắp bản lề{' '}
                <span className="text-[11px] text-[#FFF1D6]/65">
                  ({isManual ? 'đang chỉnh tay' : 'theo cuộn trang'})
                </span>
              </span>
              <span className="font-semibold" data-ch4-progress-pct="true">
                {Math.round(effectiveProgress * 100)}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1D0305]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B8893B] to-[#FFE4A0] transition-all duration-100"
                style={{ width: `${Math.round(effectiveProgress * 100)}%` }}
              />
            </div>

            <div className="relative mt-4 aspect-square w-full max-w-[440px]">
              {/* Engraved Đông Sơn subtle pedestal ring & restrained warm tray glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full border border-dashed border-[#E9B84D]/18"
              />
              <div
                className="pointer-events-none absolute inset-6 rounded-full"
                style={{
                  opacity: 0.16 + effectiveProgress * 0.4,
                  background:
                    'radial-gradient(circle at 50% 52%, rgba(255, 224, 152, 0.36), rgba(233, 184, 77, 0.09) 52%, transparent 74%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[12%] left-1/2 h-[11%] w-[74%] -translate-x-1/2 rounded-full blur-md"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(12, 2, 3, 0.72) 0%, transparent 76%)',
                }}
              />

              {/* Strip stays seamlessly visible until live 3D GLB renders first frame (zero blank flash!) */}
              <div
                className="absolute inset-0 h-full w-full transition-opacity duration-200"
                style={{ opacity: show3D && is3DReady ? 0 : 1 }}
              >
                <ContinuousUnboxStripView
                  closedSrc={presentation.modelClosedSrc}
                  openedSrc={presentation.modelOpenedSrc}
                  stripSrc={presentation.modelStripSrc}
                  alt={presentation.altVi}
                  progress={effectiveProgress}
                  shouldLoadStrip={isNearViewport}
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
                      openProgress={effectiveProgress}
                      isMotionActive={isMotionActive}
                      selectedSpecialtyId={activeItem?.id ?? null}
                      onSelectSpecialty={(id) => setSelectedItemId(id)}
                      onReady={() => setIs3DReady(true)}
                      onError={handleWebGLError}
                    />
                  </Suspense>
                </div>
              )}

              {show3D && !is3DReady && (
                <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center">
                  <span className="rounded-full border border-[#E9B84D]/55 bg-[#250305]/92 px-3 py-1 text-[11px] font-medium text-[#FFE4A0] shadow-md">
                    Đang tải mô hình 3D...
                  </span>
                </div>
              )}
            </div>

            <p className="mt-2 text-center text-[11px] text-[#FFE4A0]/70">
              {show3D
                ? 'Nhấn trực tiếp vào từng hũ/hộp đặc sản trong mô hình 3D hoặc kéo thanh trượt bên dưới.'
                : `Kéo thanh trượt hoặc cuộn trang để mở liên tục nắp bản lề hộp ${edition.name} (${edition.itemCount} món).`}
            </p>

            {/* Manual Slider with explicit manual ownership (never overwritten by scroll or dialog!) */}
            <label className="mt-4 flex w-full items-center gap-3 text-xs text-[#FFF1D6]/85">
              <span className="shrink-0 font-medium">Kéo mở nắp:</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(effectiveProgress * 100)}
                onChange={(e) => {
                  const val = Number(e.target.value) / 100;
                  setManualOpen(val);
                }}
                aria-label="Điều chỉnh góc mở nắp hộp quà thủ công"
                className="h-2.5 w-full cursor-pointer accent-[#E9B84D]"
              />
            </label>

            {/* 4 Unboxing Milestones */}
            <div className="mt-5 grid w-full grid-cols-2 gap-3">
              {UNBOXING_MILESTONES.map((m) => {
                const reached = effectiveProgress >= m.threshold;
                return (
                  <div
                    key={m.step}
                    className={`rounded-xl border p-3 transition-colors ${
                      reached
                        ? 'border-[#E9B84D]/55 bg-[#4B080C]/80'
                        : 'border-[#E9B84D]/15 bg-[#1D0305]/60 opacity-65'
                    }`}
                  >
                    <p className="text-[11px] font-bold tracking-wider text-[#E9B84D]">BƯỚC {m.step}</p>
                    <p className="mt-0.5 text-xs font-semibold text-[#FFF1D6]">{m.label}</p>
                    <p className="mt-1 text-[11px] leading-snug text-[#FFF1D6]/75">{m.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Complete Edition Specialties Interactive List (Full Wrapping, Zero Truncation!) */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            <div className="rounded-2xl border border-[#E9B84D]/25 bg-[#350507]/75 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3
                  className="text-xl font-semibold text-[#FFE4A0]"
                  style={{ fontFamily: 'var(--lx-font-display)' }}
                >
                  Danh mục {specialties.length} đặc sản trong {edition.name}
                </h3>
                <span className="rounded-full bg-[#176C60]/60 px-3 py-1 text-xs font-semibold text-[#FFF1D6]">
                  {edition.formattedPrice}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {specialties.map((item, idx) => {
                  const selected = activeItem?.id === item.id;
                  const revealed = effectiveProgress >= 0.30 || !isMotionActive;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-specialty-item={item.id}
                      onClick={() => setSelectedItemId(item.id)}
                      onMouseEnter={() => setSelectedItemId(item.id)}
                      onFocus={() => setSelectedItemId(item.id)}
                      style={{
                        opacity: revealed ? 1 : 0.78,
                        transform: revealed ? 'translate3d(0,0,0)' : `translate3d(0, ${6 + (idx % 4) * 2}px, 0)`,
                        transition: 'opacity 420ms ease, transform 460ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                      className={`flex min-h-[60px] items-start gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                        selected
                          ? 'border-[#FFE4A0] bg-[#780C10]/90 shadow-[0_6px_18px_rgba(233,184,77,0.18)]'
                          : 'border-[#E9B84D]/22 bg-[#250305]/80 hover:border-[#E9B84D]/55'
                      }`}
                    >
                      <span
                        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#FFE4A0]/60 text-[11px] font-bold text-[#FFF1D6]"
                        style={{ backgroundColor: item.vesselColor }}
                      >
                        {idx + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 block text-[13px] font-semibold leading-snug text-[#FFF1D6]">
                          {item.name}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-[#FFE4A0]/80">
                          {item.origin}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Item Tasting & Provenance Card */}
            {activeItem && (
              <div className="mat-do-paper lx-do-folio-card relative rounded-2xl p-6 shadow-[0_18px_36px_rgba(14,2,3,0.45)] ring-1 ring-inset ring-[#B8893B]/35">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[#780C10] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#FFE4A0]">
                    {activeItem.regionLabel} · {activeItem.craftBadge}
                  </span>
                  <span className="text-xs font-medium text-[#780C10]">{activeItem.weight}</span>
                </div>
                <h4
                  className="mt-3 text-2xl font-semibold text-[#350507]"
                  style={{ fontFamily: 'var(--lx-font-display)' }}
                >
                  {activeItem.name}
                </h4>
                <p className="mt-1 text-xs font-semibold text-[#780C10]">Xuất xứ: {activeItem.origin}</p>
                <p className="mt-3 text-sm leading-relaxed text-[#350507]/88">{activeItem.tastingStory}</p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#B8893B]/35 pt-4">
                  <p className="text-xs text-[#5A1E15]">
                    Trình bày trong khay nhung chia ngăn của hộp {edition.name} ({edition.dimensionsCm}).
                  </p>
                  <button
                    type="button"
                    data-ch4-order-cta="true"
                    onClick={onOrderEdition}
                    className="lx-cta-primary inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E9B84D]/55 bg-[#780C10] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FFE4A0]"
                  >
                    <span>Đặt hộp {edition.name}</span>
                    <HeritageIcon.ArrowHeritage size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
