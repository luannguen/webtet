import { useEffect } from 'react';

/**
 * Progressive Enhancement Scroll Reveal Observer (§20).
 * - Adds .lx-js-ready to root so content stays 100% visible if JS never initializes.
 * - Immediately reveals anything already in or above the viewport, and gracefully reveals
 *   elements as they enter the viewport.
 */
export function useScrollReveal(enabled: boolean): void {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const root = document.documentElement;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));

    if (!enabled) {
      root.classList.remove('lx-js-ready');
      nodes.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    root.classList.add('lx-js-ready');

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            const delay = el.dataset.revealDelay;
            if (delay) {
              el.style.transitionDelay = `${delay}ms`;
            }
            el.classList.add('is-revealed');
            observer.unobserve(el);
          }
        }
      },
      { threshold: 0.02, rootMargin: '0px 0px 90px 0px' },
    );

    for (const el of nodes) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add('is-revealed');
      } else {
        observer.observe(el);
      }
    }

    return () => {
      observer.disconnect();
    };
  }, [enabled]);
}
