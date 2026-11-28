import { useCallback, useMemo, useRef, useState } from 'react';
import { computeOrderPricing, orderService } from '@/services/orderService';
import {
  ErrorCodes,
  failure,
  type EditionSlug,
  type OrderConfirmationDTO,
  type OrderFormDTO,
  type Result,
  type ToastNotice,
} from '@/services/types';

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
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [form, setForm] = useState<OrderFormDTO>(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<OrderConfirmationDTO | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderConfirmationDTO[]>(() => {
    const res = orderService.listRecentOrders();
    return res.ok ? res.data : [];
  });
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  // Synchronous in-flight guard (React state alone cannot stop same-tick double clicks)
  const submittingRef = useRef(false);
  const openerElRef = useRef<HTMLElement | null>(null);
  const savedScrollYRef = useRef<number>(0);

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
    setStorageError(null);
    setForm((prev) => {
      if (key === 'orderType') {
        const nextType = value as 'personal' | 'corporate';
        const nextQty =
          nextType === 'corporate'
            ? prev.quantity < 5
              ? 20
              : Math.min(2000, prev.quantity)
            : prev.quantity > 50
              ? 2
              : Math.max(1, prev.quantity);
        return { ...prev, orderType: nextType, quantity: nextQty };
      }
      return { ...prev, [key]: value };
    });
    setFieldErrors((prev) => {
      if (!prev[key] && !(key === 'orderType' && (prev.companyName || prev.quantity))) return prev;
      const next = { ...prev };
      delete next[key];
      if (key === 'orderType') {
        delete next.companyName;
        delete next.quantity;
      }
      return next;
    });
  }, []);

  /**
   * Opens the single OrderLetterDialog at the user's current scroll position (NO scrollIntoView to #dat-qua!).
   * Preserves in-memory draft fields while applying the explicitly selected edition and orderType.
   */
  const startOrderFor = useCallback(
    (editionId: EditionSlug, orderType: 'personal' | 'corporate' = 'personal') => {
      if (typeof window !== 'undefined') {
        savedScrollYRef.current = window.scrollY;
      }
      if (
        typeof document !== 'undefined' &&
        document.activeElement instanceof HTMLElement &&
        document.activeElement !== document.body
      ) {
        openerElRef.current = document.activeElement;
      }
      setConfirmation(null);
      setStorageError(null);
      setFieldErrors({});
      setForm((prev) => ({
        ...prev,
        editionId,
        orderType,
        quantity:
          orderType === 'corporate'
            ? prev.quantity < 5
              ? 20
              : Math.min(2000, prev.quantity)
            : prev.quantity > 50
              ? 2
              : Math.max(1, prev.quantity),
      }));
      setIsDialogOpen(true);
    },
    [],
  );

  const closeDialog = useCallback(() => {
    setIsDialogOpen(false);
    const targetScrollY = savedScrollYRef.current;
    // Restore exact focus & scroll position without jumping the page
    const opener = openerElRef.current;
    window.requestAnimationFrame(() => {
      const focusTarget =
        opener && opener.isConnected
          ? opener
          : document.querySelector<HTMLElement>('[data-nav-order-cta="true"]');
      if (focusTarget) {
        try {
          focusTarget.focus({ preventScroll: true });
        } catch {
          focusTarget.focus();
        }
      }
      if (typeof window !== 'undefined' && Math.abs(window.scrollY - targetScrollY) > 1) {
        window.scrollTo({ top: targetScrollY, behavior: 'instant' as ScrollBehavior });
      }
    });
  }, []);

  const pricingSummary = useMemo(
    () => computeOrderPricing(form.editionId, form.orderType, form.quantity),
    [form.editionId, form.orderType, form.quantity],
  );

  const submit = useCallback(
    (e?: React.FormEvent): Result<OrderConfirmationDTO> => {
      e?.preventDefault();
      if (submittingRef.current) {
        return failure('Đang xử lý lưu thư, vui lòng đợi trong giây lát.', ErrorCodes.VALIDATION_ERROR);
      }

      submittingRef.current = true;
      setIsSubmitting(true);
      setStorageError(null);

      let succeeded = false;
      try {
        const res = orderService.submitOrder(form);
        if (!res.ok) {
          if (res.code === ErrorCodes.STORAGE_ERROR) {
            setFieldErrors({});
            setStorageError(res.error);
          } else {
            setFieldErrors(res.fieldErrors ?? {});
          }
          pushToast(res.error, 'error');
          return res;
        }

        succeeded = true;
        setFieldErrors({});
        setStorageError(null);
        setConfirmation(res.data);
        const listRes = orderService.listRecentOrders();
        if (listRes.ok) setRecentOrders(listRes.data);
        pushToast(
          `Đã lưu tóm tắt trên thiết bị (bản demo) · Mã ${res.data.orderCode} · Chưa gửi đến Lộc Xuân.`,
          'success',
        );
        return res;
      } finally {
        setIsSubmitting(false);
        // Hold short synchronous cooldown ONLY after a verified save so same-tick double-clicks never write twice;
        // release immediately on validation or storage errors so the user can fix & retry without lockout.
        if (succeeded) {
          window.setTimeout(() => {
            submittingRef.current = false;
          }, 400);
        } else {
          submittingRef.current = false;
        }
      }
    },
    [form, pushToast],
  );

  const resetConfirmation = useCallback(() => {
    setConfirmation(null);
    setStorageError(null);
  }, []);

  return {
    isDialogOpen,
    form,
    fieldErrors,
    storageError,
    isSubmitting,
    confirmation,
    recentOrders,
    pricingSummary,
    toasts,
    updateField,
    startOrderFor,
    closeDialog,
    submit,
    resetConfirmation,
    pushToast,
    dismissToast,
  };
}
