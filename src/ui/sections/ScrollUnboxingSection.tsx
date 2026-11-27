import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { seasonalEngine } from '@animation/index';
import { HeritageIcon } from '@asset/icons/icons';
import type { GiftEditionDTO, RegionalSpecialtyDTO } from '@/services/types';

const GiftBox3DCanvas = lazy(() =>
  import('../scene/GiftBox3DCanvas').then((m) => ({ default: m.GiftBox3DCanvas })),
);

interface ScrollUnboxingSectionProps {
  edition: GiftEditionDTO;
  specialties: RegionalSpecialtyDTO[];
  isMotionActive: boolean;
  onOrderEdition: () => void;
}

const UNBOXING_MILESTONES = [
  { threshold: 0.12, step: '01', label: 'Hộp sơn son đóng kín', desc: 'Quai đồng và nơ lụa giữ trọn hương thơm bên trong.' },
  { threshold: 0.36, step: '02', label: 'Bật khóa mở bản lề', desc: 'Ánh vàng hội tụ khi nắp hộp nâng mở 75 độ.' },
  { threshold: 0.62, step: '03', label: 'Lộ diện khay đặc sản', desc: 'Từng thức trà, mứt và hạt vùng miền xếp đặt cân xứng.' },
  { threshold: 0.84, step: '04', label: 'Thưởng vị và trao lộc', desc: 'Kèm thiệp giấy dó ghi lời chúc riêng cho người thương.' },
] as const;

/**
 * Chapter 04 — Mở Lộc · Scroll-Driven & Interactive 3D Unboxing (§23).
 * Links scroll progress (0..1) directly to real 3D GLB lid-hinge opening & specialty reveal
 * without scroll hijacking. Visitors can also click "Mở ngay" at any moment.
 */
export const ScrollUnboxingSection: React.FC<ScrollUnboxingSectionProps> = ({
  edition,
  specialties,
  isMotionActive,
  onOrderEdition,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [scrollOpen, setScrollOpen] = useState(0.15);
  const [forceOpen, setForceOpen] = useState(false);
  const [use3DStage, setUse3DStage] = useState(true);
  const [selectedItemId, setSelectedItemId] = useState<string>(specialties[0]?.id ?? '');

  useEffect(() => {
    if (specialties.length > 0 && !specialties.some((s) => s.id === selectedItemId)) {
      setSelectedItemId(specialties[0].id);
    }
  }, [specialties, selectedItemId]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    seasonalEngine.scroll.registerScene('unboxing-scene', el, (progress) => {
      // Map middle 0.18..0.72 of section travel smoothly into 0..1 open state
      const normalized = Math.min(1, Math.max(0, (progress - 0.18) / 0.54));
      setScrollOpen(normalized);
    });
    return () => {
      seasonalEngine.scroll.unregisterScene('unboxing-scene');
    };
  }, []);

  const effectiveProgress = forceOpen ? 1 : isMotionActive ? scrollOpen : 1;
  const activeItem = specialties.find((s) => s.id === selectedItemId) ?? specialties[0];

  return (
    <section
      id="ben-trong-hop"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#240305] py-20 sm:py-28"
      aria-labelledby="heading-ben-trong-hop"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end" data-reveal="fade-up">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9B84D]">
              Chương 04 · Mở Lộc Đầu Xuân
            </p>
            <h2
              id="heading-ben-trong-hop"
              className="mt-3 text-[clamp(2rem,4vw,3.15rem)] font-semibold leading-[1.15] text-[#FFF1D6]"
              style={{ fontFamily: 'var(--lx-font-display)' }}
            >
              Trải nghiệm mở hộp {edition.name}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setForceOpen((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E9B84D]/55 bg-[#46070B] px-4 py-2 text-xs font-semibold text-[#FFE4A0] transition hover:border-[#FFE4A0]"
            >
              <HeritageIcon.UnboxSparkle size={15} />
              <span>{forceOpen ? 'Theo nhịp cuộn trang' : 'Mở hộp ngay lập tức'}</span>
            </button>
            <button
              type="button"
              onClick={() => setUse3DStage((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#E9B84D]/35 bg-[#350507] px-4 py-2 text-xs font-medium text-[#FFF1D6]/85 hover:border-[#E9B84D]"
            >
              <HeritageIcon.Cube3D size={15} />
              <span>{use3DStage ? 'Chuyển sang ảnh thật' : 'Xem mô hình 3D'}</span>
            </button>
          </div>
        </div>

        {/* Main Scroll-Driven Stage */}
        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Live 3D GLB / Photoreal Unboxing Stage + Timeline Progress */}
          <div className="mat-lacquer-surface relative flex flex-col items-center rounded-3xl p-6 sm:p-8 lg:col-span-6">
            <div className="mb-3 flex w-full items-center justify-between text-xs text-[#FFE4A0]/85">
              <span>Độ mở nắp bản lề</span>
              <span className="font-semibold">{Math.round(effectiveProgress * 100)}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1D0305]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B8893B] to-[#FFE4A0] transition-all duration-150"
                style={{ width: `${Math.round(effectiveProgress * 100)}%` }}
              />
            </div>

            <div className="relative mt-4 aspect-[1.08/1] w-full max-w-[420px]">
              {/* Golden interior aura expanding with openProgress */}
              <div
                className="pointer-events-none absolute inset-4 rounded-full"
                style={{
                  opacity: 0.18 + effectiveProgress * 0.65,
                  background:
                    'radial-gradient(circle at 50% 48%, rgba(255, 228, 160, 0.5), rgba(233, 184, 77, 0.14) 52%, transparent 74%)',
                }}
              />

              {use3DStage && isMotionActive ? (
                <Suspense
                  fallback={
                    <img
                      src={effectiveProgress > 0.45 ? edition.imageOpened : edition.imageClosed}
                      alt={`Hộp quà ${edition.name}`}
                      className="h-full w-full object-contain"
                    />
                  }
                >
                  <GiftBox3DCanvas
                    editionId={edition.id}
                    openProgress={effectiveProgress}
                    tiltXDeg={0}
                    tiltYDeg={0}
                    isMotionActive={isMotionActive}
                  />
                </Suspense>
              ) : (
                <div className="relative h-full w-full">
                  <img
                    src={edition.imageClosed}
                    alt={`Hộp quà ${edition.name} khi đóng`}
                    className="absolute inset-0 h-full w-full object-contain transition-opacity duration-500"
                    style={{ opacity: effectiveProgress < 0.45 ? 1 : 0 }}
                  />
                  <img
                    src={edition.imageOpened}
                    alt={`Hộp quà ${edition.name} khi mở nắp`}
                    className="absolute inset-0 h-full w-full object-contain transition-opacity duration-500"
                    style={{ opacity: effectiveProgress >= 0.45 ? 1 : 0 }}
                  />
                </div>
              )}
            </div>

            {/* Interactive slider so user can also scrub open angle manually on any device */}
            <label className="mt-4 flex w-full items-center gap-3 text-xs text-[#FFF1D6]/80">
              <span className="shrink-0">Kéo mở nắp:</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(effectiveProgress * 100)}
                onChange={(e) => {
                  const val = Number(e.target.value) / 100;
                  setForceOpen(val >= 0.99);
                  setScrollOpen(val);
                }}
                aria-label="Điều chỉnh góc mở nắp hộp quà"
                className="h-2 w-full cursor-pointer accent-[#E9B84D]"
              />
            </label>

            {/* 4 Unboxing Milestones */}
            <div className="mt-6 grid w-full grid-cols-2 gap-3">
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

          {/* Right: Real Included Specialties Interactive Inspection List */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            <div className="rounded-2xl border border-[#E9B84D]/25 bg-[#350507]/75 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3
                  className="text-xl font-semibold text-[#FFE4A0]"
                  style={{ fontFamily: 'var(--lx-font-display)' }}
                >
                  Danh mục {specialties.length} đặc sản thật bên trong
                </h3>
                <span className="rounded-full bg-[#176C60]/55 px-3 py-1 text-xs font-medium text-[#FFF1D6]">
                  {edition.formattedPrice}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {specialties.map((item, idx) => {
                  const selected = activeItem?.id === item.id;
                  const revealed = effectiveProgress >= 0.35 || !isMotionActive;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedItemId(item.id)}
                      onMouseEnter={() => setSelectedItemId(item.id)}
                      style={{
                        opacity: revealed ? 1 : 0.72,
                        transform: revealed ? 'translate3d(0,0,0)' : `translate3d(0, ${8 + idx * 2}px, 0)`,
                        transition: 'opacity 420ms ease, transform 480ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                      className={`flex min-h-[56px] items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                        selected
                          ? 'border-[#FFE4A0] bg-[#780C10]/85'
                          : 'border-[#E9B84D]/22 bg-[#250305]/80 hover:border-[#E9B84D]/55'
                      }`}
                    >
                      <span
                        className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#FFE4A0]/60 text-[11px] font-bold text-[#FFF1D6]"
                        style={{ backgroundColor: item.vesselColor }}
                      >
                        {idx + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[#FFF1D6]">
                          {item.name}
                        </span>
                        <span className="block truncate text-xs text-[#FFE4A0]/78">{item.origin}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Item Tasting & Provenance Card */}
            {activeItem && (
              <div className="mat-do-paper rounded-2xl p-6 shadow-[0_18px_36px_rgba(14,2,3,0.45)]">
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
                    Trình bày trực tiếp trong khay nhung của hộp {edition.name}.
                  </p>
                  <button
                    type="button"
                    onClick={onOrderEdition}
                    className="lx-cta-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#780C10] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FFE4A0]"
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
