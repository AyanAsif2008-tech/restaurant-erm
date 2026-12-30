import { useEffect } from 'react';

const TARGETS = 'main > *, main section, aside, main ul.grid > li';

/** Fades each section in as it scrolls into view. */
export function useReveal() {
  useEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const seen = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        e.target.style.animationDelay = `${Math.min(i, 6) * 45}ms`;
        e.target.dataset.reveal = 'in';
        seen.unobserve(e.target);
      });
    });
    const scan = () => document.querySelectorAll(TARGETS).forEach((el) => {
      if (el.dataset.reveal || el.closest('[role="dialog"]')) return;
      el.dataset.reveal = 'wait';
      seen.observe(el);
    });
    scan();
    const added = new MutationObserver(scan);
    added.observe(document.body, { childList: true, subtree: true });
    return () => { seen.disconnect(); added.disconnect(); document.querySelectorAll('[data-reveal="wait"]').forEach((el) => delete el.dataset.reveal); };
  }, []);
}
