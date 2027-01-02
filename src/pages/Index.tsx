import { Link } from 'react-router-dom';
import ScrollReveal from '../components/ScrollReveal';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import ChapterLabel from '../components/salon/ChapterLabel';
import RevealWords from '../components/motion/RevealWords';
import InvitationRule from '../components/salon/InvitationRule';
import EditorialPlate from '../components/salon/EditorialPlate';
import HeroSection21st from '../components/ui-21st/HeroSection';
import ElegantCarousel21st from '../components/ui-21st/ElegantCarousel21st';
import Marquee21st from '../components/ui-21st/Marquee21st';
import TestimonialWall21st from '../components/ui-21st/TestimonialWall21st';
import BookingCTA21st from '../components/ui-21st/BookingCTA21st';
import GoldThread from '../components/motion/GoldThread';
import FrameSequence from '../components/motion/FrameSequence';
import SplitReveal from '../components/motion/SplitReveal';
import SilkImage from '../components/motion/SilkImage';
import ExplodedDress from '../components/motion/ExplodedDress';
import RefractGlass from '../components/motion/RefractGlass';
import LiquidButton from '../components/motion/LiquidButton';

const DISCIPLINES = [
  { titleKey: 'cat.bridal', descKey: 'disciplines.bridal', media: '/assets/rimanfashion_3638158883472325906_1739454936_2_2025-05-22.jpg', alt: 'Bridal', to: '/collection/bridal', isVideo: false },
  { titleKey: 'cat.evening', descKey: 'disciplines.evening', media: '/assets/rimanfashion_3679604103535485555_6730733643_1_2025-07-18.jpg', alt: 'Evening', to: '/collection/evening', isVideo: false },
  { titleKey: 'cat.rentals', descKey: 'disciplines.rentals', media: '/assets/rimanfashion_3306305106777368667_227867687_2024-02-19.mp4', alt: 'Rentals', to: '/collection/rental', isVideo: true },
];

export default function Index() {
  const { products, content } = useData();
  const { t, language } = useLanguage();

  const featured = products.filter((p) => p.isFeatured).slice(0, 4);
  const plates = featured.length >= 2 ? featured : products.slice(0, 4);

  return (
    <div className="film-grain">
      <HeroSection21st />

      {/* Verified proof strip — demanding-customer answers in one glance */}
      <section aria-label="Riman Fashion proof" className="bg-onyx text-ivory">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px md:grid-cols-4">
          <a href="https://www.instagram.com/rimanfashion" target="_blank" rel="noopener noreferrer" className="px-4 py-5 text-center hover:bg-white/5 transition-colors">
            <span className="block font-heading text-xl text-terracotta-light">373K</span>
            <span className="text-micro uppercase tracking-[0.25em] text-ivory/60">{t('trust.instagram')}</span>
          </a>
          <div className="px-4 py-5 text-center">
            <span className="block font-heading text-xl text-terracotta-light">1,255</span>
            <span className="text-micro uppercase tracking-[0.25em] text-ivory/60">Instagram posts</span>
          </div>
          <div className="px-4 py-5 text-center">
            <span className="block font-heading text-xl text-terracotta-light">Since 2011</span>
            <span className="text-micro uppercase tracking-[0.25em] text-ivory/60">Sharjah atelier</span>
          </div>
          <a href="https://maps.app.goo.gl/xorEtBHs4P82Quh29" target="_blank" rel="noopener noreferrer" className="px-4 py-5 text-center hover:bg-white/5 transition-colors">
            <span className="block font-heading text-xl text-terracotta-light">Al Zahra St</span>
            <span className="text-micro uppercase tracking-[0.25em] text-ivory/60 underline underline-offset-4">Get directions</span>
          </a>
        </div>
      </section>

      <GoldThread className="bg-bone" />
      <section id="atelier" className="bg-bone py-28 md:py-40 px-6 md:px-12 lg:px-20">
        <div className="max-w-6xl mx-auto grid md:grid-cols-12 gap-10 md:gap-16">
          <div className="md:col-span-4">
            <div className="md:sticky md:top-40">
              <ChapterLabel numeral="I" titleKey="chapter.atelier" />
            </div>
          </div>
          <div className="md:col-span-8 flex flex-col gap-10">
            <SplitReveal as="h3" className="font-heading text-3xl md:text-5xl font-light text-stone-800 leading-tight">
              {t('atelier.heading')}
            </SplitReveal>
            <RevealWords
              text={t('atelier.body')}
              className="font-body text-stone-600 leading-loose max-w-2xl"
            />
            <div className="py-10">
              <ExplodedDress src="/assets/rimanfashion_3640433975103420052_227867687_1_2025-05-25.jpg" />
            </div>
          </div>
        </div>
      </section>

      {/* Fitting-room glass — fluted glass clears under the visitor's finger */}
      <section className="relative bg-onyx overflow-hidden">
        <div className="relative h-[78vh] md:h-[88vh]">
          <RefractGlass
            src="/assets/rimanfashion_3678245315913995332_6730733643_1_2025-07-16.jpg"
            alt={language === 'ar' ? 'فستان زفاف ريمان خلف زجاج غرفة القياس' : 'Riman bridal gown behind fitting-room glass'}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-onyx/85 via-transparent to-onyx/30" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 px-6 pb-14 text-center">
            <span className="font-label text-caption uppercase tracking-[0.45em] text-terracotta-light">{t('refract.eyebrow')}</span>
            <h2 className="font-heading text-3xl md:text-5xl font-light text-bone max-w-2xl leading-tight [text-shadow:0_2px_18px_rgba(22,21,19,0.65)]">{t('refract.title')}</h2>
            <span className="font-editorial italic text-bone/85">{t('refract.hint')}</span>
            <Link to="/appointment" className="pointer-events-auto mt-2 font-label text-[11px] tracking-[0.3em] uppercase text-bone underline decoration-brass underline-offset-8 hover:text-terracotta-light transition-colors">
              {t('refract.cta')}
            </Link>
          </div>
        </div>
      </section>

      {/* Dark couture interstitial — full-bleed atelier imagery, slow Ken Burns */}
      <section className="couture-interstitial relative isolate overflow-hidden bg-onyx">
        {/* OGL silk ripple over the atelier photograph (desktop pointer
            only, lazy, static image fallback — see SilkImage) */}
        <SilkImage
          src={content.quoteImage}
          className="absolute inset-0"
          imgClassName="h-full w-full object-cover object-[center_30%] opacity-45"
          canvasClassName="opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-onyx/70 via-onyx/10 to-onyx/80" aria-hidden="true" />
        <div className="relative z-10 mx-auto flex min-h-[70vh] max-w-4xl flex-col items-center justify-center gap-10 px-6 py-24 text-center">
          <span className="h-px w-16 bg-terracotta/50" aria-hidden="true" />
          <RevealWords
            text={t('atelier.quote')}
            className="font-editorial text-2xl italic leading-relaxed text-bone md:text-[2rem] md:leading-[1.5]"
          />
          <span className="font-label text-caption uppercase tracking-[0.45em] text-terracotta-light">
            {t('chapter.atelier')}
          </span>
        </div>
      </section>

      <InvitationRule className="bg-bone border-t border-terracotta/15" />

      <section className="bg-champagne py-20 md:py-24 px-6 md:px-12 lg:px-20">
        <div className="max-w-6xl mx-auto">
          <ChapterLabel numeral="II" titleKey="chapter.silhouettes" />
          <div className="mt-16 md:mt-24 flex flex-col gap-16 md:gap-24">
            {plates.map((product, i) => (
              <div key={product.id}>
                <ScrollReveal>
                  <EditorialPlate product={product} index={i} reverse={i % 2 === 1} />
                </ScrollReveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      <InvitationRule className="bg-champagne border-t border-terracotta/15" />

      {/* Pinned canvas frame sequence — 131 frames @8fps, DPR-aware; poster fallback on mobile/reduced-motion/save-data */}
      <FrameSequence
        captions={
          language === 'ar'
            ? [
                { text: 'كل فستان يبدأ باليد', at: 0.15 },
                { text: 'كل خيط حكاية', at: 0.5 },
                { text: 'من الشارقة — منذ ٢٠١١', at: 0.82 },
              ]
            : [
                { text: 'Each gown begins by hand', at: 0.15 },
                { text: 'Every thread, a story', at: 0.5 },
                { text: 'Sharjah — since 2011', at: 0.82 },
              ]
        }
      />

      <section className="bg-bone py-24 md:py-36 px-6 md:px-12 lg:px-20">
        <div className="max-w-6xl mx-auto">
          <ChapterLabel numeral="III" titleKey="chapter.savoir_faire" />
          <div className="mt-12 grid md:grid-cols-2 gap-10 max-w-4xl">
            <p className="font-body text-stone-600 leading-loose">{t('savoir.p1')}</p>
            <p className="font-body text-stone-600 leading-loose">{t('savoir.p2')}</p>
          </div>
          <div className="mt-16 grid md:grid-cols-3 gap-6">
            {DISCIPLINES.map((d) => (
              <div key={d.titleKey}>
                <ScrollReveal>
                <Link to={d.to} className="group block">
                  <div className="relative overflow-hidden">
                    {d.isVideo ? (
                      <video
                        src={d.media}
                        autoPlay muted loop playsInline preload="none"
                        aria-hidden="true"
                        tabIndex={-1}
                        ref={(el) => {
                          if (!el) return;
                          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) el.pause();
                        }}
                        className="aspect-[3/4] w-full object-cover transition-transform duration-[1600ms] ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <img
                        src={d.media}
                        alt={d.alt}
                        loading="lazy"
                        className="aspect-[3/4] w-full object-cover transition-transform duration-[1600ms] ease-out group-hover:scale-[1.04]"
                      />
                    )}
                    <span className="card-shine" aria-hidden="true" />
                  </div>
                  <h3 className="font-heading text-2xl font-light text-stone-800 mt-5">{t(d.titleKey)}</h3>
                  <p className="font-editorial italic text-stone-600 mt-2">{t(d.descKey)}</p>
                  <span className="link-couture inline-block mt-3 font-label text-xs tracking-[0.25em] uppercase text-terracotta-dark">
                    {t('disciplines.discover')}
                  </span>
                </Link>
                </ScrollReveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      <InvitationRule className="bg-bone border-t border-terracotta/15" />

      <Marquee21st />

      <ElegantCarousel21st />

      <InvitationRule className="bg-champagne border-t border-terracotta/15" />

      <TestimonialWall21st />

      {/* Single contextual CTA band. Was `sticky bottom-0`: it pinned to the
          bottom of the viewport for the whole scroll and covered the last ~77px
          of every section. In flow it no longer hides content. */}
      <section className="bg-onyx border-t border-terracotta/20">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4">
          <div className="text-center sm:text-start">
            <p className="font-label text-[11px] tracking-[0.2em] uppercase text-bone/80">
              {language === 'ar' ? 'معاينة خاصة في الأتيليه — الشارقة' : 'Private viewing at the atelier — Sharjah'}
            </p>
            <p className="font-body text-micro text-bone/60 mt-1">{t('home.leadtime')}</p>
          </div>
          <LiquidButton to="/appointment" variant="ghost" className="whitespace-nowrap min-h-[48px]">
            {t('cta.viewing')}
          </LiquidButton>
        </div>
      </section>

      <BookingCTA21st />

    </div>
  );
}
