import { motion } from 'motion/react';
import { Gem, Heart, Anchor } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { DESIGNER_PHOTO } from '../lib/designerPhoto';
import SplitReveal from '../components/motion/SplitReveal';

export default function AboutPage() {
  const { t, language } = useLanguage();
  const ar = language === 'ar';

  // Emphasis is marked per language rather than by word index: `.split(' ')[2]`
  // silently dropped the italic in Arabic (a two-word title) and would
  // italicise an arbitrary word wherever word order differs.
  const heroTitle = t('about.hero_title');
  const heroEmphasis = t('about.hero_title_italic');
  const emphasisAt = heroEmphasis ? heroTitle.indexOf(heroEmphasis) : -1;
  
  return (
    <div className="pt-24 bg-ivory min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] flex items-center justify-center overflow-hidden bg-onyx">
        <div className="absolute inset-0 z-0">
          <video
            src="/output-1.mp4"
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-full object-cover brightness-[0.75]"
            poster="/assets/rimanfashion_3475218855592081083_227867687_2_2024-10-09.jpg"
          />
          <div className="absolute inset-0 bg-stone-900/55" />
        </div>
        
        <div className="container mx-auto px-6 relative z-10 text-center">
          <motion.span 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            className="text-micro text-white/90 uppercase tracking-[0.5em] [text-shadow:0_1px_10px_rgba(22,21,19,0.8)] mb-6 block"
          >
            {t('about.hero_subtitle')}
          </motion.span>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ delay: 0.2 }}
            className="font-heading text-6xl md:text-8xl text-white tracking-tighter mb-8"
          >
            {emphasisAt === -1 ? heroTitle : (
              <>
                {heroTitle.slice(0, emphasisAt)}
                <span className="italic font-serif">{heroEmphasis}</span>
                {heroTitle.slice(emphasisAt + heroEmphasis.length)}
              </>
            )}
          </motion.h1>
          <div className="w-px h-24 bg-terracotta/50 mx-auto" />
        </div>
      </section>

      {/* Narrative Section */}
      <section className="section-padding container mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            className="space-y-10"
          >
            <SplitReveal as="h2" className="font-heading text-4xl text-stone-800 leading-tight">
              {t('about.title')}
            </SplitReveal>
            <div className="space-y-6 font-body text-stone-600 leading-relaxed text-sm lg:text-base">
              <p>
                {t('footer.about')}
              </p>
              <p>
                {t('about.narrative_1')}
              </p>
              <p>
                {t('about.narrative_2')}
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            className="relative"
          >
            <img
              src="/assets/rimanfashion_3638158883472325906_1739454936_2_2025-05-22.jpg"
              alt="Riman Fashion couture gown detail from the atelier"
              className="w-full aspect-[4/5] object-cover photo-enhance photo-frame"
              loading="lazy"
            />
          </motion.div>
        </div>
      </section>

      {/* The Designer */}
      <section className="pb-24 md:pb-32 bg-ivory">
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-3xl text-center"
          >
            <div className="mx-auto w-60 md:w-72">
              <div className="rounded-t-full rounded-b-none border border-brass/60 p-2">
                <img
                  src={DESIGNER_PHOTO}
                  alt={ar ? 'منى بن صلاح، مصممة ريمان فاشون' : 'Mouna Ben Salah, designer of Riman Fashion'}
                  width={800}
                  height={800}
                  loading="lazy"
                  className="aspect-square w-full rounded-t-full object-cover photo-enhance"
                />
              </div>
            </div>
            <p className="mt-8 text-micro uppercase tracking-[0.4em] text-terracotta-dark">
              {ar ? 'المصممة — ريمان فاشون' : 'Designer — Riman Fashion'}
            </p>
            <h2 className="mt-3 font-heading text-4xl text-stone-800">Mouna Ben Salah</h2>
            <div className="mx-auto mt-5 h-px w-16 bg-terracotta/60" aria-hidden="true" />
            <p className="mx-auto mt-5 max-w-xl font-body text-sm leading-relaxed text-stone-600 md:text-base">
              {ar
                ? '«خلق لحظات خالدة وذكريات لا تُنسى» — ريمان فاشون، علامة عرائس عالمية من الشارقة.'
                : '“Creating timeless moments and unforgettable memories.” — Riman Fashion, an international bridal brand from Sharjah.'}
            </p>
            <a
              href="https://www.instagram.com/rimanfashion"
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-block min-h-[44px] py-2 text-micro uppercase tracking-[0.3em] text-stone-800 underline decoration-brass underline-offset-8 transition hover:text-terracotta-dark"
            >
              @rimanfashion
            </a>
          </motion.div>
        </div>
      </section>

      {/* Pillars of Excellence */}
      <section className="bg-stone-900 py-32 text-ivory overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
          <div className="absolute top-20 left-1/4 w-96 h-96 border border-ivory/20 rounded-full" />
          <div className="absolute bottom-20 right-1/4 w-[500px] h-[500px] border border-ivory/20 rounded-full" />
        </div>

        <div className="container mx-auto px-6 relative z-10">
          <div className="text-center mb-24">
            <h2 className="font-heading text-4xl tracking-widest uppercase mb-4 text-white">{t('about.pillars')}</h2>
            <div className="w-20 h-px bg-terracotta mx-auto" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-16">
            <Pillar 
              icon={Gem} 
              title={t('about.pillar_1_title')}
              desc={t('about.pillar_1_desc')}
            />
            <Pillar 
              icon={Anchor} 
              title={t('about.pillar_2_title')}
              desc={t('about.pillar_2_desc')}
            />
            <Pillar 
              icon={Heart} 
              title={t('about.pillar_3_title')}
              desc={t('about.pillar_3_desc')}
            />
          </div>
        </div>
      </section>

      {/* Aesthetic Mosaic */}
      <section className="py-32 bg-ivory">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
            <img src="/assets/rimanfashion_3679604103535485555_6730733643_1_2025-07-18.jpg" className="w-full aspect-square object-cover photo-enhance photo-frame" alt="Riman atelier beadwork detail" loading="lazy" />
            <div className="bg-ivory flex flex-col justify-center p-8 text-center border border-stone-50">
               <h4 className="font-heading text-3xl text-terracotta-dark mb-2">{t('about.stat_beads_label')}</h4>
                <p className="text-micro text-stone-600 uppercase tracking-widest">{t('about.stat_beads')}</p>
            </div>
            <img src="/assets/rimanfashion_3638158883472325906_1739454936_2_2025-05-22.jpg" className="w-full aspect-square object-cover photo-enhance photo-frame" alt="Riman couture runway collection" loading="lazy" />
            <div className="bg-stone-900 text-ivory flex flex-col justify-center p-8 text-center">
               <h4 className="font-heading text-3xl text-terracotta-dark mb-2">{t('about.stat_runways_label')}</h4>
                <p className="text-micro text-ivory/40 uppercase tracking-widest">{t('about.stat_runways')}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function Pillar({ icon: Icon, title, desc }: any) {
  return (
    <div className="text-center group">
      <div className="w-16 h-16 rounded-full border border-stone-700 flex items-center justify-center mx-auto mb-8 group-hover:border-terracotta group-hover:bg-terracotta/5 transition duration-500">
        <Icon className="w-6 h-6 text-terracotta-dark" />
      </div>
      <h3 className="font-heading text-xl mb-4 tracking-widest uppercase">{title}</h3>
      <p className="font-body text-xs text-ivory leading-relaxed uppercase tracking-wider">{desc}</p>
    </div>
  );
}
