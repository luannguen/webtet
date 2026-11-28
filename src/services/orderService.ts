import { catalogService } from './catalogService';
import { formatVnd } from './catalogData';
import {
  ErrorCodes,
  failure,
  success,
  type EditionSlug,
  type OrderConfirmationDTO,
  type OrderFormDTO,
  type OrderPricingSummary,
  type Result,
} from './types';

export const ORDERS_STORAGE_KEY = 'loc-xuan-2027-orders';
const VN_PHONE_REGEX = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function computeCorporateDiscount(orderType: 'personal' | 'corporate', quantity: number): number {
  if (orderType !== 'corporate') return quantity >= 5 ? 5 : 0;
  if (quantity >= 100) return 18;
  if (quantity >= 50) return 14;
  if (quantity >= 20) return 10;
  if (quantity >= 10) return 6;
  return 0;
}

/**
 * Single authoritative pricing calculation shared by live UI preview and order submission
 * so displayed totals and saved confirmation summaries always match exactly.
 */
export function computeOrderPricing(
  editionId: EditionSlug,
  orderType: 'personal' | 'corporate',
  quantity: number,
): OrderPricingSummary {
  const edRes = catalogService.getEditionById(editionId);
  const unitPriceVnd = edRes.ok ? edRes.data.priceVnd : 1850000;
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1;
  const discountPercent = computeCorporateDiscount(orderType, safeQty);
  const subtotalVnd = unitPriceVnd * safeQty;
  const finalTotalVnd = Math.round(subtotalVnd * (1 - discountPercent / 100));

  return {
    editionName: edRes.ok ? edRes.data.name : 'Sơn Son Hồng Phúc',
    unitPriceVnd,
    unitPriceFormatted: formatVnd(unitPriceVnd),
    discountPercent,
    subtotalVnd,
    subtotalFormatted: formatVnd(subtotalVnd),
    finalTotalVnd,
    finalTotalFormatted: formatVnd(finalTotalVnd),
  };
}

export function maskPhoneForDisplay(rawPhone: string): string {
  const clean = rawPhone.replace(/[\s.-]/g, '');
  if (clean.length < 7) return clean;
  return `${clean.slice(0, 4)} *** ${clean.slice(-3)}`;
}

function parseStoredOrderSummaries(raw: string | null): OrderConfirmationDTO[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is OrderConfirmationDTO =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as OrderConfirmationDTO).orderCode === 'string' &&
            typeof (item as OrderConfirmationDTO).editionName === 'string' &&
            typeof (item as OrderConfirmationDTO).quantity === 'number',
        ),
    );
  } catch {
    return [];
  }
}

export const orderService = {
  validate(payload: OrderFormDTO): Record<string, string> {
    const errors: Record<string, string> = {};

    const cleanName = payload.customerName.trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      errors.customerName = 'Vui lòng nhập họ tên đầy đủ (2 đến 80 ký tự).';
    }

    const cleanPhone = payload.phone.replace(/[\s.-]/g, '');
    if (!VN_PHONE_REGEX.test(cleanPhone)) {
      errors.phone = 'Số điện thoại Việt Nam chưa hợp lệ (vd: 0912345678).';
    }

    const cleanEmail = payload.email.trim();
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      errors.email = 'Địa chỉ email chưa đúng định dạng.';
    }

    if (payload.orderType === 'corporate') {
      if (!payload.companyName || payload.companyName.trim().length < 2) {
        errors.companyName = 'Vui lòng nhập tên doanh nghiệp hoặc tổ chức.';
      }
      if (!Number.isInteger(payload.quantity) || payload.quantity < 5 || payload.quantity > 2000) {
        errors.quantity = 'Đơn quà doanh nghiệp nhận từ 5 đến 2.000 hộp.';
      }
    } else if (!Number.isInteger(payload.quantity) || payload.quantity < 1 || payload.quantity > 50) {
      errors.quantity = 'Số lượng đặt cá nhân từ 1 đến 50 hộp.';
    }

    if (payload.address.trim().length < 8) {
      errors.address = 'Vui lòng nhập địa chỉ giao hàng chi tiết (tối thiểu 8 ký tự).';
    }

    if (payload.giftMessage.length > 260) {
      errors.giftMessage = 'Lời chúc tối đa 260 ký tự để in đẹp trên thiệp giấy dó.';
    }

    return errors;
  },

  submitOrder(payload: OrderFormDTO): Result<OrderConfirmationDTO> {
    const fieldErrors = this.validate(payload);
    if (Object.keys(fieldErrors).length > 0) {
      return failure(
        'Vui lòng kiểm tra lại các thông tin còn thiếu hoặc chưa đúng định dạng.',
        ErrorCodes.VALIDATION_ERROR,
        fieldErrors,
      );
    }

    const editionRes = catalogService.getEditionById(payload.editionId);
    if (!editionRes.ok) {
      return failure(editionRes.error, editionRes.code);
    }

    const pricing = computeOrderPricing(payload.editionId, payload.orderType, payload.quantity);
    const randomSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const orderCode = `LX27-${payload.orderType === 'corporate' ? 'DN' : 'CN'}-${randomSuffix}`;

    // Persist confirmation summary only (never expand PII with full address/email/company/giftMessage)
    const confirmation: OrderConfirmationDTO = {
      orderCode,
      createdAtIso: new Date().toISOString(),
      editionName: pricing.editionName,
      quantity: payload.quantity,
      unitPriceVnd: pricing.unitPriceVnd,
      discountPercent: pricing.discountPercent,
      totalPriceVnd: pricing.finalTotalVnd,
      formattedTotal: pricing.finalTotalFormatted,
      customerName: payload.customerName.trim(),
      phone: payload.phone.replace(/[\s.-]/g, ''),
      orderType: payload.orderType,
    };

    try {
      const storage = window.localStorage;
      const existing = parseStoredOrderSummaries(storage.getItem(ORDERS_STORAGE_KEY));
      const next = [confirmation, ...existing].slice(0, 12);
      const serialized = JSON.stringify(next);
      storage.setItem(ORDERS_STORAGE_KEY, serialized);
      // Verify actual persistence (guards mocked/disabled storage that silently drops writes)
      const readBack = storage.getItem(ORDERS_STORAGE_KEY);
      if (!readBack || !readBack.includes(orderCode)) {
        return failure(
          'Trình duyệt không cho phép lưu tóm tắt thư vào bộ nhớ cục bộ. Nội dung bạn vừa viết vẫn được giữ nguyên để thử lại.',
          ErrorCodes.STORAGE_ERROR,
        );
      }
    } catch {
      return failure(
        'Không thể lưu tóm tắt thư trên trình duyệt này (bộ nhớ cục bộ bị tắt, chế độ ẩn danh hoặc đã đầy). Dữ liệu bạn nhập vẫn được giữ nguyên — hãy thử lại sau khi bật bộ nhớ trình duyệt.',
        ErrorCodes.STORAGE_ERROR,
      );
    }

    return success(confirmation);
  },

  listRecentOrders(): Result<OrderConfirmationDTO[]> {
    try {
      const parsed = parseStoredOrderSummaries(window.localStorage.getItem(ORDERS_STORAGE_KEY));
      return success(parsed);
    } catch {
      return success([]);
    }
  },
};
