import React from 'react';
import { LETTER_ASSETS } from '@asset/letterAssets';
import { HeritageIcon } from '@asset/icons/icons';
import { resolveProductPresentation } from '@/services/productPresentation';
import type { GiftEditionDTO, OrderFormDTO, OrderPricingSummary } from '@/services/types';

interface LetterReceiptPanelProps {
  activeEdition: GiftEditionDTO;
  form: OrderFormDTO;
  pricingSummary: OrderPricingSummary;
  fieldErrors: Record<string, string>;
  storageError: string | null;
  isSubmitting: boolean;
  onChangeQuantity: (qty: number) => void;
}

/**
 * Right-hand parchment receipt & action panel for OrderLetterDialog.
 * - Uses ONLY real catalog edition imagery (`activeEdition.imageClosed`) for all 4 editions (never hidden, never concept crop).
 * - Uses crisp Vietnamese-capable Noto Serif Display & Be Vietnam Pro (fixes Georgia broken accent bug).
 * - Single authoritative pricing from `orderService.computeOrderPricing`.
 */
export const LetterReceiptPanel: React.FC<LetterReceiptPanelProps> = ({
  activeEdition,
  form,
  pricingSummary,
  fieldErrors,
  storageError,
  isSubmitting,
  onChangeQuantity,
}) => {
  const minQty = form.orderType === 'corporate' ? 5 : 1;
  const maxQty = form.orderType === 'corporate' ? 2000 : 50;

  const stepQuantity = (delta: number) => {
    const next = Math.min(maxQty, Math.max(minQty, (Number(form.quantity) || minQty) + delta));
    onChangeQuantity(next);
  };

  const errorEntries = Object.entries(fieldErrors);
  const presentation = resolveProductPresentation(activeEdition, 'letter-receipt');

  return (
    <aside className="lx-letter-receipt" aria-label="Phiếu tóm tắt đặt quà">
      <div
        className="lx-paper-corner lx-paper-corner-tl"
        style={{ backgroundImage: `url(${LETTER_ASSETS.paperCorner})` }}
        aria-hidden="true"
      />
      <div
        className="lx-paper-corner lx-paper-corner-br"
        style={{ backgroundImage: `url(${LETTER_ASSETS.paperCorner})` }}
        aria-hidden="true"
      />

      <div className="relative z-10 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8d4f1a]">
          Phiếu đặt quà
        </p>

        {/* Canonical same-model catalog presentation matching Hero, Collection, Ch.04 & Ch.07 */}
        <div className="relative mx-auto mt-3 flex h-[176px] w-full max-w-[252px] items-center justify-center overflow-hidden rounded-2xl border border-[#c69755]/35 bg-gradient-to-b from-[#f6e3bf]/65 to-[#ebd0a2]/55 p-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[14%] left-1/2 h-[14%] w-[78%] -translate-x-1/2 rounded-full blur-[5px]"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(64, 24, 12, 0.36) 0%, transparent 76%)',
            }}
          />
          <img
            src={presentation.primarySrc}
            alt={presentation.altVi}
            data-catalog-edition-preview={activeEdition.id}
            data-product-representation={presentation.representation}
            className="relative z-10 h-full w-full scale-[1.24] object-contain drop-shadow-[0_12px_18px_rgba(32,8,6,0.28)]"
            draggable={false}
          />
        </div>
        <p className="mt-1 text-[10.5px] font-medium text-[#7e4e26]">
          {presentation.disclosureLabelVi}
        </p>

        <h3
          data-receipt-edition-title="true"
          className="mt-3 text-2xl font-bold leading-snug text-[#781216]"
          style={{ fontFamily: 'var(--lx-letter-display)' }}
        >
          {activeEdition.name}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[#6b3c1e]">
          {activeEdition.subtitle} · {activeEdition.itemCount} đặc sản ba miền
        </p>

        <img
          src={LETTER_ASSETS.receiptDivider}
          alt=""
          aria-hidden="true"
          className="mx-auto my-3.5 h-3.5 w-full max-w-[260px] object-contain opacity-85"
          draggable={false}
        />

        {/* Single synchronized quantity stepper */}
        <div className="flex items-center justify-between gap-2 text-left">
          <label htmlFor="letter-quantity" className="text-sm font-semibold text-[#542814]">
            Số lượng hộp
          </label>
          <div className="inline-flex items-center rounded-full border border-[#b7834d] bg-[#fff7e7]/80">
            <button
              type="button"
              onClick={() => stepQuantity(-1)}
              disabled={form.quantity <= minQty}
              aria-label="Giảm số lượng hộp"
              className="flex h-11 w-11 items-center justify-center text-lg font-bold text-[#6e1a18] transition hover:bg-[#ecd3a4]/60 disabled:opacity-35"
            >
              −
            </button>
            <input
              id="letter-quantity"
              name="quantity"
              type="number"
              inputMode="numeric"
              min={minQty}
              max={maxQty}
              value={form.quantity}
              aria-invalid={Boolean(fieldErrors.quantity)}
              aria-describedby={fieldErrors.quantity ? 'letter-err-quantity' : 'letter-qty-hint'}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                onChangeQuantity(Number.isNaN(parsed) ? minQty : parsed);
              }}
              className="h-11 w-14 border-0 bg-transparent text-center text-base font-bold text-[#3c2418] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => stepQuantity(1)}
              disabled={form.quantity >= maxQty}
              aria-label="Tăng số lượng hộp"
              className="flex h-11 w-11 items-center justify-center text-lg font-bold text-[#6e1a18] transition hover:bg-[#ecd3a4]/60 disabled:opacity-35"
            >
              +
            </button>
          </div>
        </div>
        <p id="letter-qty-hint" className="mt-1 text-right text-[11px] text-[#7a4d2c]">
          {form.orderType === 'corporate'
            ? 'Đơn doanh nghiệp: 5 – 2.000 hộp (ưu đãi 6%–18%)'
            : 'Đơn cá nhân: 1 – 50 hộp (từ 5 hộp giảm 5%)'}
        </p>
        {fieldErrors.quantity && (
          <p id="letter-err-quantity" className="lx-field-error text-right" role="alert">
            {fieldErrors.quantity}
          </p>
        )}

        {/* Authoritative Pricing Breakdown */}
        <dl className="mt-4 space-y-2 text-left text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#693f22]">Đơn giá</dt>
            <dd className="font-semibold text-[#3c2418]" data-receipt-unit="true">
              {pricingSummary.unitPriceFormatted}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#693f22]">Ưu đãi</dt>
            <dd
              className={`font-semibold ${pricingSummary.discountPercent > 0 ? 'text-[#126256]' : 'text-[#693f22]'}`}
              data-receipt-discount="true"
            >
              {pricingSummary.discountPercent > 0 ? `-${pricingSummary.discountPercent}%` : '0%'}
            </dd>
          </div>
        </dl>

        <img
          src={LETTER_ASSETS.receiptDivider}
          alt=""
          aria-hidden="true"
          className="mx-auto my-3 h-3.5 w-full max-w-[260px] object-contain opacity-85"
          draggable={false}
        />

        <div className="flex items-baseline justify-between gap-2 text-left">
          <span className="text-sm font-bold text-[#542814]">Tạm tính</span>
          <strong
            data-receipt-total="true"
            className="text-2xl font-bold text-[#83151b]"
            style={{ fontFamily: 'var(--lx-letter-display)' }}
          >
            {pricingSummary.finalTotalFormatted}
          </strong>
        </div>
      </div>

      {/* Submit Action + Truthful Demo Disclaimer + Error Notices */}
      <div className="relative z-10 mt-5">
        {storageError && (
          <div
            role="alert"
            data-storage-error="true"
            className="mb-3 rounded-xl border border-[#b41d23]/55 bg-[#fff0ef] p-3 text-left text-xs leading-relaxed text-[#8d1419]"
          >
            <p className="font-bold">Không thể lưu tóm tắt trên thiết bị</p>
            <p className="mt-1">{storageError}</p>
          </div>
        )}

        {errorEntries.length > 0 && !storageError && (
          <div
            role="alert"
            data-validation-summary="true"
            className="mb-3 rounded-xl border border-[#b41d23]/45 bg-[#fff2ef] p-2.5 text-left text-xs text-[#8d1419]"
          >
            Vui lòng kiểm tra lại {errorEntries.length} mục còn thiếu hoặc chưa hợp lệ trên lá thư.
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          data-letter-submit="true"
          className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full border border-[#c9954c] bg-gradient-to-b from-[#a5281f] to-[#6f0b0e] px-5 py-3 text-sm font-bold tracking-wide text-[#ffe8b5] shadow-[0_8px_20px_rgba(111,11,14,0.34)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#781216] disabled:opacity-60"
        >
          <HeritageIcon.ShoppingBag size={16} />
          <span>{isSubmitting ? 'Đang lưu thư...' : 'Lưu thư đặt quà (bản demo)'}</span>
        </button>

        <p className="mt-2.5 text-center text-[11.5px] leading-relaxed text-[#6b3f23]">
          Bản demo tại trình duyệt · Chỉ lưu tóm tắt trên thiết bị, chưa gửi đơn hàng thật đến Lộc Xuân.
        </p>
      </div>
    </aside>
  );
};
