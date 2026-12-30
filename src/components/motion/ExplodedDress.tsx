import { motion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
// Exploded view: scrolling separates labeled dress layers, then reassembles.
const LAYERS = [
  { en: 'Hand-beaded bodice', ar: 'جسم مطرز يدويًا', y: -90, clip: 'inset(0 0 62% 0)' },
  { en: 'Crystal waistline', ar: 'خصر كريستالي', y: -30, clip: 'inset(34% 0 34% 0)' },
  { en: 'Layered tulle skirt', ar: 'تنورة تول متعددة الطبقات', y: 34, clip: 'inset(62% 0 12% 0)' },
  { en: 'Cathedral train', ar: 'ذيل كاتدرائية', y: 96, clip: 'inset(84% 0 0 0)' },
];
export default function ExplodedDress({ src }: { src: string }) {
  const { isRtl } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const spread = useTransform(scrollYProgress, [0, 0.55, 1], [0, 1, 0.15]);
  return (
    <div ref={ref} className="relative aspect-[3/4] max-w-md mx-auto">
      {LAYERS.map((l, i) => (
        <Layer key={i} src={src} layer={l} spread={spread} rtl={isRtl} />
      ))}
    </div>
  );
}
function Layer({ src, layer, spread, rtl }: any) {
  const y = useTransform(spread, (v: number) => v * layer.y);
  const opacity = useTransform(spread, [0, 0.4], [0, 1]);
  return (
    <motion.div className="absolute inset-0" style={{ y }}>
      <img src={src} alt="" loading="lazy" className="photo-enhance w-full h-full object-cover object-[center_15%]" style={{ clipPath: layer.clip }} />
      <motion.span style={{ opacity }} className="absolute top-1/2 -translate-y-1/2 end-2 md:end-auto md:start-full md:ms-6 whitespace-nowrap font-label text-micro tracking-[0.28em] uppercase text-ivory md:text-stone-700 bg-onyx/55 md:bg-transparent px-2 py-1 md:p-0">
        <span className="inline-block w-8 md:w-14 h-px bg-brass align-middle me-2" />{rtl ? layer.ar : layer.en}
      </motion.span>
    </motion.div>
  );
}
