import { catalogService } from './catalogService';
import { formatVnd } from './catalogData';
import {
  ErrorCodes,
  failure,
  success,
  type OrderConfirmationDTO,
  type OrderFormDTO,
  type Result,
} from './types';

const ORDERS_STORAGE_KEY = 'loc-xuan-2027-orders';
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
      return failure('Vui lòng kiểm tra lại các thông tin đặt quà.', ErrorCodes.VALIDATION_ERROR, fieldErrors);
    }

    const editionRes = catalogService.getEditionById(payload.editionId);
    if (!editionRes.ok) {
      return failure(editionRes.error, editionRes.code);
    }

    const edition = editionRes.data;
    const discountPercent = computeCorporateDiscount(payload.orderType, payload.quantity);
    const gross = edition.priceVnd * payload.quantity;
    const totalPriceVnd = Math.round(gross * (1 - discountPercent / 100));

    const randomSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const orderCode = `LX27-${payload.orderType === 'corporate' ? 'DN' : 'CN'}-${randomSuffix}`;

    const confirmation: OrderConfirmationDTO = {
      orderCode,
      createdAtIso: new Date().toISOString(),
      editionName: edition.name,
      quantity: payload.quantity,
      unitPriceVnd: edition.priceVnd,
      discountPercent,
      totalPriceVnd,
      formattedTotal: formatVnd(totalPriceVnd),
      customerName: payload.customerName.trim(),
      phone: payload.phone.replace(/[\s.-]/g, ''),
      orderType: payload.orderType,
    };

    try {
      const existingRaw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
      const existing: OrderConfirmationDTO[] = existingRaw ? JSON.parse(existingRaw) : [];
      existing.unshift(confirmation);
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(existing.slice(0, 12)));
    } catch {
      // Non-fatal if storage unavailable
    }

    return success(confirmation);
  },

  listRecentOrders(): Result<OrderConfirmationDTO[]> {
    try {
      const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
      const parsed: OrderConfirmationDTO[] = raw ? JSON.parse(raw) : [];
      return success(parsed);
    } catch {
      return success([]);
    }
  },
};
