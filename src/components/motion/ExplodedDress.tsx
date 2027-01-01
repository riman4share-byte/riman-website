import { motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../../contexts/LanguageContext';

/**
 * Dress anatomy — one untouched photograph, gold markers fade in on scroll
 * with labels beside the detail they name. No slicing, face never cut.
 */
const POINTS = [
  { en: 'Hand-beaded bodice', ar: 'جسم مطرز يدويًا', x: '46%', y: '34%' },
  { en: 'Crystal waistline', ar: 'خصر كريستالي', x: '44%', y: '52%' },
  { en: 'Layered tulle skirt', ar: 'تنورة تول متعددة الطبقات', x: '42%', y: '72%' },
  { en: 'Cathedral train', ar: 'ذيل كاتدرائية', x: '24%', y: '88%' },
];

export default function ExplodedDress({ src }: { src: string }) {
  const { isRtl } = useLanguage();
  const reduced = useReducedMotion();
  return (
    <div className="relative aspect-[3/4] max-w-md mx-auto overflow-hidden">
      <img
        src={src}
        alt={isRtl ? 'فستان زفاف ريمان فاشون بتفاصيله' : 'Riman Fashion bridal gown, detail by detail'}
        loading="lazy"
        className="photo-enhance absolute inset-0 w-full h-full object-cover object-[center_18%]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-onyx/25 via-transparent to-transparent" aria-hidden="true" />
      {POINTS.map((p, i) => (
        <motion.div
          key={p.en}
          initial={reduced ? false : { opacity: 0, x: isRtl ? -14 : 14 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-15% 0px' }}
          transition={{ duration: 0.7, delay: 0.15 + i * 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="absolute flex items-center gap-2 -translate-y-1/2"
          style={{ left: p.x, top: p.y }}
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full rounded-full bg-brass opacity-60 animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brass ring-2 ring-ivory/80" />
          </span>
          <span className="h-px w-6 bg-brass/90 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap bg-onyx/60 px-2.5 py-1.5 font-label text-micro tracking-[0.24em] uppercase text-ivory">
            {isRtl ? p.ar : p.en}
          </span>
        </motion.div>
      ))}
    </div>
  );
}
