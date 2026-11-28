import React, { Component, Suspense, useEffect, useRef } from 'react';
import { HeritageIcon } from '@asset/icons/icons';

/**
 * Lightweight accessible loading & error/retry boundary for lazy-loaded `OrderLetterDialog`.
 * STRICT ZERO-LEAK CONTRACT: Imports ZERO letter fonts, ZERO letter imagery, ZERO letter CSS,
 * and ZERO `OrderLetterDialog` modules so initial Hero load stays at 0 letter bytes!
 */

interface LoadingOverlayProps {
  onCancel: () => void;
}

const OrderLetterLoadingOverlay: React.FC<LoadingOverlayProps> = ({ onCancel }) => {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus cancel button cleanly so keyboard users can immediately escape a slow network load
    const raf = window.requestAnimationFrame(() => {
      cancelBtnRef.current?.focus({ preventScroll: true });
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lx-letter-loading-title"
      aria-busy="true"
      data-lx-topmost-modal="true"
      data-letter-lazy-state="loading"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#180305]/82 p-4 backdrop-blur-sm"
    >
      <div className="mat-lacquer-surface relative w-full max-w-md rounded-3xl border border-[#E9B84D]/45 p-7 text-center shadow-[0_24px_56px_rgba(10,1,3,0.85)]">
        <div
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E9B84D]/55 bg-[#46070B]"
        >
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#E9B84D]/30 border-t-[#FFE4A0]" />
        </div>
        <h2
          id="lx-letter-loading-title"
          className="mt-4 text-xl font-semibold text-[#FFE4A0]"
          style={{ fontFamily: 'var(--lx-font-display)' }}
        >
          Đang mở phong thư giấy dó…
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#FFF1D6]/82">
          Đang tải hộp thư đặt quà Lộc Xuân. Bạn có thể đóng bất kỳ lúc nào mà không mất vị trí đang xem.
        </p>
        <div className="mt-6 flex justify-center">
          <button
            ref={cancelBtnRef}
            type="button"
            data-letter-loading-cancel="true"
            onClick={onCancel}
            className="lx-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2 text-xs font-semibold uppercase tracking-[0.1em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
          >
            <HeritageIcon.CloseOrnate size={14} />
            <span>Hủy mở thư</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ErrorModalProps {
  onRetry: () => void;
  onClose: () => void;
}

const OrderLetterErrorModal: React.FC<ErrorModalProps> = ({ onRetry, onClose }) => {
  const retryBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      retryBtnRef.current?.focus({ preventScroll: true });
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [onClose]);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="lx-letter-error-title"
      aria-describedby="lx-letter-error-desc"
      data-lx-topmost-modal="true"
      data-letter-lazy-state="error"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#180305]/76 p-4 backdrop-blur-[3px]"
    >
      <div className="mat-lacquer-surface relative w-full max-w-md rounded-3xl border border-[#E9B84D]/55 p-7 text-center shadow-[0_24px_56px_rgba(10,1,3,0.88)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông báo lỗi tải thư"
          className="absolute right-3.5 top-3.5 flex h-11 w-11 items-center justify-center rounded-full border border-[#E9B84D]/40 bg-[#250305]/85 text-[#FFE4A0] transition hover:border-[#FFE4A0] hover:bg-[#6B0C11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
        >
          <HeritageIcon.CloseOrnate size={16} />
        </button>

        <div
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E9B84D]/55 bg-[#6B0C11] text-[#FFE4A0]"
        >
          <HeritageIcon.ShoppingBag size={20} />
        </div>

        <h2
          id="lx-letter-error-title"
          className="mt-4 text-xl font-semibold text-[#FFE4A0]"
          style={{ fontFamily: 'var(--lx-font-display)' }}
        >
          Chưa thể tải phong thư đặt quà
        </h2>
        <p id="lx-letter-error-desc" className="mt-2.5 text-sm leading-relaxed text-[#FFF1D6]/85">
          Kết nối mạng tạm gián đoạn hoặc tệp hộp thư giấy dó chưa sẵn sàng. Phiên bản hộp quà và nội dung bạn đang nhập vẫn được giữ nguyên.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            ref={retryBtnRef}
            type="button"
            data-letter-retry="true"
            onClick={onRetry}
            className="lx-cta-primary mat-imperial-gold inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-[#350507] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
          >
            <span>Thử tải lại</span>
          </button>
          <button
            type="button"
            data-letter-error-close="true"
            onClick={onClose}
            className="lx-btn-secondary inline-flex min-h-[44px] items-center justify-center rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
          >
            <span>Đóng lại</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface BoundaryProps {
  retryAttempt: number;
  onRetry: () => void;
  onClose: () => void;
  onLoadErrorChange: (hasError: boolean) => void;
  children: React.ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class OrderLetterErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: unknown) {
    // Immediately release Hero overlay pause so Hero never stays frozen on chunk load failure!
    this.props.onLoadErrorChange(true);
  }

  componentDidUpdate(prevProps: BoundaryProps) {
    if (prevProps.retryAttempt !== this.props.retryAttempt && this.state.hasError) {
      this.setState({ hasError: false });
      this.props.onLoadErrorChange(false);
    }
  }

  componentWillUnmount() {
    if (this.state.hasError) {
      this.props.onLoadErrorChange(false);
    }
  }

  private handleRetryClick = () => {
    this.setState({ hasError: false });
    this.props.onLoadErrorChange(false);
    this.props.onRetry();
  };

  render() {
    if (this.state.hasError) {
      return <OrderLetterErrorModal onRetry={this.handleRetryClick} onClose={this.props.onClose} />;
    }
    return this.props.children;
  }
}

export interface OrderLetterLazyBoundaryProps {
  retryAttempt: number;
  onRetry: () => void;
  onClose: () => void;
  onLoadErrorChange: (hasError: boolean) => void;
  children: React.ReactNode;
}

export const OrderLetterLazyBoundary: React.FC<OrderLetterLazyBoundaryProps> = ({
  retryAttempt,
  onRetry,
  onClose,
  onLoadErrorChange,
  children,
}) => (
  <OrderLetterErrorBoundary
    retryAttempt={retryAttempt}
    onRetry={onRetry}
    onClose={onClose}
    onLoadErrorChange={onLoadErrorChange}
  >
    <Suspense fallback={<OrderLetterLoadingOverlay onCancel={onClose} />}>
      {children}
    </Suspense>
  </OrderLetterErrorBoundary>
);
