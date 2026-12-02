import React, { useEffect, useRef, useState } from 'react';
import { HeritageIcon } from '@asset/icons/icons';
import type { QualityLevel } from '@animation/index';

interface HeritageNavbarProps {
  isMotionActive: boolean;
  quality: QualityLevel;
  onToggleMotion: () => void;
  onChangeQuality: (q: QualityLevel) => void;
  onOrderClick: () => void;
}

const NAV_ITEMS = [
  { href: '#y-nghia', label: 'Ý nghĩa' },
  { href: '#bo-suu-tap', label: 'Bộ sưu tập' },
  { href: '#ben-trong-hop', label: 'Bên trong hộp' },
  { href: '#phong-vi', label: 'Đặc sản' },
  { href: '#phong-tuc', label: 'Phong tục' },
] as const;

const QUALITY_LABELS_VI: Record<QualityLevel, string> = {
  high: 'Cao',
  balanced: 'Cân bằng',
  low: 'Nhẹ',
  static: 'Tĩnh',
};

export const HeritageNavbar: React.FC<HeritageNavbarProps> = ({
  isMotionActive,
  quality,
  onToggleMotion,
  onChangeQuality,
  onOrderClick,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
      const ids = NAV_ITEMS.map((i) => i.href.slice(1));
      let current = '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.getBoundingClientRect().top;
          if (top <= 160) current = id;
        }
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Topmost modal precedence: never close nav drawer simultaneously while OrderLetterDialog (or lazy boundary) is open
      if (document.querySelector('dialog[open], [data-lx-topmost-modal="true"]')) return;
      e.preventDefault();
      setMobileOpen(false);
      window.requestAnimationFrame(() => {
        mobileMenuBtnRef.current?.focus({ preventScroll: true });
      });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-[#E9B84D]/35 bg-[#2E0407]/95 shadow-[0_12px_32px_rgba(14,2,3,0.72)] backdrop-blur-md'
          : 'bg-gradient-to-b from-[#260306]/88 via-[#260306]/40 to-transparent'
      }`}
    >
      <div className="mx-auto flex h-18 w-full max-w-[1680px] items-center justify-between gap-2 px-3.5 sm:gap-4 sm:px-6 lg:px-[6.5vw] xl:px-[8.5vw]">
        {/* Brand Monogram & Wordmark */}
        <a
          href="#top"
          className="group inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap text-[#FFE4A0] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFE4A0]"
          aria-label="Lộc Xuân 2027 - Về đầu trang"
        >
          <HeritageIcon.Monogram
            size={34}
            className="shrink-0 text-[#E9B84D] transition-transform duration-300 group-hover:scale-105"
          />
          <span
            className="whitespace-nowrap text-lg font-semibold tracking-wide text-[#FFF1D6] sm:text-xl"
            style={{ fontFamily: 'var(--lx-font-display)' }}
          >
            Lộc Xuân
          </span>
        </a>

        {/* Desktop Navigation */}
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-7 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.href.slice(1);
            return (
              <a
                key={item.href}
                href={item.href}
                className={`relative py-2 text-sm font-medium transition-colors ${
                  isActive ? 'text-[#FFE4A0]' : 'text-[#FFF1D6]/82 hover:text-[#FFE4A0]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#E9B84D]" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Actions: Accessibility Motion Toggle + Primary Golden CTA */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onToggleMotion}
            className="inline-flex h-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#E9B84D]/32 bg-[#2B0406]/85 px-2.5 py-2 text-xs font-medium text-[#FFF1D6]/90 transition hover:border-[#E9B84D]/75 hover:text-[#FFE4A0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0] sm:px-3.5"
            aria-pressed={isMotionActive}
            title={isMotionActive ? 'Tạm dừng hiệu ứng chuyển động' : 'Bật lại hiệu ứng chuyển động'}
          >
            {isMotionActive ? (
              <HeritageIcon.MotionActive size={16} className="shrink-0 text-[#E9B84D]" />
            ) : (
              <HeritageIcon.MotionPaused size={16} className="shrink-0 text-[#FFF1D6]/65" />
            )}
            <span className="hidden whitespace-nowrap sm:inline">
              {isMotionActive ? 'Hiệu ứng: Bật' : 'Hiệu ứng: Tắt'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOrderClick();
            }}
            data-nav-order-cta="true"
            className="lx-cta-primary mat-imperial-gold inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#350507] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0] sm:gap-2 sm:px-5 sm:text-xs sm:tracking-[0.1em]"
          >
            <HeritageIcon.ShoppingBag size={15} className="shrink-0" />
            <span>Đặt Quà</span>
          </button>

          {/* Mobile Drawer Trigger (Strict >= 44x44px touch target) */}
          <button
            ref={mobileMenuBtnRef}
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[#E9B84D]/40 bg-[#350507] text-[#FFE4A0] lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu điều hướng'}
          >
            {mobileOpen ? <HeritageIcon.CloseOrnate size={20} /> : <HeritageIcon.MenuScroll size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (100% solid lacquer surface so hero copy never bleeds through) */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[#E9B84D]/35 bg-[#220305] px-4 pb-6 pt-4 shadow-[0_24px_48px_rgba(0,0,0,0.92)] lg:hidden"
        >
          <nav aria-label="Điều hướng di động" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-base font-medium text-[#FFF1D6] hover:bg-[#5E0A0E]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 border-t border-[#E9B84D]/20 pt-4">
            <p className="mb-2 text-xs uppercase tracking-[0.12em] text-[#E9B84D]">
              Mức hiệu ứng thiết bị
            </p>
            <div className="grid grid-cols-4 gap-2">
              {(['high', 'balanced', 'low', 'static'] as QualityLevel[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onChangeQuality(q)}
                  aria-pressed={quality === q}
                  className={`min-h-[44px] rounded-lg border text-xs font-medium transition ${
                    quality === q
                      ? 'border-[#FFE4A0] bg-[#E9B84D] text-[#350507]'
                      : 'border-[#E9B84D]/25 bg-[#3B0609] text-[#FFF1D6]/85 hover:border-[#E9B84D]/65'
                  }`}
                >
                  {QUALITY_LABELS_VI[q]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
