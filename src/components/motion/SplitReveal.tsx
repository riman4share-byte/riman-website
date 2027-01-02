import { useRef, type ReactNode } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap, SplitText } from '../../lib/gsap';
import { useLanguage } from '../../contexts/LanguageContext';
import MotionBoundary from './MotionBoundary';

/**
 * Headline reveal with GSAP SplitText: words rise from behind a mask, line
 * by line, like embroidery appearing stitch by stitch. Falls back to plain
 * rendering for Arabic (splitting breaks letter joining) and for
 * prefers-reduced-motion. Text stays real text in the DOM for SEO/a11y —
 * SplitText preserves aria-label on the parent.
 */
function SplitRevealInner({
  children,
  className = '',
  as: Tag = 'h2',
}: {
  children: ReactNode;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
}) {
  const ref = useRef<HTMLElement | null>(null);
  const { language } = useLanguage();

  useGSAP(
    () => {
      try {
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
      } catch {
        // SplitText unavailable: headline stays plain readable text.
        return undefined;
      }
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

export default function SplitReveal(props: {
  children: ReactNode;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
}) {
  const Tag = props.as ?? 'h2';
  return (
    <MotionBoundary fallback={<Tag className={props.className}>{props.children}</Tag>}>
      <SplitRevealInner {...props} />
    </MotionBoundary>
  );
}
