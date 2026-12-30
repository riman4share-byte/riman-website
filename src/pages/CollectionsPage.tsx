import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useData } from '../contexts/DataContext';
import { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { ProductGridSkeleton } from '../components/Skeleton';
import type { Product } from '../types';

interface CollectionDef {
  slug: string;
  nameKey: string;
  blurb: { en: string; ar: string };
  match: (p: Product) => boolean;
}

const DISTINCT_FALLBACKS: Record<string, string> = {
  bridal: '/assets/rimanfashion_3668321659658199107_227867687_1_2025-07-03.jpg',
  couture: '/assets/rimanfashion_3689099455082854747_6730733643_1_2025-07-31.jpg',
  rental: '/assets/rimanfashion_3669200303742063641_227867687_1_2025-07-04.jpg',
  accessories: '/assets/rimanfashion_3668024712984663829_6730733643_1_2025-07-02.jpg',
  jewelry: '/assets/rimanfashion_3705450535693995034_353452888_1_2025-08-23.jpg',
  all: '/assets/rimanfashion_3678245315913995332_6730733643_1_2025-07-16.jpg',
};
const FALLBACK_IMAGE = DISTINCT_FALLBACKS.all;

const collectionDefs: CollectionDef[] = [
  {
    slug: 'bridal',
    nameKey: 'nav.bridal',
    blurb: {
      en: 'Cathedral trains, hand-beaded bodices and signature veils for the modern bride.',
      ar: 'أذيال كاتدرائية، أجسام مطرزة يدويًا وطحرات مميزة للعروس العصرية.',
    },
    match: (p) => p.category === 'Bridal Gown',
  },
  {
    slug: 'couture',
    nameKey: 'nav.couture',
    blurb: {
      en: 'Evening silhouettes cut from silk and crystal for the grandest entrances.',
      ar: 'قصّات سهرة من الحرير والكريستال لإطلالات لا تُنسى.',
    },
    match: (p) => p.category === 'Evening Dress',
  },
  {
    slug: 'rental',
    nameKey: 'nav.rentals',
    blurb: {
      en: 'Own the moment without owning the gown — premium rental pieces, atelier-finished.',
      ar: 'اعيشي اللحظة دون شراء الفستان — قطع إيجار فاخرة بلمسة الأتيليه.',
    },
    match: (p) => p.productType === 'rent' || p.productType === 'both',
  },
  {
    slug: 'accessories',
    nameKey: 'nav.accessories',
    blurb: {
      en: 'Veils, straps and finishing details, hand-made alongside every gown.',
      ar: 'طحرات وأحزمة وتفاصيل نهائية، تُصنع يدويًا مع كل فستان.',
    },
    match: (p) => p.category === 'Accessory',
  },
  {
    slug: 'jewelry',
    nameKey: 'cat.jewelry',
    blurb: {
      en: 'Fine jewelry to crown the look — pearls, crystals and gold work.',
      ar: 'مجوهرات راقية لتتويج الإطلالة — لؤلؤ وكريستال وأعمال ذهبية.',
    },
    match: (p) => p.category === 'Fine Jewelry',
  },
  {
    slug: 'all',
    nameKey: 'cat.all',
    blurb: {
      en: 'The complete Riman archive — every design, in one place.',
      ar: 'أرشيف ريمان الكامل — كل التصاميم في مكان واحد.',
    },
    match: () => true,
  },
];

export default function CollectionsPage() {
  const { products, isLoading } = useData();
  const { language, t } = useLanguage();
  const [activePanel, setActivePanel] = useState(0);

  return (
    <div id="collections-page" className="pt-24 min-h-screen bg-ivory">
      <header className="section-padding !py-12 bg-ivory border-b border-stone-100">
        <div className="container mx-auto">
          <nav className="flex gap-2 text-xs tracking-widest uppercase text-stone-600 mb-4">
            <Link to="/" className="hover:text-terracotta-dark transition-colors">{t('nav.home')}</Link>
            <span>/</span>
            <span className="text-stone-800 font-medium">{t('nav.collections')}</span>
          </nav>
          <h1 className="font-heading text-4xl md:text-5xl text-stone-800 tracking-wider uppercase mb-4 leading-tight">
            {t('collections.title')}
          </h1>
          <p className="text-stone-600 font-body text-base tracking-wide max-w-2xl italic leading-relaxed">
            {t('collections.subtitle')}
          </p>
        </div>
      </header>


      {/* Image accordion: hover/tap stretches one collection, others squeeze */}
      <div className="container mx-auto px-4 md:px-8 pt-10">
        <div className="flex gap-2 h-[320px] md:h-[440px]" role="list" aria-label={t('nav.collections')}>
          {collectionDefs.map((def, idx) => {
            const matching = products.filter(def.match);
            const cover = matching[0]?.images?.[0] || DISTINCT_FALLBACKS[def.slug] || FALLBACK_IMAGE;
            const active = activePanel === idx;
            return (
              <Link key={def.slug} to={`/collection/${def.slug}`} role="listitem"
                onMouseEnter={() => setActivePanel(idx)} onFocus={() => setActivePanel(idx)}
                onClick={e => { if (!active && window.matchMedia('(hover: none)').matches) { e.preventDefault(); setActivePanel(idx); } }}
                aria-label={t(def.nameKey)}
                className="relative overflow-hidden bg-stone-100 transition-[flex-grow] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] min-w-[44px]"
                style={{ flexGrow: active ? 5 : 1, flexBasis: 0 }}>
                <img src={cover} alt="" loading="lazy" className="photo-enhance absolute inset-0 w-full h-full object-cover object-[center_20%]" />
                <span className="absolute inset-0 bg-gradient-to-t from-onyx/70 via-transparent to-transparent" />
                <span className={`absolute bottom-4 start-4 font-heading uppercase tracking-widest text-ivory whitespace-nowrap transition-opacity duration-500 ${active ? 'opacity-100 text-xl md:text-2xl' : 'opacity-0'}`}>{t(def.nameKey)}</span>
                <span className={`absolute bottom-4 start-1/2 -translate-x-1/2 font-label text-micro tracking-[0.3em] uppercase text-ivory/90 [writing-mode:vertical-rl] rotate-180 whitespace-nowrap transition-opacity duration-500 ${active ? 'opacity-0' : 'opacity-100'}`}>{t(def.nameKey)}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="section-padding !pt-12 !pb-24">
        <div className="container mx-auto">
          {isLoading ? (
            <ProductGridSkeleton count={6} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
              {collectionDefs.map((def, idx) => {
                const matching = products.filter(def.match);
                const cover = matching[0]?.images?.[0] || DISTINCT_FALLBACKS[def.slug] || FALLBACK_IMAGE;
                return (
                  <motion.div
                    key={def.slug}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.6, delay: (idx % 3) * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Link
                      to={`/collection/${def.slug}`}
                      className="card-couture group relative block bg-stone-100"
                      aria-label={t(def.nameKey)}
                    >
                      <div className="aspect-[3/4] overflow-hidden">
                        <img
                          src={cover}
                          alt={t(def.nameKey)}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => { (e.target as HTMLImageElement).src = DISTINCT_FALLBACKS[def.slug] || FALLBACK_IMAGE; }}
                          className="w-full h-full object-cover transition-transform duration-700 ease-[0.16,1,0.3,1] group-hover:scale-105"
                        />
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-stone-900/80 via-stone-900/10 to-transparent" />
                      <div className="absolute bottom-0 start-0 w-full p-6">
                        <p className="text-micro tracking-[0.25em] uppercase text-terracotta-dark mb-2">
                          {matching.length} {t(matching.length === 1 ? 'collections.count_singular' : 'collections.count')}
                        </p>
                        <h2 className="font-heading text-2xl text-white tracking-wider uppercase mb-2">
                          {t(def.nameKey)}
                        </h2>
                        <p className="text-white/75 font-body text-sm leading-relaxed mb-4 max-w-sm">
                          {language === 'ar' ? def.blurb.ar : def.blurb.en}
                        </p>
                        <span className="inline-flex items-center gap-2 text-white font-label text-xs tracking-[0.2em] uppercase border-b border-white/30 group-hover:border-terracotta group-hover:text-terracotta-dark transition-colors pb-1">
                          {t('collections.browse')}
                          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
