import { motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../../contexts/LanguageContext';

/**
 * Exploded dress — static separated bands of one photograph, aligned on the
 * same axis with clean gaps. No movement, head and face never sliced.
 * Image is 716x1278; bands are percentages of its height.
 */
const BANDS = [
  { en: 'Hand-beaded bodice', ar: 'جسم مطرز يدويًا', from: 0, to: 40 },
  { en: 'Crystal waistline', ar: 'خصر كريستالي', from: 40, to: 58 },
  { en: 'Layered tulle skirt', ar: 'تنورة تول متعددة الطبقات', from: 58, to: 84 },
  { en: 'Cathedral train', ar: 'ذيل كاتدرائية', from: 84, to: 100 },
];
const IMG_RATIO = 1278 / 716; // height / width

export default function ExplodedDress({ src }: { src: string }) {
  const { isRtl } = useLanguage();
  const reduced = useReducedMotion();
  return (
    <div className="max-w-md mx-auto md:mx-0">
      {BANDS.map((b, i) => {
        const bandH = ((b.to - b.from) / 100) * IMG_RATIO; // in width units
        return (
          <motion.figure
            key={b.en}
            initial={reduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-8% 0px' }}
            transition={{ duration: 0.65, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden mb-2.5 last:mb-0"
            style={{ aspectRatio: `1 / ${bandH}` }}
          >
            <img
              src={src}
              alt={i === 0 ? (isRtl ? 'فستان زفاف ريمان فاشون' : 'Riman Fashion bridal gown') : ''}
              loading="lazy"
              className="photo-enhance absolute left-0 w-full"
              style={{
                top: `${-(b.from / (b.to - b.from)) * 100}%`,
                height: `${(100 / (b.to - b.from)) * 100}%`,
                objectFit: 'cover',
              }}
            />
            <figcaption className="absolute bottom-2.5 end-2.5 bg-onyx/60 px-2.5 py-1.5 font-label text-micro tracking-[0.24em] uppercase text-ivory">
              {isRtl ? b.ar : b.en}
            </figcaption>
          </motion.figure>
        );
      })}
    </div>
  );
}
