import React, { useState } from 'react';
import { HeritageIcon } from '@asset/icons/icons';
import type { EditionSlug, GiftEditionDTO, RegionalSpecialtyDTO } from '@/services/types';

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
 * Chapter 03 — Sắc Xuân · Bộ Sưu Tập 4 Sắc Hộp Quà (§22).
 * Interactive theme-shifting spotlight stage + 4-edition selectable cards with closed/opened peek,
 * keyboard navigation, and direct ordering CTA.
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
  const [peekOpened, setPeekOpened] = useState(false);

  return (
    <section
      id="bo-suu-tap"
      className="relative overflow-hidden py-20 transition-colors duration-700 sm:py-28"
      style={{ background: activeEdition.themeBg }}
      aria-labelledby="heading-bo-suu-tap"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end" data-reveal="fade-up">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FFE4A0]">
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
          className="mt-10 grid grid-cols-1 items-center gap-8 rounded-3xl border p-6 sm:p-10 lg:grid-cols-12"
          style={{
            borderColor: activeEdition.themeBorder,
            backgroundColor: 'rgba(24, 3, 5, 0.45)',
          }}
          data-reveal="scale-reveal"
        >
          {/* Active Box Visual with Closed/Opened Crossfade */}
          <div className="relative flex flex-col items-center lg:col-span-6">
            <div
              className="relative aspect-[1.06/1] w-full max-w-[400px] cursor-pointer"
              onMouseEnter={() => setPeekOpened(true)}
              onMouseLeave={() => setPeekOpened(false)}
              onClick={() => setPeekOpened((v) => !v)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPeekOpened((v) => !v);
                }
              }}
              aria-label={`Chuyển ảnh đóng và mở hộp ${activeEdition.name}`}
            >
              <img
                src={activeEdition.imageClosed}
                alt={`Hộp quà ${activeEdition.name}`}
                className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_24px_40px_rgba(12,2,3,0.7)] transition-all duration-500"
                style={{
                  opacity: peekOpened ? 0 : 1,
                  transform: peekOpened ? 'scale(0.96)' : 'scale(1)',
                }}
              />
              <img
                src={activeEdition.imageOpened}
                alt={`Hộp quà ${activeEdition.name} khi mở nắp`}
                className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_28px_46px_rgba(233,184,77,0.3)] transition-all duration-500"
                style={{
                  opacity: peekOpened ? 1 : 0,
                  transform: peekOpened ? 'scale(1.03)' : 'scale(0.94)',
                }}
              />
            </div>
            <button
              type="button"
              onClick={() => setPeekOpened((v) => !v)}
              className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E9B84D]/40 bg-[#250305]/70 px-4 py-2 text-xs font-medium text-[#FFE4A0] hover:border-[#FFE4A0]"
            >
              <HeritageIcon.UnboxSparkle size={14} />
              <span>{peekOpened ? 'Xem dáng hộp khi đóng' : `Xem minh họa mở nắp (${activeEdition.itemCount} món)`}</span>
            </button>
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
                className="lx-cta-primary mat-imperial-gold inline-flex min-h-[48px] items-center gap-2 rounded-xl px-7 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#350507]"
              >
                <HeritageIcon.ShoppingBag size={16} />
                <span>Chọn Hộp Quà Này</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Selectable Edition Cards */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {editions.map((ed, idx) => {
            const selected = ed.id === activeEdition.id;
            return (
              <button
                key={ed.id}
                type="button"
                onClick={() => {
                  onSelectEdition(ed.id);
                  setPeekOpened(false);
                }}
                data-reveal="fade-up"
                data-reveal-delay={String(idx * 80)}
                className={`group flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-300 hover:-translate-y-1.5 ${
                  selected
                    ? 'border-[#FFE4A0] bg-[#350507]/90 shadow-[0_18px_36px_rgba(14,2,3,0.65)]'
                    : 'border-[#E9B84D]/25 bg-[#240305]/65 hover:border-[#E9B84D]/60'
                }`}
                aria-pressed={selected}
              >
                <div className="relative mb-4 aspect-[1.15/1] w-full overflow-hidden rounded-xl bg-[#1D0305]/45 p-3">
                  <img
                    src={ed.imageClosed}
                    alt={`Hộp quà ${ed.name}`}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                  />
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
