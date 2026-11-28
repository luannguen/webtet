import React from 'react';
import { HeritageIcon } from '@asset/icons/icons';
import type { RegionalSpecialtyDTO, VietnamRegion } from '@/services/types';

interface RegionalSpecialtiesSectionProps {
  specialties: RegionalSpecialtyDTO[];
  selectedRegion: VietnamRegion | 'all';
  onSelectRegion: (r: VietnamRegion | 'all') => void;
}

const REGION_TABS: { id: VietnamRegion | 'all'; label: string }[] = [
  { id: 'all', label: 'Cả ba miền (12)' },
  { id: 'bac', label: 'Miền Bắc (4)' },
  { id: 'trung', label: 'Miền Trung (4)' },
  { id: 'nam', label: 'Miền Nam (4)' },
];

/**
 * Chapter 05 — Phong Vị · 12 Đặc Sản Ba Miền (§24).
 * Warm handmade Vietnamese Dó Paper interlude contrasting the deep lacquer sections.
 */
export const RegionalSpecialtiesSection: React.FC<RegionalSpecialtiesSectionProps> = ({
  specialties,
  selectedRegion,
  onSelectRegion,
}) => {
  return (
    <section
      id="phong-vi"
      className="mat-do-paper relative overflow-hidden py-20 sm:py-28"
      aria-labelledby="heading-phong-vi"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end" data-reveal="fade-up">
          <div className="max-w-xl">
            <p className="lx-chapter-eyebrow text-[#780C10]">
              Chương 05 · Phong Vị Ba Miền Việt Nam
            </p>
            <h2
              id="heading-phong-vi"
              className="mt-3 text-[clamp(2rem,4vw,3.15rem)] font-semibold leading-[1.15] text-[#350507]"
              style={{ fontFamily: 'var(--lx-font-display)' }}
            >
              Mười hai thức quà đất Việt hội tụ trên mâm trà Tết
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4C1712] sm:text-base">
              Từ hương sen Tây Hồ và mật ong đá Hà Giang, qua vị bùi sen trắng Huế và hồng treo gió Cầu Đất, đến điều rang củi Bình Phước và mứt dừa non Bến Tre.
            </p>
          </div>

          {/* Region Filter Tabs (Single desktop row, Touch Target >= 44px) */}
          <div
            className="flex flex-wrap gap-2 lg:shrink-0 lg:flex-nowrap"
            role="tablist"
            aria-label="Lọc đặc sản theo vùng miền"
          >
            {REGION_TABS.map((tab) => {
              const active = selectedRegion === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  data-region-tab={tab.id}
                  aria-selected={active}
                  onClick={() => onSelectRegion(tab.id)}
                  className={`min-h-[44px] whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border-[#780C10] bg-[#780C10] text-[#FFE4A0] shadow-md'
                      : 'border-[#B8893B]/50 bg-[#FFF8EB]/88 text-[#350507] hover:border-[#780C10]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Regional Specialties Grid — NO data-reveal on dynamic filtered cards so tab switching never stalls at opacity:0 */}
        {specialties.length === 0 ? (
          <div className="lx-do-folio-card mt-10 rounded-2xl p-8 text-center text-sm text-[#4C1712]">
            Chưa có đặc sản nào trong vùng đã chọn. Vui lòng chọn lại bộ lọc vùng miền.
          </div>
        ) : (
          <div
            className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            data-region-grid={selectedRegion}
          >
            {specialties.map((item) => (
              <article
                key={item.id}
                data-region-card={item.region}
                className="lx-do-folio-card group relative flex flex-col justify-between rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#780C10]/65"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#350507]/8 px-2.5 py-1 text-[11px] font-semibold text-[#780C10]">
                      <span
                        className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
                        style={{ backgroundColor: item.vesselColor }}
                      />
                      {item.regionLabel}
                    </span>
                    <span className="text-[11px] font-medium text-[#7A541A]">{item.craftBadge}</span>
                  </div>

                  <h3
                    className="mt-3 text-xl font-semibold leading-snug text-[#350507]"
                    style={{ fontFamily: 'var(--lx-font-display)' }}
                  >
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-[#780C10]">{item.origin}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4C1712]">{item.shortNote}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#B8893B]/30 pt-3 text-xs text-[#6B3B28]">
                  <span className="font-medium">{item.weight}</span>
                  <HeritageIcon.SpecialtyLeaf size={15} className="text-[#176C60]" />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
