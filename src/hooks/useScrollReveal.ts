import { useEffect } from 'react';

/**
 * Progressive Enhancement Scroll Reveal Observer (§20, hardened in LX-V2-HANDOFF-06).
 * - Adds .lx-js-ready to root so content stays 100% visible if JS never initializes.
 * - Observes existing AND dynamically mounted `[data-reveal]` nodes (via MutationObserver)
 *   so interactive filter/tab switches never leave newly inserted cards stuck at opacity: 0.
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

    const registerNode = (el: HTMLElement) => {
      if (el.classList.contains('is-revealed')) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add('is-revealed');
      } else {
        observer.observe(el);
      }
    };

    for (const el of nodes) {
      registerNode(el);
    }

    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const added of Array.from(m.addedNodes)) {
          if (!(added instanceof HTMLElement)) continue;
          if (added.hasAttribute('data-reveal')) {
            registerNode(added);
          }
          added.querySelectorAll<HTMLElement>('[data-reveal]').forEach(registerNode);
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      observer.disconnect();
    };
  }, [enabled]);
}
