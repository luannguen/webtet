import React, { useEffect, useState } from 'react';
import { HeritageIcon } from '@asset/icons/icons';
import { resolveProductPresentation } from '@/services/productPresentation';
import type { EditionSlug, GiftEditionDTO, RegionalSpecialtyDTO } from '@/services/types';

type CollectionViewMode = 'model-closed' | 'model-opened' | 'concept-art';

interface CollectionGallerySectionProps {
  editions: GiftEditionDTO[];
  activeEdition: GiftEditionDTO;
  activeSpecialties: RegionalSpecialtyDTO[];
  onSelectEdition: (id: EditionSlug) => void;
  onPrevEdition: () => void;
  onNextEdition: () => void;
  onOrderEdition: (id: EditionSlug) => void;
}

/**
 * Chapter 03 — Sắc Xuân · Bộ Sưu Tập 4 Sắc Hộp Quà (LX-V2-HANDOFF-06).
 * Uses canonical `resolveProductPresentation` so Hero, Collection, Ch.04, Ch.07 & OrderLetterDialog
 * display the exact same hamper identity (`studio-closed` / `opened`), with an explicit labeled tab
 * to inspect the preserved original upright concept illustration (`edition-*.webp`) — ZERO silent
 * crossfade between conflicting designs and ZERO confusing hover-only swap!
 */
export const CollectionGallerySection: React.FC<CollectionGallerySectionProps> = ({
  editions,
  activeEdition,
  activeSpecialties,
  onSelectEdition,
  onPrevEdition,
  onNextEdition,
  onOrderEdition,
}) => {
  const [viewMode, setViewMode] = useState<CollectionViewMode>('model-closed');

  // Always reset cleanly to same-model closed view when edition switches via cards OR prev/next arrows
  useEffect(() => {
    setViewMode('model-closed');
  }, [activeEdition.id]);

  const activePresentation = resolveProductPresentation(
    activeEdition,
    'collection-spotlight',
    viewMode === 'concept-art' ? 'concept-artwork' : 'model-render',
  );
  const displaySrc =
    viewMode === 'model-opened'
      ? activePresentation.modelOpenedSrc
      : viewMode === 'concept-art'
        ? activePresentation.conceptArtworkSrc
        : activePresentation.modelClosedSrc;

  return (
    <section
      id="bo-suu-tap"
      className="lx-section-seam relative overflow-hidden py-20 transition-colors duration-700 sm:py-28"
      style={{ background: activeEdition.themeBg }}
      aria-labelledby="heading-bo-suu-tap"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end" data-reveal="fade-up">
          <div>
            <p className="lx-chapter-eyebrow text-[#FFE4A0]">
              Chương 03 · Sắc Xuân Đinh Mùi 2027
            </p>
            <h2
              id="heading-bo-suu-tap"
              className="mt-3 text-[clamp(2rem,4vw,3.15rem)] font-semibold leading-[1.14] text-[#FFF1D6]"
              style={{ fontFamily: 'var(--lx-font-display)' }}
            >
              Bốn sắc hộp quà, bốn lời chúc đầu năm
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrevEdition}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E9B84D]/45 bg-[#240305]/55 text-[#FFE4A0] transition hover:border-[#FFE4A0] hover:bg-[#46070B]"
              aria-label="Xem sắc hộp trước"
            >
              <HeritageIcon.ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={onNextEdition}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E9B84D]/45 bg-[#240305]/55 text-[#FFE4A0] transition hover:border-[#FFE4A0] hover:bg-[#46070B]"
              aria-label="Xem sắc hộp tiếp theo"
            >
              <HeritageIcon.ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Active Spotlight Stage */}
        <div
          className="relative mt-10 grid grid-cols-1 items-center gap-8 rounded-3xl border p-6 shadow-[0_24px_48px_-20px_rgba(12,2,3,0.75)] sm:p-10 lg:grid-cols-12"
          style={{
            borderColor: activeEdition.themeBorder,
            backgroundColor: 'rgba(24, 3, 5, 0.5)',
          }}
          data-reveal="scale-reveal"
        >
          {/* Ornamental Heritage Corner Hairlines */}
          <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 rounded-tl-lg border-l border-t border-[#E9B84D]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute right-3.5 top-3.5 h-5 w-5 rounded-tr-lg border-r border-t border-[#E9B84D]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3.5 left-3.5 h-5 w-5 rounded-bl-lg border-b border-l border-[#E9B84D]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3.5 right-3.5 h-5 w-5 rounded-br-lg border-b border-r border-[#E9B84D]/45" />
          {/* Active Box Visual — Canonical Same-Model Preview (NO silent upright-to-3D crossfade, NO hover-only swap!) */}
          <div className="relative flex flex-col items-center lg:col-span-6">
            <div className="relative flex aspect-square w-full max-w-[390px] items-center justify-center">
              {/* Warm studio pedestal ambient glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-6 rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse 72% 58% at 50% 62%, rgba(255, 224, 148, 0.24) 0%, rgba(233, 184, 77, 0.06) 54%, transparent 78%)',
                }}
              />
              {/* Grounded contact shadow ellipse under model */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[14%] left-1/2 h-[10%] w-[72%] -translate-x-1/2 rounded-full blur-md"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(12, 2, 3, 0.72) 0%, transparent 76%)',
                }}
              />
              <img
                key={`${activeEdition.id}-${viewMode}`}
                src={displaySrc}
                alt={
                  viewMode === 'model-opened'
                    ? `Mô hình minh họa thiết kế hộp quà ${activeEdition.name} khi mở nắp (${activeEdition.itemCount} đặc sản)`
                    : activePresentation.altVi
                }
                data-collection-preview-mode={viewMode}
                data-product-representation={activePresentation.representation}
                className="relative z-10 h-full w-full object-contain drop-shadow-[0_20px_36px_rgba(12,2,3,0.68)] transition-opacity duration-300"
                draggable={false}
              />
            </div>

            <p className="mt-1 text-[11px] font-medium tracking-wide text-[#FFE4A0]/78">
              {activePresentation.disclosureLabelVi}
            </p>

            {/* Explicit Click / Tap / Keyboard Presentation Switcher */}
            <div
              className="mt-3 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#E9B84D]/35 bg-[#200305]/80 p-1"
              role="group"
              aria-label={`Chọn góc nhìn cho hộp quà ${activeEdition.name}`}
            >
              <button
                type="button"
                aria-pressed={viewMode === 'model-closed'}
                onClick={() => setViewMode('model-closed')}
                className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'model-closed'
                    ? 'bg-[#E9B84D] text-[#350507]'
                    : 'text-[#FFF1D6]/85 hover:text-[#FFE4A0]'
                }`}
              >
                Hộp đóng
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'model-opened'}
                onClick={() => setViewMode('model-opened')}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'model-opened'
                    ? 'bg-[#E9B84D] text-[#350507]'
                    : 'text-[#FFF1D6]/85 hover:text-[#FFE4A0]'
                }`}
              >
                <HeritageIcon.UnboxSparkle size={13} />
                <span>Mở nắp ({activeEdition.itemCount} món)</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'concept-art'}
                onClick={() => setViewMode('concept-art')}
                className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  viewMode === 'concept-art'
                    ? 'bg-[#E9B84D] text-[#350507]'
                    : 'text-[#FFF1D6]/75 hover:text-[#FFE4A0]'
                }`}
              >
                Ý tưởng gốc
              </button>
            </div>
          </div>

          {/* Active Edition Details */}
          <div className="flex flex-col items-start lg:col-span-6">
            <span className="rounded-full border border-[#E9B84D]/45 bg-[#350507]/75 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFE4A0]">
              {activeEdition.materialTag}
            </span>
            <h3
              className="mt-4 text-3xl font-semibold text-[#FFF1D6] sm:text-4xl"
              style={{ fontFamily: 'var(--lx-font-display)' }}
            >
              {activeEdition.name}
            </h3>
            <p className="mt-1.5 text-sm font-medium text-[#FFE4A0]/90">{activeEdition.subtitle}</p>
            <p className="mt-4 text-sm leading-relaxed text-[#FFF1D6]/85 sm:text-base">
              {activeEdition.poeticMeaning}
            </p>

            {/* Included real specialties chips */}
            <div className="mt-6 w-full">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#E9B84D]">
                Gồm {activeEdition.itemCount} đặc sản tuyển chọn ({activeEdition.dimensionsCm})
              </p>
              <div className="flex flex-wrap gap-2">
                {activeSpecialties.map((sp) => (
                  <span
                    key={sp.id}
                    className="rounded-lg border border-[#E9B84D]/25 bg-[#2B0406]/70 px-2.5 py-1 text-xs text-[#FFF1D6]/90"
                  >
                    {sp.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-8 flex w-full flex-wrap items-center justify-between gap-4 border-t border-[#E9B84D]/25 pt-6">
              <div>
                <p className="text-xs text-[#FFF1D6]/70">Giá niêm yết (đã gồm thiệp giấy dó)</p>
                <p
                  className="text-3xl font-bold text-[#FFE4A0]"
                  style={{ fontFamily: 'var(--lx-font-display)' }}
                >
                  {activeEdition.formattedPrice}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOrderEdition(activeEdition.id)}
                data-collection-order-cta="true"
                className="lx-cta-primary mat-imperial-gold inline-flex min-h-[48px] items-center gap-2 rounded-full px-7 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#350507]"
              >
                <HeritageIcon.ShoppingBag size={16} />
                <span>Chọn Hộp Quà Này</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Selectable Edition Cards (Unified Same-Model Presentation matching Hero, Ch.04 & Letter!) */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {editions.map((ed, idx) => {
            const selected = ed.id === activeEdition.id;
            const cardPres = resolveProductPresentation(ed, 'collection-card');
            return (
              <button
                key={ed.id}
                type="button"
                onClick={() => {
                  onSelectEdition(ed.id);
                  setViewMode('model-closed');
                }}
                data-reveal="fade-up"
                data-reveal-delay={String(idx * 80)}
                className={`group flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-300 hover:-translate-y-1.5 ${
                  selected
                    ? 'border-[#FFE4A0] bg-[#350507]/92 shadow-[0_18px_36px_rgba(14,2,3,0.68)] ring-1 ring-[#FFE4A0]/40'
                    : 'border-[#E9B84D]/25 bg-[#240305]/65 hover:border-[#E9B84D]/60'
                }`}
                aria-pressed={selected}
              >
                <div className="relative mb-4 aspect-[1.15/1] w-full overflow-hidden rounded-xl bg-[#1D0305]/58 p-1.5">
                  <img
                    src={cardPres.primarySrc}
                    alt={cardPres.altVi}
                    data-product-representation={cardPres.representation}
                    loading="lazy"
                    className="h-full w-full scale-[1.18] object-contain transition-transform duration-500 group-hover:scale-[1.24]"
                  />
                  {selected && (
                    <span className="absolute left-2.5 top-2.5 rounded-full border border-[#FFE4A0]/70 bg-[#4B080C]/92 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFE4A0]">
                      Đang chọn
                    </span>
                  )}
                  {ed.isSignature && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-[#E9B84D] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#350507]">
                      Biểu trưng
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-medium text-[#E9B84D]">{ed.itemCount} đặc sản ba miền</p>
                <h3
                  className="mt-1 line-clamp-2 text-lg font-semibold text-[#FFF1D6]"
                  style={{ fontFamily: 'var(--lx-font-display)' }}
                >
                  {ed.name}
                </h3>
                <p className="mt-2 text-base font-bold text-[#FFE4A0]">{ed.formattedPrice}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
