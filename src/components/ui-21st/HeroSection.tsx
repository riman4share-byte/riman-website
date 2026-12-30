import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import CalligraphicAccent from '../salon/CalligraphicAccent';
import KineticHeading from '../motion/KineticHeading';
import MaskReveal from '../motion/MaskReveal';
import LiquidButton from '../motion/LiquidButton';

/*
 * Hero — Galia Lahav lesson, Riman identity.
 * One model at a time, dark negative space, tiny eyebrow + quiet underlined
 * Discover link, headline bottom-start. Background-video pattern follows
 * Mux/next-video practice implemented natively (no paid Mux account, no
 * Next-only dependency): poster first, video fades in on canplay, pauses
 * off-screen / hidden tab, poster-only for reduced-motion, save-data and
 * slow connections. Three existing vertical atelier clips crossfade
 * (bride close-up -> dark glamour -> satin back); desktop frames the film
 * on the end side so the headline breathes in negative space, mobile is
 * full-bleed. The old 17MB 3-panel video is no longer referenced.
 */
const HERO_CLIPS = [
  { src: '/assets/rimanfashion_3693365499263666902_227867687_2025-08-06.mp4', start: 1 },
  { src: '/assets/rimanfashion_3671634217794335581_227867687_2025-07-07.mp4', start: 1 },
  { src: '/assets/rimanfashion_3661463055366070525_227867687_2025-06-23.mp4', start: 1 },
];
const CLIP_SECONDS = 5;
const HERO_POSTER = '/assets/rimanfashion_3475218855592081083_227867687_2_2024-10-09.jpg';

function posterOnly() {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
}

export default function HeroSection21st() {
  const { t, language } = useLanguage();
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [clip, setClip] = useState(0);
  const [visible, setVisible] = useState(false); // video faded in
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (posterOnly()) return;
    const idle = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (idle.requestIdleCallback) idle.requestIdleCallback(() => setEnabled(true), { timeout: 2500 });
    else timer = setTimeout(() => setEnabled(true), 1200);
    return () => { if (timer) clearTimeout(timer); };
  }, []);

  // Pause off-screen / hidden tab (Mux background-video pattern).
  useEffect(() => {
    if (!enabled) return;
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;
    let inView = true;
    const sync = () => {
      if (inView && !document.hidden) video.play().catch(() => {});
      else video.pause();
    };
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: 0.15 });
    io.observe(section);
    document.addEventListener('visibilitychange', sync);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', sync); };
  }, [enabled, clip]);

  const advance = () => {
    setVisible(false);
    window.setTimeout(() => setClip((c) => (c + 1) % HERO_CLIPS.length), 450);
  };

  return (
    <section ref={sectionRef} id="hero" className="relative min-h-[92svh] flex items-end bg-onyx overflow-hidden">
      {/* Film: full-bleed on mobile, end-side panel with negative space on desktop.
          Logical start/end so Arabic RTL mirrors the composition. */}
      <div className="absolute inset-0 md:start-auto md:w-[54%]">
        <img
          className="absolute inset-0 w-full h-full object-cover object-[center_22%] ken-burns-slow"
          src={HERO_POSTER}
          alt={language === 'ar' ? 'عروس من ريمان للأزياء في الشارقة' : 'Riman bride in Sharjah'}
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
        {enabled && (
          <video
            key={HERO_CLIPS[clip].src}
            ref={videoRef}
            className={`absolute inset-0 w-full h-full object-cover object-[center_22%] transition-opacity duration-700 ${visible ? 'opacity-100' : 'opacity-0'}`}
            src={HERO_CLIPS[clip].src}
            autoPlay
            muted
            playsInline
            preload="metadata"
            disablePictureInPicture
            aria-hidden="true"
            tabIndex={-1}
            onLoadedMetadata={(e) => { e.currentTarget.currentTime = HERO_CLIPS[clip].start; }}
            onCanPlay={(e) => { e.currentTarget.playbackRate = 0.85; e.currentTarget.play().catch(() => {}); setVisible(true); }}
            onTimeUpdate={(e) => {
              if (e.currentTarget.currentTime >= HERO_CLIPS[clip].start + CLIP_SECONDS) advance();
            }}
            onEnded={advance}
            onError={() => setEnabled(false)}
          />
        )}
        {/* Blend film into negative space (desktop) */}
        <div className="absolute inset-0 hidden md:block bg-gradient-to-r from-onyx via-onyx/25 to-transparent rtl:bg-gradient-to-l" aria-hidden="true" />
      </div>

      {/* Scrim guarantees contrast even if video/poster fail (Zuhair Murad lesson) */}
      <div className="absolute inset-0 bg-gradient-to-t from-onyx/90 via-onyx/30 to-onyx/35 md:via-transparent" aria-hidden="true" />
      <div className="absolute inset-y-0 start-0 w-full md:w-[62%] bg-gradient-to-r from-onyx/85 via-onyx/40 to-transparent rtl:bg-gradient-to-l pointer-events-none" aria-hidden="true" />
      <CalligraphicAccent
        word="أناقة"
        className="top-[16%] start-[5%] text-[clamp(4rem,10vw,9rem)] opacity-15 pointer-events-none"
      />

      {/* Headline block: bottom-start, calm couture (Galia Lahav lesson) */}
      <div className="relative z-10 w-full px-6 md:px-14 lg:px-20 pt-32 pb-28 md:pb-20">
        <div className="max-w-2xl">
          <p className="font-label text-[11px] md:text-xs tracking-[0.4em] uppercase text-bone/85 mb-5 [text-shadow:0_1px_10px_rgba(22,21,19,0.7)]">
            <MaskReveal delay={0.05}>{t('hero.subtitle')}</MaskReveal>
          </p>
          <KineticHeading
            as="h1"
            text={t('hero.display_headline')}
            delay={0.25}
            className="font-heading text-bone font-light leading-[1.05] text-[clamp(2.6rem,6vw,5.2rem)] mb-6 [text-shadow:0_2px_28px_rgba(22,21,19,0.55)]"
          />
          <p className="font-label text-[11px] font-bold tracking-[0.3em] uppercase text-bone mb-9 [text-shadow:0_1px_12px_rgba(22,21,19,0.9)]">
            <MaskReveal delay={0.45}>{language === 'ar' ? 'شراء · إيجار · تفصيل حسب الطلب' : 'Buy · Rent · Bespoke'}</MaskReveal>
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <LiquidButton to="/appointment" variant="gold" ariaLabel={t('cta.viewing')} className="min-h-[52px] max-sm:w-full max-sm:justify-center">
              {t('cta.viewing')}
            </LiquidButton>
            <Link
              to="/collection/bridal"
              className="font-label text-[11px] tracking-[0.25em] uppercase text-bone/85 underline underline-offset-8 decoration-bone/40 hover:text-bone hover:decoration-bone transition-colors min-h-[44px] inline-flex items-center"
            >
              {t('hero.discover_collection')}
            </Link>
          </div>
          <p className="hidden md:block mt-8 font-label text-[11px] tracking-[0.25em] uppercase text-bone/50">
            {language === 'ar' ? 'منذ ٢٠١١ · الشارقة' : 'Since 2011 · Sharjah'}
          </p>
        </div>
      </div>
      <span aria-hidden="true" className="hidden md:block absolute bottom-8 end-14 font-label text-[11px] tracking-[0.35em] uppercase text-bone/60">
        {t('hero.discover')}
      </span>
    </section>
  );
}
