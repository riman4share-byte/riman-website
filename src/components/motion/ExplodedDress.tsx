import { motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../../contexts/LanguageContext';

/**
 * Dress anatomy — untouched photograph beside a quiet numbered detail list.
 * Nothing drawn on the gown, nothing sliced.
 */
const POINTS = [
  { en: 'Hand-beaded bodice', ar: 'جسم مطرز يدويًا', noteEn: 'Beading placed stitch by stitch in the atelier.', noteAr: 'تطريز يوضع غرزة بغرزة في المشغل.' },
  { en: 'Crystal waistline', ar: 'خصر كريستالي', noteEn: 'A defined waist that carries the silhouette.', noteAr: 'خصر محدد يحمل شكل الفستان.' },
  { en: 'Layered tulle skirt', ar: 'تنورة تول متعددة الطبقات', noteEn: 'Layers built for movement, not weight.', noteAr: 'طبقات مصممة للحركة لا للثقل.' },
  { en: 'Cathedral train', ar: 'ذيل كاتدرائية', noteEn: 'Length that follows her down the aisle.', noteAr: 'طول يرافقها في الممر.' },
];

export default function ExplodedDress({ src }: { src: string }) {
  const { isRtl } = useLanguage();
  const reduced = useReducedMotion();
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-12 items-center max-w-4xl">
      <div className="relative overflow-hidden">
        <img
          src={src}
          alt={isRtl ? 'فستان زفاف ريمان فاشون' : 'Riman Fashion bridal gown'}
          loading="lazy"
          className="photo-enhance block w-full h-auto"
        />
      </div>
      <ol className="divide-y divide-stone-300/70">
        {POINTS.map((p, i) => (
          <motion.li
            key={p.en}
            initial={reduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-10% 0px' }}
            transition={{ duration: 0.6, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="flex gap-5 py-5 first:pt-0 last:pb-0"
          >
            <span className="font-heading text-2xl text-brass leading-none pt-0.5">{String(i + 1).padStart(2, '0')}</span>
            <span>
              <span className="block font-label text-[11px] tracking-[0.28em] uppercase text-stone-900">
                {isRtl ? p.ar : p.en}
              </span>
              <span className="mt-1.5 block font-editorial italic text-stone-500">
                {isRtl ? p.noteAr : p.noteEn}
              </span>
            </span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
