export const ErrorCodes = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  STORAGE_ERROR: 'STORAGE_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: ErrorCode; fieldErrors?: Record<string, string> };

export function success<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function failure<T = never>(
  error: string,
  code: ErrorCode,
  fieldErrors?: Record<string, string>,
): Result<T> {
  return { ok: false, error, code, fieldErrors };
}

export type VietnamRegion = 'bac' | 'trung' | 'nam';

export type EditionSlug = 'son-son' | 'ngoc-bich' | 'hoang-kim' | 'tram-huong';

export interface RegionalSpecialtyDTO {
  id: string;
  name: string;
  origin: string;
  region: VietnamRegion;
  regionLabel: string;
  weight: string;
  shortNote: string;
  tastingStory: string;
  craftBadge: string;
  vesselColor: string;
  accentHex: string;
  featuredInHeroBox: boolean;
}

export interface GiftEditionDTO {
  id: EditionSlug;
  name: string;
  subtitle: string;
  poeticMeaning: string;
  priceVnd: number;
  formattedPrice: string;
  itemCount: number;
  includedSpecialtyIds: string[];
  materialTag: string;
  themeBg: string;
  themeAccent: string;
  themeBorder: string;
  imageClosed: string;
  imageStudioClosed: string;
  imageOpened: string;
  unboxStrip: string;
  dimensionsCm: string;
  isSignature: boolean;
}

export interface OrderFormDTO {
  orderType: 'personal' | 'corporate';
  editionId: EditionSlug;
  quantity: number;
  customerName: string;
  phone: string;
  email: string;
  companyName?: string;
  address: string;
  deliveryBatch: 'dot-1' | 'dot-2' | 'dot-3';
  giftMessage: string;
}

export interface OrderConfirmationDTO {
  orderCode: string;
  createdAtIso: string;
  editionName: string;
  quantity: number;
  unitPriceVnd: number;
  discountPercent: number;
  totalPriceVnd: number;
  formattedTotal: string;
  customerName: string;
  phone: string;
  orderType: 'personal' | 'corporate';
}

export interface OrderPricingSummary {
  editionName: string;
  unitPriceVnd: number;
  unitPriceFormatted: string;
  discountPercent: number;
  subtotalVnd: number;
  subtotalFormatted: string;
  finalTotalVnd: number;
  finalTotalFormatted: string;
}

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}
