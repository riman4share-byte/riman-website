import { Link } from 'react-router-dom';
import { Heart, ArrowRight, Calendar } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import React from 'react';
import { Product } from '../types';
import { cn, formatPrice } from '../lib/utils';
import { useWishlist } from '../contexts/WishlistContext';
import { useLanguage } from '../contexts/LanguageContext';
import { translateProductValue, localizedContent } from '../lib/productVocab';
import { useFeature } from '../hooks/useFeature';
import { Skeleton } from './Skeleton';
import { useProductAvailability } from '../hooks/useProductAvailability';

interface ProductCardProps {
  product: Product;
  key?: string | number;
  lookNumber?: string;
}

/**
 * Couture product card — the gown is the hero.
 * One tiny label at most, no overlay bars, no shouting badges.
 * Quiet text below: category, serif name, one italic line, calm price
 * with rent/purchase as gold-underline text tabs, one Enquire link.
 */
export default function ProductCard({ product, lookNumber }: ProductCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [priceMode, setPriceMode] = useState<'rent' | 'buy'>('rent');
  const [tilt, setTilt] = useState<{ rx: number; ry: number; px: number; py: number } | null>(null);
  const reducedMotion = useReducedMotion();

  const handleTilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 4, ry: px * 6, px, py });
  };
  const scrollRevealEnabled = useFeature('scrollReveal');
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { t, language } = useLanguage();
  const { name: productName } = localizedContent(product, language);

  const isSale = product.productType === 'sale' || product.productType === 'both';
  const isRent = product.productType === 'rent' || product.productType === 'both';
  const saved = isInWishlist(product.id);

  const { start, end, isAvailable } = useProductAvailability(isRent ? product.id : undefined);
  const availabilityLocale = language === 'ar' ? 'ar' : 'en';
  const availabilityDateFormatter = new Intl.DateTimeFormat(availabilityLocale, { day: 'numeric', month: 'short' });
  const availabilityDayFormatter = new Intl.DateTimeFormat(availabilityLocale, { day: 'numeric' });

  const toggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (saved) removeFromWishlist(product.id);
    else addToWishlist(product);
  };

  // At most one quiet label — never stacked, never over the face.
  const label = product.isFeatured
    ? t('badge.featured')
    : product.isNew
      ? t('badge.new')
      : null;

  return (
    <motion.div
      {...(scrollRevealEnabled ? {
        initial: { opacity: 0, y: 20 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 }
      } : {})}
      style={{ opacity: 1 }}
      className="group relative"
    >
      <div
        onPointerMove={handleTilt}
        onPointerLeave={() => setTilt(null)}
        style={{
          transform: tilt
            ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
            : 'perspective(900px)',
          transition: tilt ? 'transform 180ms ease-out' : 'transform 700ms cubic-bezier(0.22,1,0.36,1)',
        }}
        className="block overflow-hidden relative aspect-[3/4] bg-stone-100 mb-4"
      >
        <Link to={`/product/${product.id}`} className="absolute inset-0 z-0" aria-label={productName}>
          {!imageLoaded && <Skeleton className="absolute inset-0 w-full h-full rounded-none" />}
          <img
            src={product.images[0]}
            alt={productName}
            loading="lazy"
            referrerPolicy="no-referrer"
            onLoad={() => setImageLoaded(true)}
            style={tilt && !reducedMotion ? { transform: `scale(1.07) translate(${-tilt.px * 8}px, ${-tilt.py * 8}px)` } : undefined}
            className={cn(
              "photo-enhance w-full h-full object-cover object-[center_20%] transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]",
              !imageLoaded && "opacity-0"
            )}
          />
          <span className="card-shine z-[5]" aria-hidden="true" />
        </Link>

        <span aria-hidden="true" className="absolute bottom-2.5 end-3 z-10 pointer-events-none font-label text-[9px] tracking-[0.34em] uppercase text-ivory/85 drop-shadow-[0_1px_6px_rgba(22,21,19,0.8)]">
          Riman Fashion
        </span>

        {label && (
          <span className="absolute bottom-10 start-3 z-10 pointer-events-none bg-ivory/90 text-onyx text-micro leading-none tracking-[0.28em] uppercase px-2.5 py-1.5">
            {label}
          </span>
        )}

        <button
          type="button"
          onClick={toggleWishlist}
          aria-label={saved ? t('product.in_wishlist') : t('product.add_wishlist')}
          aria-pressed={saved}
          className="absolute top-1 end-1 z-20 flex h-11 w-11 items-center justify-center text-ivory drop-shadow-[0_1px_6px_rgba(22,21,19,0.55)] transition-colors hover:text-terracotta-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
        >
          <motion.span key={String(saved)} initial={reducedMotion ? false : { scale: saved ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }} className="inline-flex">
            <Heart className={cn("h-[18px] w-[18px] transition-colors duration-300", saved && "fill-current text-terracotta-light")} strokeWidth={1.5} />
          </motion.span>
        </button>

        {/* Desktop only: one quiet underlined link, no bar */}
        <Link
          to={`/product/${product.id}`}
          className="absolute bottom-3 start-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap text-[11px] tracking-[0.28em] uppercase text-ivory underline decoration-brass/70 underline-offset-4 opacity-0 drop-shadow-[0_1px_8px_rgba(22,21,19,0.7)] transition-opacity duration-500 group-hover:opacity-100 group-focus-within:opacity-100 md:block"
        >
          {t('silhouettes.enquire')}
        </Link>
      </div>

      <div>
        <p className="text-micro tracking-[0.28em] text-stone-500 uppercase mb-1">
          {translateProductValue('category', product.category, language)}
          {lookNumber && <span className="text-terracotta-dark"> · {t('silhouettes.look')} {lookNumber}</span>}
        </p>
        <Link
          to={`/product/${product.id}`}
          className="block font-heading text-lg md:text-xl text-stone-900 tracking-tight hover:text-terracotta-dark transition-colors leading-[1.15]"
        >
          {productName}
        </Link>
        {product.fabric && (
          <p className="font-editorial italic text-sm text-stone-500 truncate">
            {translateProductValue('fabric', product.fabric, language)}
          </p>
        )}

        <div className="mt-2.5">
          {isSale && isRent ? (
            <>
              <div className="flex gap-5" role="group" aria-label={`${t('product.rent')} / ${t('product.purchase')}`}>
                {(['rent', 'buy'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={priceMode === mode}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setPriceMode(mode); }}
                    className={cn(
                      'relative min-h-[44px] pb-0.5 text-[11px] tracking-[0.24em] uppercase transition-colors duration-300',
                      priceMode === mode
                        ? 'text-stone-900'
                        : 'text-stone-600 hover:text-terracotta-dark'
                    )}
                  >
                    {mode === 'rent' ? t('product.rent') : t('product.purchase')}
                    {priceMode === mode && (
                      <motion.span layoutId={`price-tab-${product.id}`} className="absolute inset-x-0 -bottom-px h-px bg-brass" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                    )}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-sm tracking-wide text-stone-800" aria-live="polite">
                <motion.span
                  key={priceMode}
                  initial={reducedMotion ? false : { opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-block"
                >
                  <span className="me-1 text-micro uppercase tracking-[0.2em] text-stone-500">{t('pricing.from')}</span>
                  <span className="font-semibold">{formatPrice(priceMode === 'rent' ? (product.rentalPrice || 0) : (product.salePrice || 0))}</span>
                  {priceMode === 'rent' && <span className="ms-1 text-micro uppercase tracking-[0.18em] text-stone-500">/ {t('product.rental_7day')}</span>}
                </motion.span>
              </p>
            </>
          ) : isSale ? (
            <p className="text-sm tracking-wide text-stone-800">
              <span className="me-1 text-micro uppercase tracking-[0.2em] text-stone-500">{t('pricing.from')}</span>
              <span className="font-semibold">{formatPrice(product.salePrice || 0)}</span>
            </p>
          ) : isRent ? (
            <p className="text-sm tracking-wide text-stone-800">
              <span className="me-1 text-micro uppercase tracking-[0.2em] text-stone-500">{t('pricing.from')}</span>
              <span className="font-semibold">{formatPrice(product.rentalPrice || 0)}</span>
              <span className="ms-1 text-micro uppercase tracking-[0.18em] text-stone-500">/ {t('product.rental_7day')}</span>
            </p>
          ) : null}

          {isRent && isAvailable && start && end && (
            <p className="mt-1 flex items-center gap-1.5 text-micro uppercase tracking-[0.2em] text-stone-500">
              <Calendar className="h-3 w-3 text-terracotta-dark/70" strokeWidth={1.5} />
              {availabilityDateFormatter.format(start)}–{availabilityDayFormatter.format(end)} {t('product.available')}
            </p>
          )}
          {isRent && !isAvailable && (
            <p className="mt-1 text-micro uppercase tracking-[0.2em] text-stone-600">
              {t('product.fully_booked')}
            </p>
          )}
        </div>

        <Link
          to={`/product/${product.id}`}
          className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 font-label text-[11px] tracking-[0.28em] uppercase text-stone-800 underline decoration-brass/60 underline-offset-4 hover:text-terracotta-dark transition-colors duration-500"
        >
          {t('silhouettes.enquire')}
          <ArrowRight className="h-3 w-3 rtl:rotate-180" strokeWidth={1.5} />
        </Link>
      </div>
    </motion.div>
  );
}
