import React from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { DELIVERY_BATCHES } from '@/services/catalogData';
import { HeritageIcon } from '@asset/icons/icons';
import type {
  EditionSlug,
  GiftEditionDTO,
  OrderConfirmationDTO,
  OrderFormDTO,
} from '@/services/types';

interface ClosingOrderSectionProps {
  editions: GiftEditionDTO[];
  form: OrderFormDTO;
  fieldErrors: Record<string, string>;
  isSubmitting: boolean;
  confirmation: OrderConfirmationDTO | null;
  recentOrders: OrderConfirmationDTO[];
  pricingSummary: {
    editionName: string;
    unitPriceFormatted: string;
    discountPercent: number;
    subtotalFormatted: string;
    finalTotalFormatted: string;
  };
  onUpdateField: <K extends keyof OrderFormDTO>(key: K, value: OrderFormDTO[K]) => void;
  onSubmit: (e: React.FormEvent) => void;
  onResetConfirmation: () => void;
}

/**
 * Chapter 07 — Trao Lộc Đầu Xuân · Closing Scene & Validated Personal/Corporate Order Flow (§26).
 */
export const ClosingOrderSection: React.FC<ClosingOrderSectionProps> = ({
  editions,
  form,
  fieldErrors,
  isSubmitting,
  confirmation,
  recentOrders,
  pricingSummary,
  onUpdateField,
  onSubmit,
  onResetConfirmation,
}) => {
  const activeEdition = editions.find((e) => e.id === form.editionId) ?? editions[0];

  return (
    <section
      id="dat-qua"
      className="relative overflow-hidden bg-[#220305] pb-20 pt-20 sm:pb-28 sm:pt-28"
      aria-labelledby="heading-dat-qua"
    >
      {/* Subtle Bottom Landscape Silhouette */}
      <img
        src={ASSET_REGISTRY.environment.heritageLandscape}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full object-cover object-bottom opacity-45"
      />

      <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center" data-reveal="fade-up">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9B84D]">
            Chương 07 · Trao Lộc Xuân Đinh Mùi 2027
          </p>
          <h2
            id="heading-dat-qua"
            className="mt-3 text-[clamp(2rem,4vw,3.15rem)] font-semibold leading-[1.15] text-[#FFF1D6]"
            style={{ fontFamily: 'var(--lx-font-display)' }}
          >
            Đặt hộp quà Lộc Xuân gửi trao người thương
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#FFF1D6]/80 sm:text-base">
            Nhận đặt cá nhân và quà tặng doanh nghiệp chiết khấu lên tới 18%. Giao hàng toàn quốc trước 23 tháng Chạp (30/01/2027).
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Closing Visual Summary */}
          <div className="mat-lacquer-surface flex flex-col items-center rounded-3xl p-6 text-center sm:p-8 lg:col-span-5">
            <div className="relative aspect-[1.06/1] w-full max-w-[300px]">
              <div
                className="pointer-events-none absolute inset-2 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,228,160,0.34) 0%, rgba(233,184,77,0.08) 54%, transparent 72%)',
                }}
              />
              <img
                src={activeEdition.imageClosed}
                alt={`Hộp quà ${activeEdition.name}`}
                loading="lazy"
                className="relative z-10 h-full w-full object-contain drop-shadow-[0_20px_34px_rgba(12,2,3,0.72)]"
              />
            </div>

            <h3
              className="mt-4 text-2xl font-semibold text-[#FFE4A0]"
              style={{ fontFamily: 'var(--lx-font-display)' }}
            >
              {activeEdition.name}
            </h3>
            <p className="mt-1 text-xs text-[#FFF1D6]/75">{activeEdition.subtitle}</p>

            {/* Live Pricing Receipt Preview */}
            <dl className="mt-6 w-full space-y-2.5 rounded-2xl border border-[#E9B84D]/25 bg-[#240305]/85 p-4 text-left text-sm">
              <div className="flex justify-between">
                <dt className="text-[#FFF1D6]/75">Đơn giá hộp</dt>
                <dd className="font-medium text-[#FFF1D6]">{pricingSummary.unitPriceFormatted}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#FFF1D6]/75">Số lượng</dt>
                <dd className="font-medium text-[#FFF1D6]">{form.quantity} hộp</dd>
              </div>
              {pricingSummary.discountPercent > 0 && (
                <div className="flex justify-between text-[#7BC9B8]">
                  <dt>Ưu đãi số lượng</dt>
                  <dd className="font-semibold">-{pricingSummary.discountPercent}%</dd>
                </div>
              )}
              <div className="mat-gold-hairline my-2" />
              <div className="flex items-baseline justify-between">
                <dt className="font-semibold text-[#FFE4A0]">Tạm tính</dt>
                <dd
                  className="text-2xl font-bold text-[#FFE4A0]"
                  style={{ fontFamily: 'var(--lx-font-display)' }}
                >
                  {pricingSummary.finalTotalFormatted}
                </dd>
              </div>
            </dl>

            {/* Recent Saved Orders */}
            {recentOrders.length > 0 && (
              <div className="mt-5 w-full rounded-2xl border border-[#E9B84D]/20 bg-[#1D0305]/70 p-4 text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#E9B84D]">
                  Đơn vừa đặt trên thiết bị ({recentOrders.length})
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-[#FFF1D6]/80">
                  {recentOrders.slice(0, 3).map((ord) => (
                    <li key={ord.orderCode} className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#FFE4A0]">{ord.orderCode}</span>
                      <span className="truncate">{ord.editionName} ×{ord.quantity}</span>
                      <span>{ord.formattedTotal}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Order Form or Confirmation Receipt */}
          <div className="mat-lacquer-surface rounded-3xl p-6 sm:p-8 lg:col-span-7">
            {confirmation ? (
              <div className="py-4 text-left" role="status">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#176C60]/60 px-4 py-1.5 text-xs font-semibold text-[#FFE4A0]">
                  <HeritageIcon.CheckSeal size={16} />
                  <span>Đã tiếp nhận đơn đặt quà Lộc Xuân 2027</span>
                </div>
                <h3
                  className="mt-4 text-3xl font-semibold text-[#FFF1D6]"
                  style={{ fontFamily: 'var(--lx-font-display)' }}
                >
                  Cảm ơn {confirmation.customerName}
                </h3>
                <p className="mt-2 text-sm text-[#FFF1D6]/82">
                  Mã đơn hàng của bạn là <strong className="text-[#FFE4A0]">{confirmation.orderCode}</strong>. Chuyên viên Lộc Xuân sẽ liên hệ qua số {confirmation.phone} trong vòng 30 phút để xác nhận thiệp chúc và lịch giao.
                </p>

                <dl className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-[#E9B84D]/30 bg-[#240305]/85 p-5 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-[#FFF1D6]/65">Phiên bản hộp quà</dt>
                    <dd className="mt-0.5 font-semibold text-[#FFE4A0]">{confirmation.editionName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#FFF1D6]/65">Số lượng & Hình thức</dt>
                    <dd className="mt-0.5 font-semibold text-[#FFF1D6]">
                      {confirmation.quantity} hộp ({confirmation.orderType === 'corporate' ? 'Doanh nghiệp' : 'Cá nhân'})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#FFF1D6]/65">Tổng giá trị đơn</dt>
                    <dd className="mt-0.5 text-lg font-bold text-[#FFE4A0]">{confirmation.formattedTotal}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#FFF1D6]/65">Ưu đãi áp dụng</dt>
                    <dd className="mt-0.5 font-semibold text-[#7BC9B8]">
                      {confirmation.discountPercent > 0 ? `Giảm ${confirmation.discountPercent}%` : 'Tặng thiệp giấy dó viết tay'}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={onResetConfirmation}
                  className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E9B84D]/55 bg-[#46070B] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FFE4A0] hover:border-[#FFE4A0]"
                >
                  <span>Đặt thêm hộp quà mới</span>
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate className="space-y-5">
                {/* Order Type Switcher */}
                <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Loại đơn đặt quà">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateField('orderType', 'personal');
                      if (form.quantity > 50) onUpdateField('quantity', 2);
                    }}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                      form.orderType === 'personal'
                        ? 'border-[#FFE4A0] bg-[#780C10] text-[#FFE4A0]'
                        : 'border-[#E9B84D]/25 bg-[#240305]/70 text-[#FFF1D6]/75 hover:border-[#E9B84D]/60'
                    }`}
                    aria-pressed={form.orderType === 'personal'}
                  >
                    <HeritageIcon.GiftBox size={16} />
                    <span>Quà Cá Nhân</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateField('orderType', 'corporate');
                      if (form.quantity < 10) onUpdateField('quantity', 20);
                    }}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                      form.orderType === 'corporate'
                        ? 'border-[#FFE4A0] bg-[#10453E] text-[#FFE4A0]'
                        : 'border-[#E9B84D]/25 bg-[#240305]/70 text-[#FFF1D6]/75 hover:border-[#E9B84D]/60'
                    }`}
                    aria-pressed={form.orderType === 'corporate'}
                  >
                    <HeritageIcon.CorporateBriefcase size={16} />
                    <span>Quà Doanh Nghiệp</span>
                  </button>
                </div>

                {/* Edition + Quantity */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="order-edition" className="block text-xs font-semibold text-[#FFE4A0]">
                      Chọn sắc hộp quà
                    </label>
                    <select
                      id="order-edition"
                      value={form.editionId}
                      onChange={(e) => onUpdateField('editionId', e.target.value as EditionSlug)}
                      className="mt-1.5 h-12 w-full rounded-xl border border-[#E9B84D]/35 bg-[#240305] px-3.5 text-sm text-[#FFF1D6] focus:border-[#FFE4A0] focus:outline-none"
                    >
                      {editions.map((ed) => (
                        <option key={ed.id} value={ed.id}>
                          {ed.name} ({ed.formattedPrice})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="order-qty" className="block text-xs font-semibold text-[#FFE4A0]">
                      Số lượng hộp
                    </label>
                    <input
                      id="order-qty"
                      type="number"
                      min={form.orderType === 'corporate' ? 5 : 1}
                      max={form.orderType === 'corporate' ? 2000 : 50}
                      value={form.quantity}
                      onChange={(e) => onUpdateField('quantity', Math.max(1, Number(e.target.value) || 1))}
                      className="mt-1.5 h-12 w-full rounded-xl border border-[#E9B84D]/35 bg-[#240305] px-3.5 text-sm text-[#FFF1D6] focus:border-[#FFE4A0] focus:outline-none"
                    />
                    {fieldErrors.quantity && (
                      <p className="mt-1 text-xs text-[#F48B9B]">{fieldErrors.quantity}</p>
                    )}
                  </div>
                </div>

                {/* Name + Phone */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="order-name" className="block text-xs font-semibold text-[#FFE4A0]">
                      Họ và tên người đặt *
                    </label>
                    <input
                      id="order-name"
                      type="text"
                      required
                      value={form.customerName}
                      onChange={(e) => onUpdateField('customerName', e.target.value)}
                      placeholder="Nguyễn Minh Khang"
                      className="mt-1.5 h-12 w-full rounded-xl border border-[#E9B84D]/35 bg-[#240305] px-3.5 text-sm text-[#FFF1D6] placeholder:text-[#FFF1D6]/35 focus:border-[#FFE4A0] focus:outline-none"
                    />
                    {fieldErrors.customerName && (
                      <p className="mt-1 text-xs text-[#F48B9B]">{fieldErrors.customerName}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="order-phone" className="block text-xs font-semibold text-[#FFE4A0]">
                      Số điện thoại *
                    </label>
                    <input
                      id="order-phone"
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => onUpdateField('phone', e.target.value)}
                      placeholder="0912 345 678"
                      className="mt-1.5 h-12 w-full rounded-xl border border-[#E9B84D]/35 bg-[#240305] px-3.5 text-sm text-[#FFF1D6] placeholder:text-[#FFF1D6]/35 focus:border-[#FFE4A0] focus:outline-none"
                    />
                    {fieldErrors.phone && (
                      <p className="mt-1 text-xs text-[#F48B9B]">{fieldErrors.phone}</p>
                    )}
                  </div>
                </div>

                {/* Corporate Company Field + Email */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {form.orderType === 'corporate' && (
                    <div>
                      <label htmlFor="order-company" className="block text-xs font-semibold text-[#FFE4A0]">
                        Tên doanh nghiệp / Đơn vị *
                      </label>
                      <input
                        id="order-company"
                        type="text"
                        value={form.companyName ?? ''}
                        onChange={(e) => onUpdateField('companyName', e.target.value)}
                        placeholder="Công ty TNHH Di Sản Việt"
                        className="mt-1.5 h-12 w-full rounded-xl border border-[#E9B84D]/35 bg-[#240305] px-3.5 text-sm text-[#FFF1D6] placeholder:text-[#FFF1D6]/35 focus:border-[#FFE4A0] focus:outline-none"
                      />
                      {fieldErrors.companyName && (
                        <p className="mt-1 text-xs text-[#F48B9B]">{fieldErrors.companyName}</p>
                      )}
                    </div>
                  )}
                  <div className={form.orderType === 'corporate' ? '' : 'sm:col-span-2'}>
                    <label htmlFor="order-email" className="block text-xs font-semibold text-[#FFE4A0]">
                      Email nhận hóa đơn (tùy chọn)
                    </label>
                    <input
                      id="order-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => onUpdateField('email', e.target.value)}
                      placeholder="khachhang@locxuan.vn"
                      className="mt-1.5 h-12 w-full rounded-xl border border-[#E9B84D]/35 bg-[#240305] px-3.5 text-sm text-[#FFF1D6] placeholder:text-[#FFF1D6]/35 focus:border-[#FFE4A0] focus:outline-none"
                    />
                    {fieldErrors.email && (
                      <p className="mt-1 text-xs text-[#F48B9B]">{fieldErrors.email}</p>
                    )}
                  </div>
                </div>

                {/* Delivery Batch + Address */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="order-batch" className="block text-xs font-semibold text-[#FFE4A0]">
                      Đợt giao hàng mong muốn
                    </label>
                    <select
                      id="order-batch"
                      value={form.deliveryBatch}
                      onChange={(e) =>
                        onUpdateField('deliveryBatch', e.target.value as OrderFormDTO['deliveryBatch'])
                      }
                      className="mt-1.5 h-12 w-full rounded-xl border border-[#E9B84D]/35 bg-[#240305] px-3.5 text-sm text-[#FFF1D6] focus:border-[#FFE4A0] focus:outline-none"
                    >
                      {DELIVERY_BATCHES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="order-address" className="block text-xs font-semibold text-[#FFE4A0]">
                      Địa chỉ giao nhận *
                    </label>
                    <input
                      id="order-address"
                      type="text"
                      required
                      value={form.address}
                      onChange={(e) => onUpdateField('address', e.target.value)}
                      placeholder="Số nhà, phường/xã, quận/huyện, tỉnh/thành"
                      className="mt-1.5 h-12 w-full rounded-xl border border-[#E9B84D]/35 bg-[#240305] px-3.5 text-sm text-[#FFF1D6] placeholder:text-[#FFF1D6]/35 focus:border-[#FFE4A0] focus:outline-none"
                    />
                    {fieldErrors.address && (
                      <p className="mt-1 text-xs text-[#F48B9B]">{fieldErrors.address}</p>
                    )}
                  </div>
                </div>

                {/* Gift Card Message */}
                <div>
                  <label htmlFor="order-message" className="block text-xs font-semibold text-[#FFE4A0]">
                    Lời chúc in trên thiệp giấy dó
                  </label>
                  <textarea
                    id="order-message"
                    rows={2}
                    maxLength={260}
                    value={form.giftMessage}
                    onChange={(e) => onUpdateField('giftMessage', e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E9B84D]/35 bg-[#240305] p-3.5 text-sm text-[#FFF1D6] focus:border-[#FFE4A0] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="lx-cta-primary mat-imperial-gold flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-[#350507] disabled:opacity-60"
                >
                  <HeritageIcon.ShoppingBag size={18} />
                  <span>
                    {isSubmitting
                      ? 'Đang gửi phiếu đặt quà...'
                      : `Xác nhận đặt quà (${pricingSummary.finalTotalFormatted})`}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-16 border-t border-[#E9B84D]/22 pt-8 text-center text-xs text-[#FFF1D6]/65 sm:flex sm:items-center sm:justify-between sm:text-left">
          <div className="flex items-center justify-center gap-2.5 sm:justify-start">
            <HeritageIcon.Monogram size={28} className="text-[#E9B84D]" />
            <span className="font-semibold text-[#FFE4A0]">Lộc Xuân · Xuân Đinh Mùi 2027</span>
          </div>
          <p className="mt-3 sm:mt-0">
            Hộp quà Tết thủ công Việt Nam · Nhận đặt và giao toàn quốc đến hết ngày 23 tháng Chạp 2027.
          </p>
        </footer>
      </div>
    </section>
  );
};
