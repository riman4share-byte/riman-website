import { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import { useFeature } from '../hooks/useFeature';

function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return prefersReduced;
}

export default function ImmersiveUI() {
  const preloaderEnabled = useFeature('preloader');
  const customCursorEnabled = useFeature('customCursor');
  const prefersReducedMotion = usePrefersReducedMotion();
  const location = useLocation();
  const isFirstVisit = useRef(!sessionStorage.getItem('riman_preloader_shown'));
  const saveData = typeof navigator !== 'undefined' &&
    (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const [loading, setLoading] = useState(() => {
    if (preloaderEnabled && isFirstVisit.current && location.pathname === '/') return true;
    return false;
  });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [cursorMode, setCursorMode] = useState<'default' | 'action' | 'heading'>('default');
  const prevCursorMode = useRef<'default' | 'action' | 'heading'>('default');
  const mouseTrackingRef = useRef<number>(0);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  /**
   * The custom cursor is a pointer affordance, so it only exists where a
   * precise pointer exists. `customCursor` now defaults to off, but it can be
   * turned on in settings, and even when on, a phone or tablet would otherwise
   * pay for two window listeners plus a React state update per mousemove frame
   * for a cursor that can never be seen.
   * The CSS side of this was already gated behind `(hover: hover)`; this
   * closes the JS side so the two halves agree.
   */
  const [hasFinePointer, setHasFinePointer] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setHasFinePointer(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  const cursorActive = customCursorEnabled && hasFinePointer;

  useEffect(() => {
    if (!loading) return;
    // Logo composes in ~1.4s, curtain lifts by 1.6s hard cap. First
    // visit per session only; reduced-motion/save-data get a static
    // finished logo for 250ms. Hero renders underneath throughout.
    const duration = prefersReducedMotion || saveData ? 250 : 1500;
    const timer = setTimeout(() => {
      sessionStorage.setItem('riman_preloader_shown', '1');
      isFirstVisit.current = false;
      setLoading(false);
    }, duration);
    return () => clearTimeout(timer);
  }, [loading, prefersReducedMotion, saveData]);

  useEffect(() => {
    if (preloaderEnabled && isFirstVisit.current && location.pathname === '/') {
      setLoading(true);
    }
  }, [location.pathname, preloaderEnabled]);

  // Throttled mouse tracking for custom cursor
  useEffect(() => {
    if (!cursorActive) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (mouseTrackingRef.current) {
        cancelAnimationFrame(mouseTrackingRef.current);
      }
      mouseTrackingRef.current = requestAnimationFrame(() => {
        setMousePos({ x: e.clientX, y: e.clientY });
      });
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      let next: 'default' | 'action' | 'heading' = 'default';
      if (target.closest('h1, h2, h3, .font-heading, [data-heading]')) {
        next = 'heading';
      } else if (target.closest('a, button, [data-hover], input, select, textarea')) {
        next = 'action';
      }
      if (next !== prevCursorMode.current) {
        prevCursorMode.current = next;
        setCursorMode(next);
      }
    };
    window.addEventListener('mouseover', handleMouseOver, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseover', handleMouseOver);
      if (mouseTrackingRef.current) cancelAnimationFrame(mouseTrackingRef.current);
    };
  }, [cursorActive]);

  // Toggle custom cursor class on <html>
  useEffect(() => {
    const html = document.documentElement;
    if (cursorActive) {
      html.classList.add('custom-cursor-active');
      return () => html.classList.remove('custom-cursor-active');
    }
    html.classList.remove('custom-cursor-active');
  }, [cursorActive]);

  return (
    <>
      {/* Scroll Progress Bar — disabled with prefers-reduced-motion */}
      {!prefersReducedMotion && (
        <motion.div
          className="fixed top-0 left-0 right-0 h-[2px] bg-terracotta z-[1001] origin-left"
          style={{ scaleX }}
        />
      )}

      {/* Logo-compose loader — gold thread draws the crest, R fills,
          wordmark letters rise, thread line draws under, curtain lifts.
          No counter, no spinner. Overlay only; page complete beneath. */}
      <AnimatePresence>
        {loading && (
          <motion.div
            key="preloader"
            data-preloader
            initial={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-[2000] bg-ivory flex flex-col items-center justify-center px-6"
            role="status"
            aria-label="Riman Fashion"
          >
            <svg viewBox="0 0 200 200" className="w-36 h-36 md:w-44 md:h-44" fill="none" aria-hidden="true">
              {/* rope crest rings */}
              <circle cx="100" cy="100" r="88" pathLength={1} className="logo-draw" stroke="var(--color-brass)" strokeWidth="3" strokeLinecap="round" transform="rotate(-90 100 100)" />
              <circle cx="100" cy="100" r="78" pathLength={1} className="logo-draw logo-draw-late" stroke="var(--color-brass-light)" strokeWidth="1.5" transform="rotate(-90 100 100)" />
              {/* quatrefoil arcs */}
              <path d="M100 38 C118 52 118 72 100 84 C82 72 82 52 100 38Z" pathLength={1} className="logo-draw logo-draw-late" stroke="var(--color-brass)" strokeWidth="2.5" />
              <path d="M100 162 C82 148 82 128 100 116 C118 128 118 148 100 162Z" pathLength={1} className="logo-draw logo-draw-late" stroke="var(--color-brass)" strokeWidth="2.5" />
              <path d="M38 100 C52 82 72 82 84 100 C72 118 52 118 38 100Z" pathLength={1} className="logo-draw logo-draw-late" stroke="var(--color-brass)" strokeWidth="2.5" />
              <path d="M162 100 C148 118 128 118 116 100 C128 82 148 82 162 100Z" pathLength={1} className="logo-draw logo-draw-late" stroke="var(--color-brass)" strokeWidth="2.5" />
              {/* diamonds */}
              {[[100,30],[100,170],[30,100],[170,100],[100,62],[100,138],[62,100],[138,100]].map(([x,y],i) => (
                <rect key={i} x={x-6} y={y-6} width="12" height="12" className="logo-bloom" style={{ animationDelay: `${0.75 + i*0.05}s` }} fill="var(--color-brass)" />
              ))}
              {/* R monogram fill */}
              <text x="100" y="118" textAnchor="middle" className="logo-fill-in font-heading" style={{ animationDelay: '0.85s' }} fontSize="52" fill="var(--color-brass-ink)">R</text>
            </svg>
            <div className="overflow-hidden mt-5" dir="ltr">
              <div className="font-heading text-3xl md:text-4xl tracking-[0.35em] text-stone-800 flex" aria-hidden="true">
                {['R','I','M','A','N'].map((l,i) => (
                  <span key={i} className="logo-letter" style={{ animationDelay: `${0.95 + i*0.07}s` }}>{l}</span>
                ))}
              </div>
            </div>
            <div className="logo-thread mt-4 h-px w-44 bg-brass" style={{ animationDelay: '1.15s' }} />
            <div className="logo-fill-in mt-3 text-[10px] uppercase tracking-[0.5em] text-brass-ink" style={{ animationDelay: '1.2s' }} dir="ltr">
              Fashion
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Global Cursor */}
      {cursorActive && (
        <>
          {/* Trail ring — follows with lag (skipped if reduced motion) */}
          {!prefersReducedMotion && (
            <motion.div
              className="fixed top-0 left-0 w-12 h-12 border border-terracotta/40 rounded-full pointer-events-none z-[9998]"
              animate={{
                x: mousePos.x - 24,
                y: mousePos.y - 24,
                // Was 1.4 over links, which made a 67px ring on top of CTA
                // labels. Kept subtle now that the mark itself no longer grows.
                scale: cursorMode === 'action' ? 1.1 : cursorMode === 'heading' ? 1.2 : 1,
                opacity: cursorMode === 'heading' ? 0.8 : 0.4,
              }}
              transition={{ type: 'spring', damping: 25, stiffness: 120, mass: 0.8 }}
            />
          )}

          {/* Main cursor image */}
          {prefersReducedMotion ? (
            /* No-animation fallback: plain CSS follow */
            <div
              className="fixed pointer-events-none z-[9999]"
              style={{ left: mousePos.x - 20, top: mousePos.y - 20 }}
            >
              <img
                src="/custom-cursor.png"
                alt=""
                draggable={false}
                className="w-10 h-10 object-contain drop-shadow-[0_0_8px_rgba(212,175,55,0.4)] select-none [filter:sepia(1)_saturate(6)_hue-rotate(5deg)_brightness(1.1)]"
              />
            </div>
          ) : (
            <motion.div
              className="fixed top-0 left-0 pointer-events-none z-[9999]"
              animate={{
                x: mousePos.x - 20,
                y: mousePos.y - 20,
                // No growth over links/buttons. The mark is 40px and sat centred
                // on top of every CTA label — "Request a private viewing" was
                // unreadable while hovered. Headings keep a small nudge because
                // nothing interactive is underneath them.
                scale: cursorMode === 'heading' ? 1.15 : 1,
                rotate: cursorMode === 'heading' ? [0, 8, -8, 0] : 0,
              }}
              transition={{
                x: { type: 'spring', damping: 30, stiffness: 200, mass: 0.3 },
                y: { type: 'spring', damping: 30, stiffness: 200, mass: 0.3 },
                scale: { type: 'spring', damping: 20, stiffness: 180, mass: 0.4 },
                rotate: { duration: 0.6, ease: 'easeInOut' },
              }}
            >
              <img
                src="/custom-cursor.png"
                alt=""
                draggable={false}
              className="w-10 h-10 object-contain drop-shadow-[0_0_8px_rgba(212,175,55,0.4)] select-none [filter:sepia(1)_saturate(6)_hue-rotate(5deg)_brightness(1.1)]"
              />
            </motion.div>
          )}

          {/* Floating sparkle particles on heading hover (skipped if reduced motion) */}
          {!prefersReducedMotion && cursorMode === 'heading' && (
            <>
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={`sparkle-${i}`}
                  className="fixed pointer-events-none z-[9997]"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{
                    x: mousePos.x - 2 + (i - 1) * 18,
                    y: mousePos.y - 2 - 20 - i * 10,
                    opacity: [0, 0.9, 0],
                    scale: [0, 1.2, 0],
                  }}
                  transition={{
                    duration: 0.8,
                    delay: i * 0.12,
                    ease: 'easeOut',
                  }}
                >
                  <div className="w-1 h-1 rounded-full bg-terracotta/80" />
                </motion.div>
              ))}
            </>
          )}
        </>
      )}
    </>
  );
}
