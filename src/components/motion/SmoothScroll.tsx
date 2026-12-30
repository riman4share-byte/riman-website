import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from '../../lib/gsap';

/**
 * Lenis smooth scroll, driven by GSAP's ticker so ScrollTrigger reveals and
 * the scroll position share one clock (no frame drift between them).
 *
 * Deliberately NOT enabled on touch devices: native momentum scrolling on
 * phones is already excellent, and smoothing it only adds lag between finger
 * and page. Also disabled for prefers-reduced-motion. Route changes jump straight to
 * the top — a smoothed glide to the top of a new page reads as a bug.
 */
export default function SmoothScroll() {
  const { pathname, hash } = useLocation();
  const lenisRef = useRef<Lenis | null>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    try {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;

    const lenis = new Lenis({
      lerp: 0.09, // weighted, silk-like; lower = heavier
      smoothWheel: true,
      anchors: { offset: -96 }, // clear the fixed header
      prevent: (node) => node.hasAttribute('data-lenis-prevent'),
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
    } catch {
      return undefined; // native scroll remains; decoration only
    }
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (hash) return; // in-page anchor: Lenis/native handling owns it
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true, force: true });
    } else {
      window.scrollTo(0, 0);
    }
    // Page height changed under ScrollTrigger; recalc reveal positions.
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [pathname, hash]);

  return null;
}
