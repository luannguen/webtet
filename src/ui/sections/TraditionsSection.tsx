import React from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { TET_TRADITIONS } from '@/services/catalogData';
import { HeritageIcon } from '@asset/icons/icons';

/**
 * Chapter 06 — Tết Việt · Phong Tục & Đoàn Viên (§25).
 * Traditional spring tableau framed by subtle apricot/peach blossoms and Đông Sơn motifs.
 */
export const TraditionsSection: React.FC = () => {
  return (
    <section
      id="phong-tuc"
      className="mat-lacquer-red relative overflow-hidden py-20 sm:py-28"
      aria-labelledby="heading-phong-tuc"
    >
      {/* Subtle framed corner blossoms (non-blocking) */}
      <img
        src={ASSET_REGISTRY.blossoms.peachTopLeft}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute -left-10 -top-8 w-44 opacity-50 sm:w-56"
      />
      <img
        src={ASSET_REGISTRY.blossoms.apricotTopRight}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute -right-10 -top-8 w-44 opacity-50 sm:w-56"
      />

      <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center" data-reveal="fade-up">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9B84D]">
            Chương 06 · Tết Việt Và Nếp Nhà Đoàn Viên
          </p>
          <h2
            id="heading-phong-tuc"
            className="mt-3 text-[clamp(2rem,4vw,3.15rem)] font-semibold leading-[1.15] text-[#FFF1D6]"
            style={{ fontFamily: 'var(--lx-font-display)' }}
          >
            Khi món quà là cầu nối ba thế hệ ngày xuân
          </h2>
          <div className="mt-4 flex justify-center">
            <HeritageIcon.LotusDivider size={22} className="text-[#E9B84D]" />
          </div>
        </div>

        {/* 3 Ceremonial Tradition Chapters */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {TET_TRADITIONS.map((item, idx) => (
            <article
              key={item.id}
              data-reveal="fade-up"
              data-reveal-delay={String(idx * 90)}
              className="mat-lacquer-surface flex flex-col justify-between rounded-3xl p-7"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="text-3xl font-semibold text-[#E9B84D]"
                    style={{ fontFamily: 'var(--lx-font-display)' }}
                  >
                    {item.chapter}
                  </span>
                  <span className="rounded-full border border-[#E9B84D]/35 bg-[#240305]/70 px-3 py-1 text-[11px] font-medium text-[#FFE4A0]">
                    {item.motif}
                  </span>
                </div>
                <h3
                  className="mt-4 text-2xl font-semibold text-[#FFF1D6]"
                  style={{ fontFamily: 'var(--lx-font-display)' }}
                >
                  {item.title}
                </h3>
                <p className="mt-1 text-xs font-medium text-[#FFE4A0]/85">{item.subtitle}</p>
                <p className="mt-4 text-sm leading-[1.75] text-[#FFF1D6]/82">{item.description}</p>
              </div>
              <div className="mat-gold-hairline mt-6 opacity-55" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
