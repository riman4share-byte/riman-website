import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from '../../lib/gsap';

/**
 * Gold thread scroll progress: a hairline at the very top of the viewport
 * that draws itself as the visitor moves down the page, like thread being
 * pulled through fabric. Scrubbed by ScrollTrigger so it tracks Lenis
 * exactly. Hidden for reduced-motion (pure decoration).
 */
export default function ThreadProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      try {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          ref.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
          },
        );
      });
      return () => mm.revert();
      } catch {
        return undefined; // decoration only; never crash the page
      }
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2px] origin-left rtl:origin-right scale-x-0 bg-gradient-to-r from-terracotta via-brass-light to-terracotta"
    />
  );
}
