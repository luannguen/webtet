import React from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { maskPhoneForDisplay } from '@/services/orderService';
import { resolveProductPresentation } from '@/services/productPresentation';
import { HeritageIcon } from '@asset/icons/icons';
import type {
  EditionSlug,
  GiftEditionDTO,
  OrderConfirmationDTO,
  OrderPricingSummary,
} from '@/services/types';

interface ClosingOrderSectionProps {
  editions: GiftEditionDTO[];
  activeEditionId: EditionSlug;
  quantity: number;
  recentOrders: OrderConfirmationDTO[];
  pricingSummary: OrderPricingSummary;
  onSelectEdition: (id: EditionSlug) => void;
  onOpenPersonalLetter: (editionId: EditionSlug) => void;
  onOpenCorporateLetter: (editionId: EditionSlug) => void;
}

/**
 * Chapter 07 — Trao Lộc Đầu Xuân · Compact Order Letter Invitation & Local Demo Summary (#dat-qua).
 * Old editable bottom-of-page form has been completely removed and replaced by the single
 * lazy-loaded `OrderLetterDialog` opened from every CTA across the site without scroll jumps.
 */
export const ClosingOrderSection: React.FC<ClosingOrderSectionProps> = ({
  editions,
  activeEditionId,
  quantity,
  recentOrders,
  pricingSummary,
  onSelectEdition,
  onOpenPersonalLetter,
  onOpenCorporateLetter,
}) => {
  const activeEdition = editions.find((e) => e.id === activeEditionId) ?? editions[0];
  const presentation = resolveProductPresentation(activeEdition, 'closing-preview');

  return (
    <section
      id="dat-qua"
      className="lx-section-seam relative overflow-hidden bg-[#220305] pb-20 pt-20 sm:pb-28 sm:pt-28"
      aria-labelledby="heading-dat-qua"
    >
      {/* Subtle Bottom Landscape Silhouette */}
      <img
        src={ASSET_REGISTRY.environment.heritageLandscape}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full object-cover object-bottom opacity-40"
      />

      <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center" data-reveal="fade-up">
          <p className="lx-chapter-eyebrow text-[#E9B84D]">
            Chương 07 · Trao Lộc Xuân Đinh Mùi 2027
          </p>
          <h2
            id="heading-dat-qua"
            className="mt-3 text-[clamp(2rem,4vw,3.15rem)] font-semibold leading-[1.15] text-[#FFF1D6]"
            style={{ fontFamily: 'var(--lx-font-display)' }}
          >
            Viết thư đặt quà Lộc Xuân gửi trao người thương
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#FFF1D6]/82 sm:text-base">
            Chọn sắc hộp quà và mở phong thư giấy dó tương tác để ghi lời chúc Xuân Đinh Mùi. Ưu đãi cá nhân 5% từ 5 hộp và doanh nghiệp lên tới 18%.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left: Selected Catalog Edition Visual */}
          <div className="mat-lacquer-surface flex flex-col items-center rounded-3xl p-6 text-center sm:p-8 lg:col-span-5">
            <div className="relative aspect-square w-full max-w-[290px]">
              <div
                className="pointer-events-none absolute inset-4 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,228,160,0.3) 0%, rgba(233,184,77,0.08) 54%, transparent 72%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[16%] left-1/2 h-[10%] w-[74%] -translate-x-1/2 rounded-full blur-md"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(12, 2, 3, 0.72) 0%, transparent 76%)',
                }}
              />
              <img
                src={presentation.primarySrc}
                alt={presentation.altVi}
                data-product-representation={presentation.representation}
                loading="lazy"
                className="relative z-10 h-full w-full scale-[1.14] object-contain drop-shadow-[0_18px_30px_rgba(12,2,3,0.72)]"
              />
            </div>
            <p className="-mt-4 text-[11px] font-medium text-[#FFE4A0]/70">
              {presentation.disclosureLabelVi}
            </p>

            <h3
              className="mt-4 text-2xl font-semibold text-[#FFE4A0]"
              style={{ fontFamily: 'var(--lx-font-display)' }}
            >
              {activeEdition.name}
            </h3>
            <p className="mt-1 text-xs text-[#FFF1D6]/75">
              {activeEdition.subtitle} · {activeEdition.formattedPrice}/hộp
            </p>

            {/* Quick Edition Selector Pills */}
            <div className="mt-5 flex flex-wrap justify-center gap-2" role="group" aria-label="Chọn nhanh sắc hộp quà">
              {editions.map((ed) => {
                const selected = ed.id === activeEdition.id;
                return (
                  <button
                    key={ed.id}
                    type="button"
                    onClick={() => onSelectEdition(ed.id)}
                    aria-pressed={selected}
                    className={`min-h-[40px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-[#FFE4A0] bg-[#E9B84D] text-[#350507]'
                        : 'border-[#E9B84D]/30 bg-[#250305]/80 text-[#FFF1D6]/85 hover:border-[#E9B84D]/75'
                    }`}
                  >
                    {ed.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Order Letter Invitation + CTA Buttons + Local Demo Receipts */}
          <div className="mat-lacquer-surface relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 ring-1 ring-inset ring-[#E9B84D]/18 sm:p-9 lg:col-span-7">
            <div>
              {/* Warm Dó-Paper & Wax-Seal Invitation Ribbon (lightweight CSS/SVG — zero eager letter chunk imports!) */}
              <div className="inline-flex items-center gap-2.5 rounded-full border border-[#B8893B]/65 bg-[#F7E8CC] py-1 pl-2 pr-3.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B1216] shadow-sm">
                <span
                  aria-hidden="true"
                  className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-b from-[#B7242A] to-[#6E0C10] text-[10px] font-bold text-[#FFE4A0] shadow-inner"
                >
                  ✦
                </span>
                <span>Thư gửi Lộc Xuân · Thiệp giấy dó tương tác</span>
              </div>

              <h3
                className="mt-4 text-2xl font-semibold leading-snug text-[#FFF1D6] sm:text-3xl"
                style={{ fontFamily: 'var(--lx-font-display)' }}
              >
                Gói trọn lời chúc đầu năm trên trang thư giấy dó
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#FFF1D6]/85">
                Mọi thao tác chọn hộp quà, số lượng, ưu đãi và lời chúc đều thực hiện trực tiếp trong hộp thư tương tác ngay tại vị trí bạn đang xem — không làm mất nhịp khám phá trang.
              </p>

              {/* Current Draft / Pricing Preview */}
              <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-[#E9B84D]/28 bg-[#240305]/88 p-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs text-[#FFF1D6]/68">Phiên bản đang chọn</p>
                  <p className="mt-0.5 font-semibold text-[#FFE4A0]">{activeEdition.name}</p>
                </div>
                <div>
                  <p className="text-xs text-[#FFF1D6]/68">Tạm tính hiện tại</p>
                  <p className="mt-0.5 font-semibold text-[#FFF1D6]">
                    {quantity} hộp · {pricingSummary.finalTotalFormatted}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#FFF1D6]/68">Ưu đãi áp dụng</p>
                  <p className="mt-0.5 font-semibold text-[#7BC9B8]">
                    {pricingSummary.discountPercent > 0
                      ? `Giảm ${pricingSummary.discountPercent}%`
                      : 'Cá nhân 5% · DN tới 18%'}
                  </p>
                </div>
              </div>

              {/* Invitation CTAs opening the single OrderLetterDialog — Clear Primary / Secondary Hierarchy */}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => onOpenPersonalLetter(activeEdition.id)}
                  data-closing-order-personal="true"
                  className="lx-cta-primary mat-imperial-gold inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#350507] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
                >
                  <HeritageIcon.ShoppingBag size={16} />
                  <span>Viết thư đặt quà cá nhân</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCorporateLetter(activeEdition.id)}
                  data-closing-order-corporate="true"
                  className="lx-btn-secondary inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
                >
                  <HeritageIcon.CorporateBriefcase size={16} className="text-[#E9B84D]" />
                  <span>Viết thư quà doanh nghiệp</span>
                </button>
              </div>

              <p className="mt-3 text-xs text-[#FFF1D6]/65">
                Phiên bản demo trình duyệt: tóm tắt thư chỉ lưu cục bộ trên thiết bị, chưa kết nối cổng thanh toán hay hệ thống nhận đơn thật.
              </p>
            </div>

            {/* Optional Local Demo Receipts List */}
            {recentOrders.length > 0 && (
              <div
                className="mt-6 rounded-2xl border border-[#E9B84D]/22 bg-[#1D0305]/75 p-4 text-left"
                data-recent-demo-orders="true"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[#E9B84D]">
                  Tóm tắt thư đã lưu trên thiết bị · bản demo ({recentOrders.length})
                </p>
                <ul className="mt-2.5 space-y-2 text-xs text-[#FFF1D6]/85">
                  {recentOrders.slice(0, 3).map((ord) => (
                    <li
                      key={ord.orderCode}
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9B84D]/12 pb-1.5 last:border-b-0 last:pb-0"
                    >
                      <span className="font-semibold text-[#FFE4A0]">{ord.orderCode}</span>
                      <span className="truncate">
                        {ord.editionName} ×{ord.quantity} · {maskPhoneForDisplay(ord.phone)}
                      </span>
                      <span className="font-semibold text-[#FFF1D6]">{ord.formattedTotal}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mat-gold-hairline mt-16 opacity-65" />
        <footer className="pt-8 text-center text-xs text-[#FFF1D6]/70 sm:flex sm:items-center sm:justify-between sm:text-left">
          <div className="flex items-center justify-center gap-2.5 sm:justify-start">
            <HeritageIcon.Monogram size={28} className="text-[#E9B84D]" />
            <span className="font-semibold text-[#FFE4A0]">Lộc Xuân · Xuân Đinh Mùi 2027</span>
          </div>
          <p className="mt-3 sm:mt-0">
            Hộp quà Tết thủ công Việt Nam · Lịch giao dự kiến tham khảo đến ngày 23 tháng Chạp 2027.
          </p>
        </footer>
      </div>
    </section>
  );
};
