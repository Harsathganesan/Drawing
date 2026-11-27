import { useEffect } from 'react';

/**
 * Locks background page scrolling (native + Lenis) while a modal or lightbox is open.
 */
export const useScrollLock = (isLocked) => {
  useEffect(() => {
    if (!isLocked) return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    if (window.__lenis && typeof window.__lenis.stop === 'function') {
      window.__lenis.stop();
    }

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      if (window.__lenis && typeof window.__lenis.start === 'function') {
        window.__lenis.start();
      }
    };
  }, [isLocked]);
};

