import { useRef, type ReactNode, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion, useSpring, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/utils';
import MotionBoundary from './MotionBoundary';

/**
 * Primary CTA with a physical feel:
 *  - magnetic lean toward a fine pointer (spring, couture-weighted)
 *  - liquid gold fill that blooms from the exact touch/pointer point
 *  - press compression, thread-line border that draws around the edge
 * Renders a real <Link>, <a> or <button> so semantics, keyboard focus and
 * form behaviour are untouched. Touch devices get the fill + press (no
 * magnetic lean — there is no hover to lean toward). Reduced-motion keeps
 * the colour state change, drops the travel.
 */
interface LiquidButtonProps {
  children: ReactNode;
  to?: string;
  href?: string;
  onClick?: () => void;
  variant?: 'gold' | 'ghost' | 'dark';
  className?: string;
  ariaLabel?: string;
  target?: string;
  rel?: string;
}

const VARIANTS = {
  gold: 'border-brass-light/70 text-bone',
  ghost: 'border-bone/40 text-bone',
  dark: 'border-stone-800 text-stone-800',
} as const;

function LiquidButtonInner({
  children,
  to,
  href,
  onClick,
  variant = 'gold',
  className,
  ariaLabel,
  target,
  rel,
}: LiquidButtonProps) {
  const ref = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion();
  const x = useSpring(0, { stiffness: 120, damping: 16, mass: 0.35 });
  const y = useSpring(0, { stiffness: 120, damping: 16, mass: 0.35 });

  const setFillOrigin = (e: PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--fill-x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--fill-y', `${e.clientY - rect.top}px`);
  };

  const handleMove = (e: PointerEvent) => {
    setFillOrigin(e);
    if (reduced || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - rect.left - rect.width / 2) * 0.16);
    y.set((e.clientY - rect.top - rect.height / 2) * 0.24);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  const shared = {
    ref: ref as never,
    onPointerMove: handleMove,
    onPointerDown: setFillOrigin,
    onPointerLeave: handleLeave,
    'aria-label': ariaLabel,
    className: cn(
      'liquid-btn group relative inline-flex items-center justify-center overflow-hidden border',
      'font-label text-[11px] uppercase tracking-[0.25em] min-h-[52px] px-8',
      'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta',
      VARIANTS[variant],
      className,
    ),
  };

  const inner = (
    <>
      <span className="liquid-fill" aria-hidden="true" />
      <span className="liquid-thread" aria-hidden="true" />
      <span className="relative z-10 inline-flex items-center gap-2 transition-colors duration-500 group-hover:text-onyx group-focus-visible:text-onyx">
        {children}
      </span>
    </>
  );

  if (to) {
    return (
      <motion.span style={{ x, y }} className="inline-block">
        <Link {...shared} to={to} onClick={onClick}>
          {inner}
        </Link>
      </motion.span>
    );
  }
  if (href) {
    return (
      <motion.span style={{ x, y }} className="inline-block">
        <a {...shared} href={href} target={target} rel={rel} onClick={onClick}>
          {inner}
        </a>
      </motion.span>
    );
  }
  return (
    <motion.span style={{ x, y }} className="inline-block">
      <button {...shared} type="button" onClick={onClick}>
        {inner}
      </button>
    </motion.span>
  );
}

export default function LiquidButton(props: LiquidButtonProps) {
  const fallbackClass = cn(
    'inline-flex items-center justify-center border font-label text-[11px] uppercase tracking-[0.25em] min-h-[52px] px-8',
    VARIANTS[props.variant ?? 'gold'],
    props.className,
  );
  const fallback = props.to ? (
    <Link to={props.to} onClick={props.onClick} aria-label={props.ariaLabel} className={fallbackClass}>
      {props.children}
    </Link>
  ) : props.href ? (
    <a href={props.href} target={props.target} rel={props.rel} onClick={props.onClick} aria-label={props.ariaLabel} className={fallbackClass}>
      {props.children}
    </a>
  ) : (
    <button type="button" onClick={props.onClick} aria-label={props.ariaLabel} className={fallbackClass}>
      {props.children}
    </button>
  );
  return (
    <MotionBoundary fallback={fallback}>
      <LiquidButtonInner {...props} />
    </MotionBoundary>
  );
}
