import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LETTER_ASSETS } from '@asset/letterAssets';
import { DELIVERY_BATCHES } from '@/services/catalogData';
import { maskPhoneForDisplay } from '@/services/orderService';
import { HeritageIcon } from '@asset/icons/icons';
import type {
  EditionSlug,
  GiftEditionDTO,
  OrderConfirmationDTO,
  OrderFormDTO,
  OrderPricingSummary,
  Result,
} from '@/services/types';
import { EnvelopeBackdrop, EnvelopeSealCeremony, type SealCeremonyPhase } from './EnvelopeStage';
import { LetterReceiptPanel } from './LetterReceiptPanel';
import { useCaretPenTracker } from './useCaretPenTracker';
import './letter-dialog.css';

export interface OrderLetterDialogProps {
  isOpen: boolean;
  isMotionActive: boolean;
  editions: GiftEditionDTO[];
  form: OrderFormDTO;
  fieldErrors: Record<string, string>;
  storageError: string | null;
  isSubmitting: boolean;
  confirmation: OrderConfirmationDTO | null;
  pricingSummary: OrderPricingSummary;
  onUpdateField: <K extends keyof OrderFormDTO>(key: K, value: OrderFormDTO[K]) => void;
  onSubmit: (e?: React.FormEvent) => Result<OrderConfirmationDTO>;
  onResetConfirmation: () => void;
  onClose: () => void;
}

const FIELD_FOCUS_ORDER: (keyof OrderFormDTO)[] = [
  'customerName',
  'phone',
  'companyName',
  'email',
  'address',
  'quantity',
  'giftMessage',
];

/**
 * LX-V2-LETTER-IMPLEMENT-01 (v2.5.8) — Lazy-Loaded Accessible Interactive Order Letter Dialog.
 * - Replaces old editable form at bottom of page; single canonical dialog wired to `useOrderFlow`.
 * - Native `<dialog>` top-layer with Escape, backdrop close, Tab focus trap, body scroll lock,
 *   zero window scroll jump, immediate editing (never blocked by animations).
 * - Calibrated caret-following fountain pen, real 3-layer SVG envelope fold/insert/close/single goat seal,
 *   and truthful local-demo receipt.
 */
export const OrderLetterDialog: React.FC<OrderLetterDialogProps> = ({
  isOpen,
  isMotionActive,
  editions,
  form,
  fieldErrors,
  storageError,
  isSubmitting,
  confirmation,
  pricingSummary,
  onUpdateField,
  onSubmit,
  onResetConfirmation,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLElement>(null);
  const penRef = useRef<HTMLImageElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const newLetterBtnRef = useRef<HTMLButtonElement>(null);
  const ceremonyTimersRef = useRef<number[]>([]);

  const [titleArtFailed, setTitleArtFailed] = useState(false);
  const [ceremonyPhase, setCeremonyPhase] = useState<SealCeremonyPhase | null>(null);
  const hasConfirmationRef = useRef(Boolean(confirmation));
  hasConfirmationRef.current = Boolean(confirmation);

  const activeEdition = editions.find((e) => e.id === form.editionId) ?? editions[0];
  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const allowMotion = isMotionActive && !prefersReduced;

  const clearCeremonyTimers = useCallback(() => {
    for (const id of ceremonyTimersRef.current) window.clearTimeout(id);
    ceremonyTimersRef.current = [];
  }, []);

  useCaretPenTracker({
    isOpen: isOpen && !confirmation && ceremonyPhase === null,
    isMotionActive: allowMotion,
    paperRef,
    penRef,
    scrollContainerRef: shellRef,
  });

  // Sync native <dialog> top-layer modal + body scroll lock without jumping scrollY
  // (Deliberately decoupled from `confirmation` so post-save ceremony timers are never cancelled on submit!)
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    if (isOpen) {
      if (!dlg.open) {
        dlg.showModal();
      }
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      // Focus immediately available without waiting for reveal animation
      if (!hasConfirmationRef.current) {
        window.requestAnimationFrame(() => {
          nameInputRef.current?.focus({ preventScroll: true });
        });
      }

      return () => {
        document.body.style.overflow = prevOverflow;
        clearCeremonyTimers();
      };
    } else if (dlg.open) {
      dlg.close();
      setCeremonyPhase(null);
      clearCeremonyTimers();
    }
  }, [clearCeremonyTimers, isOpen]);

  // If confirmation resets externally, return immediately to editable letter
  useEffect(() => {
    if (!confirmation) {
      clearCeremonyTimers();
      setCeremonyPhase(null);
    }
  }, [clearCeremonyTimers, confirmation]);

  // Accessible keyboard handling: Escape & Tab focus trap within dialog
  const handleDialogKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDialogElement>) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const dlg = dialogRef.current;
      if (!dlg) return;
      const focusables = Array.from(
        dlg.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [onClose],
  );

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === dialogRef.current) {
        onClose();
      }
    },
    [onClose],
  );

  const handleFormSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const res = onSubmit(e);
      if (!res.ok) {
        // Focus first invalid field cleanly for keyboard & screen-reader users
        if (res.fieldErrors) {
          for (const key of FIELD_FOCUS_ORDER) {
            if (res.fieldErrors[key]) {
              const target = dialogRef.current?.querySelector<HTMLElement>(`[name="${key}"]`);
              target?.focus();
              break;
            }
          }
        }
        return;
      }

      // Only trigger continuous fold -> insert -> close flap -> single goat wax seal on VERIFIED save success!
      clearCeremonyTimers();
      if (!allowMotion) {
        setCeremonyPhase('receipt');
        window.requestAnimationFrame(() => newLetterBtnRef.current?.focus());
        return;
      }

      setCeremonyPhase('folding');
      ceremonyTimersRef.current.push(
        window.setTimeout(() => setCeremonyPhase('sealing'), 620),
        window.setTimeout(() => {
          setCeremonyPhase('receipt');
          newLetterBtnRef.current?.focus({ preventScroll: true });
        }, 1420),
      );
    },
    [allowMotion, clearCeremonyTimers, onSubmit],
  );

  const handleWriteAnother = useCallback(() => {
    clearCeremonyTimers();
    setCeremonyPhase(null);
    onResetConfirmation();
    window.requestAnimationFrame(() => nameInputRef.current?.focus({ preventScroll: true }));
  }, [clearCeremonyTimers, onResetConfirmation]);

  const showCeremony = Boolean(confirmation && ceremonyPhase);

  return (
    <dialog
      ref={dialogRef}
      id="order-letter-dialog"
      className="lx-letter-dialog lx-order-letter"
      data-motion={allowMotion ? 'on' : 'off'}
      aria-labelledby="lx-letter-heading"
      aria-modal="true"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={handleDialogKeyDown}
      onClick={handleBackdropClick}
    >
      <div
        ref={shellRef}
        className="lx-letter-shell"
        style={{ '--lx-paper-tile': `url(${LETTER_ASSETS.paperFiberTile})` } as React.CSSProperties}
      >
        {showCeremony && confirmation && ceremonyPhase ? (
          <section
            className="lx-ceremony-card"
            role="status"
            aria-live="polite"
            data-letter-receipt-view="true"
          >
            <button
              type="button"
              onClick={onClose}
              className="lx-letter-close"
              aria-label="Đóng hộp thư đặt quà"
              data-letter-close="true"
            >
              <HeritageIcon.CloseOrnate size={18} />
            </button>

            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8d4f1a]">
              {ceremonyPhase === 'folding'
                ? 'Đang gấp thư vào phong bì...'
                : ceremonyPhase === 'sealing'
                  ? 'Đang đóng nắp và ấn dấu sáp Đinh Mùi...'
                  : 'Đã lưu tóm tắt trên thiết bị (bản demo)'}
            </p>

            <EnvelopeSealCeremony
              phase={ceremonyPhase}
              customerName={confirmation.customerName}
              editionName={confirmation.editionName}
            />

            <div className="lx-receipt-summary-box" data-visible={ceremonyPhase === 'receipt' ? 'true' : 'false'}>
              <h2
                id="lx-letter-heading"
                className="text-2xl font-bold text-[#781216] sm:text-3xl"
                style={{ fontFamily: 'var(--lx-letter-display)' }}
              >
                Đã lưu thư đặt quà (bản demo)
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#4f2a15]">
                Đã lưu tóm tắt trên thiết bị, <strong>chưa gửi đến Lộc Xuân</strong>. Mã tham chiếu cục bộ:{' '}
                <strong className="text-[#781216]">{confirmation.orderCode}</strong>.
              </p>

              <dl className="mx-auto mt-4 grid max-w-xl grid-cols-1 gap-3 rounded-2xl border border-[#b88648]/45 bg-[#fff8ea]/85 p-4 text-left text-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-xs text-[#784b2a]">Người gửi thư</dt>
                  <dd className="mt-0.5 break-words font-semibold text-[#3c2418]">{confirmation.customerName}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-[#784b2a]">Số điện thoại (ẩn bớt)</dt>
                  <dd className="mt-0.5 break-words font-semibold text-[#3c2418]">
                    {maskPhoneForDisplay(confirmation.phone)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-[#784b2a]">Phiên bản & Số lượng</dt>
                  <dd className="mt-0.5 break-words font-semibold text-[#781216]">
                    {confirmation.editionName} · {confirmation.quantity} hộp (
                    {confirmation.orderType === 'corporate' ? 'Doanh nghiệp' : 'Cá nhân'})
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-[#784b2a]">Tạm tính (bản demo)</dt>
                  <dd className="mt-0.5 break-words font-bold text-[#83151b]">
                    {confirmation.formattedTotal}
                    {confirmation.discountPercent > 0 ? ` (đã giảm ${confirmation.discountPercent}%)` : ''}
                  </dd>
                </div>
              </dl>

              <p className="mt-3 text-xs text-[#74482a]">
                Chỉ lưu phần tóm tắt trên thiết bị (không gửi địa chỉ, email hay lời chúc qua mạng).
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  ref={newLetterBtnRef}
                  type="button"
                  onClick={handleWriteAnother}
                  data-letter-new="true"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#c9954c] bg-gradient-to-b from-[#a5281f] to-[#6f0b0e] px-6 py-2.5 text-sm font-bold text-[#ffe8b5] hover:brightness-110"
                >
                  <span>Viết lá thư mới</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[46px] items-center rounded-full border border-[#a86a27]/55 bg-[#fff6e4] px-6 py-2.5 text-sm font-semibold text-[#5b2412] hover:bg-[#f4dfb8]"
                >
                  <span>Đóng lại</span>
                </button>
              </div>
            </div>
          </section>
        ) : (
          <>
            <EnvelopeBackdrop animateOpen={allowMotion} />

            <form
              id="order-letter-form"
              onSubmit={handleFormSubmit}
              noValidate
              className={`lx-letter-spread ${allowMotion ? 'lx-anim-open' : ''}`}
            >
              <button
                type="button"
                onClick={onClose}
                className="lx-letter-close"
                aria-label="Đóng hộp thư đặt quà"
                data-letter-close="true"
              >
                <HeritageIcon.CloseOrnate size={18} />
              </button>

              {/* Left Column (~64%): Cream Giấy Dó Interactive Letter */}
              <article ref={paperRef} className="lx-letter-paper" data-letter-paper="true">
                <img src={LETTER_ASSETS.peachBranch} alt="" aria-hidden="true" className="lx-paper-blossom-top" draggable={false} />
                <img src={LETTER_ASSETS.apricotBranch} alt="" aria-hidden="true" className="lx-paper-blossom-bottom" draggable={false} />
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

                <header className="lx-letter-header">
                  {/* Concept 15 subtle sepia mountain ink-wash silhouette behind calligraphy header */}
                  <svg
                    viewBox="0 0 420 96"
                    className="lx-header-mountain-wash"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="M8 86 Q68 38 118 58 Q166 20 218 44 Q266 14 316 48 Q364 26 412 86 Z"
                      fill="rgba(162, 114, 58, 0.14)"
                    />
                    <path
                      d="M36 86 Q102 52 158 68 Q210 38 264 62 Q324 38 386 86 Z"
                      fill="rgba(139, 76, 36, 0.11)"
                    />
                  </svg>
                  <div className="lx-letter-title-wrap">
                    <h2 id="lx-letter-heading" className={titleArtFailed ? 'lx-letter-title' : 'sr-only'}>
                      Thư gửi Lộc Xuân
                    </h2>
                    {!titleArtFailed && (
                      <img
                        src={LETTER_ASSETS.titleCalligraphy}
                        alt=""
                        aria-hidden="true"
                        width={554}
                        height={146}
                        className="lx-letter-title-art"
                        onError={() => setTitleArtFailed(true)}
                        draggable={false}
                      />
                    )}
                  </div>
                  <p className="lx-letter-subtitle">
                    <img src={LETTER_ASSETS.goldCloudOrnament} alt="" aria-hidden="true" className="lx-letter-cloud-accent" draggable={false} />
                    <span>Xuân Đinh Mùi 2027</span>
                    <img src={LETTER_ASSETS.goldCloudOrnament} alt="" aria-hidden="true" className="lx-letter-cloud-accent lx-letter-cloud-accent-flip" draggable={false} />
                  </p>
                </header>

                <div className="lx-letter-fields">
                  {/* Order Type Radios */}
                  <fieldset className="lx-letter-type-group">
                    <legend className="sr-only">Hình thức đặt quà</legend>
                    <label className="lx-letter-type-pill" data-active={form.orderType === 'personal'}>
                      <input
                        type="radio"
                        name="orderType"
                        value="personal"
                        checked={form.orderType === 'personal'}
                        onChange={() => onUpdateField('orderType', 'personal')}
                      />
                      <span>Quà cá nhân</span>
                    </label>
                    <label className="lx-letter-type-pill" data-active={form.orderType === 'corporate'}>
                      <input
                        type="radio"
                        name="orderType"
                        value="corporate"
                        checked={form.orderType === 'corporate'}
                        onChange={() => onUpdateField('orderType', 'corporate')}
                      />
                      <span>Quà doanh nghiệp</span>
                    </label>
                  </fieldset>

                  {/* Customer Name (Playwrite Việt Nam) */}
                  <div className="lx-field-row">
                    <label htmlFor="letter-name" className="lx-field-label">
                      Tôi là *
                    </label>
                    <div className="lx-field-control-wrap">
                      <input
                        ref={nameInputRef}
                        id="letter-name"
                        name="customerName"
                        type="text"
                        required
                        autoComplete="name"
                        value={form.customerName}
                        onChange={(e) => onUpdateField('customerName', e.target.value)}
                        placeholder="Nguyễn Minh Khang"
                        aria-invalid={Boolean(fieldErrors.customerName)}
                        aria-describedby={fieldErrors.customerName ? 'letter-err-name' : undefined}
                        className="lx-paper-input lx-letter-hand"
                      />
                      {fieldErrors.customerName && (
                        <p id="letter-err-name" className="lx-field-error" role="alert">
                          {fieldErrors.customerName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Phone (Readable Be Vietnam Pro) */}
                  <div className="lx-field-row">
                    <label htmlFor="letter-phone" className="lx-field-label">
                      Số điện thoại *
                    </label>
                    <div className="lx-field-control-wrap">
                      <input
                        id="letter-phone"
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        required
                        autoComplete="tel"
                        value={form.phone}
                        onChange={(e) => onUpdateField('phone', e.target.value)}
                        placeholder="0912 345 678"
                        aria-invalid={Boolean(fieldErrors.phone)}
                        aria-describedby={fieldErrors.phone ? 'letter-err-phone' : undefined}
                        className="lx-paper-input"
                      />
                      {fieldErrors.phone && (
                        <p id="letter-err-phone" className="lx-field-error" role="alert">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Conditional Corporate Company Name */}
                  {form.orderType === 'corporate' && (
                    <div className="lx-field-row">
                      <label htmlFor="letter-company" className="lx-field-label">
                        Doanh nghiệp *
                      </label>
                      <div className="lx-field-control-wrap">
                        <input
                          id="letter-company"
                          name="companyName"
                          type="text"
                          required
                          autoComplete="organization"
                          value={form.companyName ?? ''}
                          onChange={(e) => onUpdateField('companyName', e.target.value)}
                          placeholder="Công ty TNHH Di Sản Việt"
                          aria-invalid={Boolean(fieldErrors.companyName)}
                          aria-describedby={fieldErrors.companyName ? 'letter-err-company' : undefined}
                          className="lx-paper-input"
                        />
                        {fieldErrors.companyName && (
                          <p id="letter-err-company" className="lx-field-error" role="alert">
                            {fieldErrors.companyName}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Optional Email */}
                  <div className="lx-field-row">
                    <label htmlFor="letter-email" className="lx-field-label">
                      Email (tùy chọn)
                    </label>
                    <div className="lx-field-control-wrap">
                      <input
                        id="letter-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => onUpdateField('email', e.target.value)}
                        placeholder="khachhang@locxuan.vn"
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'letter-err-email' : undefined}
                        className="lx-paper-input"
                      />
                      {fieldErrors.email && (
                        <p id="letter-err-email" className="lx-field-error" role="alert">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Shipping Address */}
                  <div className="lx-field-row lx-field-row--textarea">
                    <label htmlFor="letter-address" className="lx-field-label">
                      Xin gửi đến *
                    </label>
                    <div className="lx-field-control-wrap">
                      <textarea
                        id="letter-address"
                        name="address"
                        rows={2}
                        required
                        autoComplete="street-address"
                        value={form.address}
                        onChange={(e) => onUpdateField('address', e.target.value)}
                        placeholder="Số nhà, phường/xã, quận/huyện, tỉnh/thành"
                        aria-invalid={Boolean(fieldErrors.address)}
                        aria-describedby={fieldErrors.address ? 'letter-err-address' : undefined}
                        className="lx-paper-textarea"
                      />
                      {fieldErrors.address && (
                        <p id="letter-err-address" className="lx-field-error" role="alert">
                          {fieldErrors.address}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Edition Selector */}
                  <div className="lx-field-row">
                    <label htmlFor="letter-edition" className="lx-field-label">
                      Phiên bản hộp
                    </label>
                    <div className="lx-field-control-wrap">
                      <select
                        id="letter-edition"
                        name="editionId"
                        value={form.editionId}
                        onChange={(e) => onUpdateField('editionId', e.target.value as EditionSlug)}
                        className="lx-paper-select"
                      >
                        {editions.map((ed) => (
                          <option key={ed.id} value={ed.id}>
                            {ed.name} ({ed.formattedPrice})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Delivery Batch */}
                  <div className="lx-field-row">
                    <label htmlFor="letter-batch" className="lx-field-label">
                      Thời gian giao
                    </label>
                    <div className="lx-field-control-wrap">
                      <select
                        id="letter-batch"
                        name="deliveryBatch"
                        value={form.deliveryBatch}
                        onChange={(e) =>
                          onUpdateField('deliveryBatch', e.target.value as OrderFormDTO['deliveryBatch'])
                        }
                        className="lx-paper-select"
                      >
                        {DELIVERY_BATCHES.map((batch) => (
                          <option key={batch.id} value={batch.id}>
                            {batch.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Handwritten Gift Message (Playwrite Việt Nam, Enter inserts newline, never submits!) */}
                  <div className="lx-wish-block">
                    <label htmlFor="letter-message" className="lx-field-label">
                      Lời chúc gửi người thương
                    </label>
                    <textarea
                      id="letter-message"
                      name="giftMessage"
                      rows={3}
                      maxLength={260}
                      value={form.giftMessage}
                      onChange={(e) => onUpdateField('giftMessage', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.giftMessage)}
                      aria-describedby="letter-msg-counter"
                      className="lx-paper-textarea lx-letter-hand lx-wish-ruled"
                    />
                    <div className="lx-wish-meta">
                      <span>{fieldErrors.giftMessage || 'Nhấn Enter để xuống dòng trên thiệp giấy dó'}</span>
                      <span id="letter-msg-counter">{form.giftMessage.length}/260</span>
                    </div>
                  </div>
                </div>

                {/* Calibrated Fountain Pen Overlay */}
                <img
                  ref={penRef}
                  src={LETTER_ASSETS.fountainPenNib}
                  alt=""
                  aria-hidden="true"
                  data-caret-pen="true"
                  data-visible="false"
                  className="lx-caret-pen"
                  draggable={false}
                />
              </article>

              {/* Right Column (~36%): Real Catalog Receipt Panel */}
              <LetterReceiptPanel
                activeEdition={activeEdition}
                form={form}
                pricingSummary={pricingSummary}
                fieldErrors={fieldErrors}
                storageError={storageError}
                isSubmitting={isSubmitting}
                onChangeQuantity={(qty) => onUpdateField('quantity', qty)}
              />
            </form>
          </>
        )}
      </div>
    </dialog>
  );
};
