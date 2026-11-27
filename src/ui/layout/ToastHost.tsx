import React from 'react';
import { HeritageIcon } from '@asset/icons/icons';
import type { ToastNotice } from '@/services/types';

interface ToastHostProps {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}

export const ToastHost: React.FC<ToastHostProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex max-w-sm flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const toneStyles =
          t.tone === 'success'
            ? 'border-[#FFE4A0]/60 bg-[#10453E]/96 text-[#FFF1D6]'
            : t.tone === 'error'
              ? 'border-[#F48B9B]/70 bg-[#5C080D]/96 text-[#FFF1D6]'
              : 'border-[#E9B84D]/55 bg-[#350507]/96 text-[#FFF1D6]';

        return (
          <div
            key={t.id}
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-[0_14px_34px_rgba(12,2,3,0.75)] ${toneStyles}`}
          >
            <div className="flex items-center gap-2.5">
              <HeritageIcon.CheckSeal size={17} className="shrink-0 text-[#FFE4A0]" />
              <span>{t.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#FFF1D6]/75 hover:bg-black/20 hover:text-[#FFF1D6]"
              aria-label="Đóng thông báo"
            >
              <HeritageIcon.CloseOrnate size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
