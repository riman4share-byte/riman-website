import { useRef, type ReactNode } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap, SplitText } from '../../lib/gsap';
import { useLanguage } from '../../contexts/LanguageContext';

/**
 * Headline reveal with GSAP SplitText: words rise from behind a mask, line
 * by line, like embroidery appearing stitch by stitch. Falls back to plain
 * rendering for Arabic (splitting breaks letter joining) and for
 * prefers-reduced-motion. Text stays real text in the DOM for SEO/a11y —
 * SplitText preserves aria-label on the parent.
 */
export default function SplitReveal({
  children,
  className = '',
  as: Tag = 'h2',
}: {
  children: ReactNode;
  className?: string;
  as?: 'h2' | 'h3' | 'p';
}) {
  const ref = useRef<HTMLElement | null>(null);
  const { language } = useLanguage();

  useGSAP(
    () => {
      if (language === 'ar' || !ref.current) return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const split = SplitText.create(ref.current!, {
          type: 'lines,words',
          mask: 'lines',
          linesClass: 'split-line',
        });
        gsap.from(split.words, {
          yPercent: 110,
          duration: 0.9,
          stagger: 0.045,
          ease: 'power3.out',
          scrollTrigger: { trigger: ref.current, start: 'top 85%', once: true },
        });
        return () => split.revert();
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [language] },
  );

  const setRef = (el: HTMLElement | null) => {
    ref.current = el;
  };

  return (
    <Tag ref={setRef as never} className={className}>
      {children}
    </Tag>
  );
}
