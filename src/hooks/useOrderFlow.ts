import { useCallback, useMemo, useState } from 'react';
import { computeCorporateDiscount, orderService } from '@/services/orderService';
import { catalogService } from '@/services/catalogService';
import { formatVnd } from '@/services/catalogData';
import type { EditionSlug, OrderConfirmationDTO, OrderFormDTO, ToastNotice } from '@/services/types';

const INITIAL_FORM: OrderFormDTO = {
  orderType: 'personal',
  editionId: 'son-son',
  quantity: 2,
  customerName: '',
  phone: '',
  email: '',
  companyName: '',
  address: '',
  deliveryBatch: 'dot-2',
  giftMessage: 'Chúc Xuân Đinh Mùi 2027 An Khang Thịnh Vượng, Vạn Sự Như Ý.',
};

export function useOrderFlow() {
  const [form, setForm] = useState<OrderFormDTO>(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<OrderConfirmationDTO | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderConfirmationDTO[]>(() => {
    const res = orderService.listRecentOrders();
    return res.ok ? res.data : [];
  });
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateField = useCallback(<K extends keyof OrderFormDTO>(key: K, value: OrderFormDTO[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const startOrderFor = useCallback(
    (editionId: EditionSlug, orderType: 'personal' | 'corporate' = 'personal') => {
      setConfirmation(null);
      setForm((prev) => ({
        ...prev,
        editionId,
        orderType,
        quantity: orderType === 'corporate' ? Math.max(20, prev.quantity) : Math.min(10, Math.max(1, prev.quantity)),
      }));
      const target = document.getElementById('dat-qua');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      pushToast(
        orderType === 'corporate'
          ? 'Đã chuyển sang biểu mẫu ưu đãi Quà Doanh Nghiệp.'
          : 'Đã chọn hộp quà vào phiếu đặt Lộc Xuân 2027.',
        'info',
      );
    },
    [pushToast],
  );

  const pricingSummary = useMemo(() => {
    const edRes = catalogService.getEditionById(form.editionId);
    const unitPrice = edRes.ok ? edRes.data.priceVnd : 1850000;
    const discountPercent = computeCorporateDiscount(form.orderType, form.quantity);
    const subtotal = unitPrice * Math.max(1, form.quantity);
    const finalTotal = Math.round(subtotal * (1 - discountPercent / 100));
    return {
      editionName: edRes.ok ? edRes.data.name : 'Sơn Son Hồng Phúc',
      unitPriceFormatted: formatVnd(unitPrice),
      discountPercent,
      subtotalFormatted: formatVnd(subtotal),
      finalTotalFormatted: formatVnd(finalTotal),
    };
  }, [form.editionId, form.orderType, form.quantity]);

  const submit = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      setIsSubmitting(true);
      const res = orderService.submitOrder(form);
      setIsSubmitting(false);

      if (!res.ok) {
        setFieldErrors(res.fieldErrors ?? {});
        pushToast(res.error, 'error');
        return;
      }

      setFieldErrors({});
      setConfirmation(res.data);
      const listRes = orderService.listRecentOrders();
      if (listRes.ok) setRecentOrders(listRes.data);
      pushToast(`Đặt quà thành công · Mã đơn ${res.data.orderCode}`, 'success');
    },
    [form, pushToast],
  );

  const resetConfirmation = useCallback(() => {
    setConfirmation(null);
  }, []);

  return {
    form,
    fieldErrors,
    isSubmitting,
    confirmation,
    recentOrders,
    pricingSummary,
    toasts,
    updateField,
    startOrderFor,
    submit,
    resetConfirmation,
    pushToast,
    dismissToast,
  };
}
