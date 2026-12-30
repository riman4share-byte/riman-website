import { useParams, Link, useNavigate } from 'react-router-dom';
import { useState, useMemo, useRef, MouseEvent, Suspense, useEffect } from 'react';
import { ShoppingBag, Heart, ChevronRight, ChevronLeft, ChevronDown, Share2, Ruler, ShieldCheck, Truck, Search, Star, CheckCircle2, X, Calendar, Info, Loader2, RotateCcw, Box, Sparkles, MessageCircle, Gem, Wind } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { products } from '../data/products';
import { formatPrice, cn, categoryToSlug } from '../lib/utils';
import { resolveMediaUrl } from '../lib/seo';
import { Product, type GownRef } from '../types';
import { useData } from '../contexts/DataContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useScrollLock } from '../hooks/useScrollLock';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import { useFeature } from '../hooks/useFeature';
import { useToast } from '../contexts/ToastContext';
import { useSettings } from '../contexts/SettingsContext';
import { fetchApprovedReviews, submitReview, type Review, type ReviewDelivery } from '../services/reviews';
import { uploadImage } from '../services/upload';
import { translateProductValue, localizedContent } from '../lib/productVocab';
import ProductCard from '../components/ProductCard';
import AvailabilityCalendar from '../components/AvailabilityCalendar';
import SizeGuide from '../components/SizeGuide';
import { ProductDetailSkeleton } from '../components/Skeleton';
import { VirtualTryOnModal } from '../components/VirtualTryOnModal';
import { isSafeGarmentPath } from '../../supabase/functions/virtual-tryon/tryOnValidation';
import { analytics } from '../services/analytics';

const ThreeDViewer = lazyWithRetry(() => import('../components/ThreeDViewer'));

export default function ProductDetail() {
  const { products: dynamicProducts, isLoading } = useData();
  const { id } = useParams();
  const { addItem } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { t, language } = useLanguage();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const threeDViewerEnabled = useFeature('threeDViewer');
  const { addToast } = useToast();
  const tryOnEnabled = useFeature('virtualTryOn');
  const [showTryOn, setShowTryOn] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });
  const [isZoomed, setIsZoomed] = useState(false);
  const [bookingDate, setBookingDate] = useState<Date | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [is3DMode, setIs3DMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const shareButtonRef = useRef<HTMLButtonElement>(null);
  const shareMenuRef = useRef<HTMLDivElement>(null);

  // Same dismissal contract as the collection sort menu: Escape closes and
  // returns focus, a pointer press outside closes. The trigger now advertises
  // aria-expanded so the state is not visual-only.
  useEffect(() => {
    if (!showShareMenu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setShowShareMenu(false);
      shareButtonRef.current?.focus();
    };
    const onPointerDown = (e: globalThis.MouseEvent) => {
      const target = e.target as Node;
      if (shareMenuRef.current?.contains(target) || shareButtonRef.current?.contains(target)) return;
      setShowShareMenu(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [showShareMenu]);
  const [showDetails, setShowDetails] = useState(false);
  const [showArtistry, setShowArtistry] = useState(false);
  const [showCare, setShowCare] = useState(false);
  const [showReviews, setShowReviews] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<'local' | 'failed' | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [newReview, setNewReview] = useState({ name: '', rating: 5, comment: '', photoUrl: '' as string | undefined });
  const containerRef = useRef<HTMLDivElement>(null);

  const product = useMemo(() =>
    dynamicProducts.find(p => p.id === id) || products.find(p => p.id === id),
  [id, dynamicProducts, products]);

  const { name: productName, description: productDescription } = localizedContent(product ?? { name: '', description: '' }, language);

  const tryOnEligible = tryOnEnabled
    && !!product
    && (product.category === 'Bridal Gown' || product.category === 'Evening Dress')
    // Must agree with the server, which only resolves garment images from its
    // own /assets/ allowlist. Admin-uploaded images live on Supabase Storage
    // URLs, which the server rejects - offering the button for those would show
    // the customer a control that cannot succeed.
    && product.images.some((image) => isSafeGarmentPath(image));

  const { pullQuote, bodyCopy } = useMemo(() => {
    const d = productDescription || '';
    const cut = d.indexOf('. ');
    if (!d || cut === -1) return { pullQuote: '', bodyCopy: d };
    return { pullQuote: d.slice(0, cut + 1), bodyCopy: d.slice(cut + 2).trim() };
  }, [product?.description]);

  useEffect(() => {
    if (showTryOn && product) {
      analytics.tryOnOpened({ id: product.id, name: product.name, category: product.category });
    }
  }, [showTryOn, product]);
  useEffect(() => {
    if (!id) return;
    fetchApprovedReviews(id).then(setReviews).catch(() => setReviews([]));
  }, [id]);

  useEffect(() => {
    if (!product) return;
    document.title = `${productName} | Riman Fashion`;
    analytics.productView({ id: product.id, name: productName, category: product.category });

    const setMeta = (attr: string, key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('name', 'description', productDescription.slice(0, 155));
    setMeta('property', 'og:title', `${productName} | Riman Fashion`);
    setMeta('property', 'og:description', productDescription.slice(0, 155));
    setMeta('property', 'og:type', 'product');
    const heroImage = product.images[0];
    if (heroImage) setMeta('property', 'og:image', resolveMediaUrl(heroImage) || heroImage);

    // Product + BreadcrumbList JSON-LD is emitted by <SEOHead product={product} />
    // (see src/components/SEOHead.tsx). Emitting a second Product node here
    // gave Google two conflicting `image`/`offers` values per URL.
    document.getElementById('product-jsonld')?.remove();
    document.getElementById('breadcrumb-jsonld')?.remove();
  }, [product]);

  const saved = isInWishlist(product?.id || '');
  const relatedProducts = useMemo(() =>
    dynamicProducts.filter(p => p.category === product?.category && p.id !== id).slice(0, 4),
    [product, id, dynamicProducts]
  );

  const averageRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  const reviewCountLabel = reviews.length === 1 ? t('product.review_count_singular') : t('product.review_count');

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const { left, top, width, height } = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPos({ x, y });
  };

  const handleAddToCart = () => {
    setErrorMsg('');
    if (isRent && !bookingDate) {
      setErrorMsg(t('product.error_no_date'));
      return;
    }
    if (!selectedSize) {
      setErrorMsg(t('product.error_no_size'));
      return;
    }
    setIsAddingToCart(true);
    setTimeout(() => {
      if (!product) return;
      const intent = isRent && bookingDate ? 'rent' : 'sale';
      addItem(product, intent, selectedSize, bookingDate || undefined);
      setIsAddingToCart(false);
      addToast({
        type: 'success',
        title: intent === 'rent' ? t('product.toast_rental') : t('product.toast_added'),
        message: `${productName} — ${intent === 'rent' ? t('product.toast_suffix_rental') : t('product.toast_suffix_added')}`
      });
      if (intent === 'rent') setShowConfirmation(true);
    }, 600);
  };

  if (!product) {
    if (isLoading) return <ProductDetailSkeleton />;
    return (
      <div className="pt-40 pb-20 text-center">
        <h1 className="font-heading text-4xl mb-4">{t('product.not_found')}</h1>
        <Link to="/collection/all" className="btn-luxury">{t('product.back_to_collection')}</Link>
      </div>
    );
  }

  const totalAssets = (product.videoUrl ? 1 : 0) + product.images.length;

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % totalAssets);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + totalAssets) % totalAssets);
  };

  const isRent = product.productType === 'rent' || product.productType === 'both';
  const isSale = product.productType === 'sale' || product.productType === 'both';
  // Buy/Rent toggle state — preselects the only available mode for single-type products
  const [purchaseMode, setPurchaseMode] = useState<'sale' | 'rent'>(isSale && !isRent ? 'sale' : 'rent');

  const reserveViewing = () => {
    if (product) {
      if (!isInWishlist(product.id)) addToWishlist(product);
      const gowns: GownRef[] = [{
        id: product.id,
        name: productName,
        size: selectedSize || undefined,
        intent: isRent ? 'rent' : 'sale',
      }];
      navigate('/appointment', { state: { gowns } });
    }
  };

  return (
    <>
      <div id="product-detail-page" className="pt-24 bg-ivory min-h-screen pb-24 lg:pb-12">
        <div className="container mx-auto px-5 py-10">
          {/* Breadcrumbs */}
          <nav className="flex gap-2 text-xs tracking-[0.2em] uppercase text-stone-600 mb-10">
            <Link to="/" className="hover:text-terracotta-dark transition-colors">{t('nav.home')}</Link>
            <ChevronRight className="w-3 h-3" />
            <Link to={`/collection/${categoryToSlug(product.category)}`} className="hover:text-terracotta-dark transition-colors">{translateProductValue('category', product.category, language)}</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-stone-800 font-medium">{productName}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-[48fr_52fr] gap-10 lg:gap-14 mb-20">
            {/* Gallery */}
            <div className="space-y-3">
              <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
                <AnimatePresence mode="wait">
                  {is3DMode && product.glbUrl ? (
                    <motion.div key="3d-viewer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0">
                      <div className="w-full h-full">
                        <Suspense fallback={<div className="w-full h-full flex items-center justify-center bg-stone-50"><Loader2 className="w-8 h-8 text-terracotta-dark animate-spin" /></div>}>
                          <ThreeDViewer src={product.glbUrl} poster={product.images[0]} alt={`${productName} 3D model`} className="w-full h-full border border-terracotta/20" />
                        </Suspense>
                      </div>
                    </motion.div>
                  ) : product.videoUrl && currentImageIndex === 0 ? (
                    <motion.div key="video-player" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-stone-900">
                      <video src={product.videoUrl} poster={product.images[0]} autoPlay muted loop playsInline className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-onyx/10 pointer-events-none" />
                      <div className="absolute bottom-5 left-5 p-2 bg-onyx/55">
                        <RotateCcw className="w-3 h-3 text-white " />
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="image-gallery"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      ref={containerRef}
                      onMouseEnter={() => setIsZoomed(true)}
                      onMouseLeave={() => setIsZoomed(false)}
                      onMouseMove={handleMouseMove}
                      className="absolute inset-0 group cursor-zoom-in overflow-hidden"
                    >
                      <motion.img
                        src={product.images[product.videoUrl ? currentImageIndex - 1 : currentImageIndex]}
                        alt={productName}
                        fetchPriority="high"
                        animate={{
                          scale: isZoomed ? 1.8 : 1.06,
                          x: isZoomed ? (zoomPos.x - 50) * -0.8 : (zoomPos.x - 50) * -0.18,
                          y: isZoomed ? (zoomPos.y - 50) * -0.8 : (zoomPos.y - 50) * -0.14,
                          rotateY: isZoomed ? 0 : (zoomPos.x - 50) * 0.06,
                          rotateX: isZoomed ? 0 : (50 - zoomPos.y) * 0.045,
                        }}
                        style={{ transformPerspective: 900 }}
                        transition={{ type: "spring", stiffness: 100, damping: 25, mass: 0.5 }}
                        className="photo-enhance w-full h-full object-cover pointer-events-none"
                      />
                      <div className={cn("absolute top-5 left-5 p-2 bg-ivory/80 text-stone-800 rounded-full transition-opacity duration-300 pointer-events-none z-10", isZoomed ? "opacity-100" : "opacity-0")}>
                        <Search className="w-4 h-4" />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <span aria-hidden="true" className="absolute bottom-5 end-5 z-20 pointer-events-none font-label text-[10px] tracking-[0.34em] uppercase text-ivory/90 drop-shadow-[0_1px_6px_rgba(22,21,19,0.8)]">
                  Riman Fashion
                </span>

                {/* Image Counter Badge */}
                <div className="absolute bottom-5 left-5 z-20 bg-ivory px-3 py-1.5 text-micro tracking-widest uppercase text-stone-700 font-bold">
                  {currentImageIndex + 1} / {totalAssets}
                </div>

                {/* Nav Arrows */}
                {totalAssets > 1 && (
                  <>
                    <button onClick={(e) => { e.stopPropagation(); prevImage(); }} className="absolute left-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center bg-ivory/90 text-stone-800 hover:bg-terracotta hover:text-white transition z-20" aria-label="Previous image">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); nextImage(); }} className="absolute right-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center bg-ivory/90 text-stone-800 hover:bg-terracotta hover:text-white transition z-20" aria-label="Next image">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}

                {/* Perspective Toggle */}
                {product.glbUrl && (
                  <div className="absolute top-5 right-5 z-30 flex gap-2">
                    <button onClick={() => setIs3DMode(false)} className={cn("p-2.5 transition border", !is3DMode ? "bg-terracotta text-white border-terracotta" : "bg-ivory/80 text-stone-600 border-stone-100 hover:border-stone-300")} title={t('product.classic_view')} aria-label={t('product.classic_view')} aria-pressed={!is3DMode}>
                      <Search className="w-3.5 h-3.5" />
                    </button>
                    {threeDViewerEnabled && (
                      <button onClick={() => setIs3DMode(true)} className={cn("p-2.5 transition border", is3DMode ? "bg-terracotta text-white border-terracotta scale-105" : "bg-ivory/80 text-stone-600 border-stone-100 hover:border-stone-300")} title={t('product.view_3d')} aria-label={t('product.view_3d')} aria-pressed={is3DMode}>
                        <Box className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {/* Share Menu */}
                <div className="absolute bottom-5 right-5 z-20 flex gap-2">
                  <button
                    ref={shareButtonRef}
                    onClick={() => setShowShareMenu(v => !v)}
                    className="p-2.5 bg-ivory/90 text-stone-800 hover:bg-terracotta hover:text-white transition"
                    aria-label={t('product.share')}
                    aria-haspopup="menu"
                    aria-expanded={showShareMenu}
                    aria-controls="product-share-menu"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  {showShareMenu && (
                    <div
                      id="product-share-menu"
                      ref={shareMenuRef}
                      role="menu"
                      aria-label={t('product.share')}
                      className="absolute bottom-12 right-0 bg-ivory border border-stone-100 p-2 w-44"
                    >
                      <a role="menuitem" href={`https://wa.me/?text=${encodeURIComponent(`Check out ${productName} at Riman Fashion: ${window.location.origin}/product/${product.id}`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-3 py-2.5 text-micro tracking-wider uppercase text-stone-700 hover:bg-pearl transition-colors">
                        WhatsApp
                      </a>
                      <button role="menuitem" onClick={() => { navigator.clipboard.writeText(window.location.href); setShowShareMenu(false); shareButtonRef.current?.focus(); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-micro tracking-wider uppercase text-stone-700 hover:bg-pearl transition-colors">
                        {t('product.copy_link')}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Thumbnails */}
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {product.videoUrl && (
                  <button onClick={() => setCurrentImageIndex(0)} className={cn("w-16 h-16 flex-shrink-0 bg-stone-900 overflow-hidden border-2 transition flex items-center justify-center relative", currentImageIndex === 0 ? "border-terracotta" : "border-transparent")}>
                    <video src={product.videoUrl} poster={product.images[0]} preload="metadata" muted className="w-full h-full object-cover opacity-60" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <RotateCcw className="w-4 h-4 text-white/80" />
                    </div>
                  </button>
                )}
                {product.images.map((img, i) => {
                  const index = product.videoUrl ? i + 1 : i;
                  return (
                    <button key={i} onClick={() => setCurrentImageIndex(index)} className={cn("w-16 h-16 flex-shrink-0 bg-stone-100 overflow-hidden border-2 transition", currentImageIndex === index ? "border-terracotta" : "border-transparent")}>
                      <img src={img} className="w-full h-full object-cover" loading="lazy" alt={`${productName} thumbnail ${i + 1}`} />
                    </button>
                  );
                })}
              </div>

              {/* Quick Specs Bar */}
              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-stone-100">
                <div className="flex flex-col items-center gap-1.5 py-3">
                  <Gem className="w-4 h-4 text-terracotta-dark" />
                  <span className="text-micro text-stone-600 uppercase tracking-widest font-bold">{t('product.fabric')}</span>
                  <span className="text-micro text-stone-700 font-medium tracking-wide">{translateProductValue('fabric', product.fabric, language) || t('product.fabric_default')}</span>
                </div>
                <div className="flex flex-col items-center gap-1.5 py-3 border-x border-stone-100">
                  <Sparkles className="w-4 h-4 text-terracotta-dark" />
                  <span className="text-micro text-stone-600 uppercase tracking-widest font-bold">{t('product.silhouette')}</span>
                  <span className="text-micro text-stone-700 font-medium tracking-wide">{translateProductValue('silhouette', product.silhouette, language) || translateProductValue('category', product.category, language)}</span>
                </div>
                <div className="flex flex-col items-center gap-1.5 py-3">
                  <Wind className="w-4 h-4 text-terracotta-dark" />
                  <span className="text-micro text-stone-600 uppercase tracking-widest font-bold">{t('product.color')}</span>
                  <span className="text-micro text-stone-700 font-medium tracking-wide">{product.color?.[0] || product.style[0] || 'Signature'}</span>
                </div>
              </div>
            </div>

            {/* Info — Sticky on Desktop */}
            <div className="flex flex-col lg:sticky lg:top-28 lg:self-start">
              <header className="mb-8">
                <span className="text-micro tracking-[0.3em] uppercase text-terracotta-dark block mb-2 font-bold">{product.designer || 'Riman Fashion'}</span>
                <h1 className="font-heading text-3xl md:text-4xl text-stone-800 tracking-wider mb-3 leading-tight">{productName}</h1>
                {reviews.length > 0 && (
                  <div
                    className="flex items-center gap-2 mb-3"
                    role="img"
                    aria-label={`${averageRating.toFixed(1)} / 5 — ${reviews.length} ${reviewCountLabel}`}
                  >
                    <span className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} className={cn('w-3.5 h-3.5', star <= Math.round(averageRating) ? 'text-terracotta-dark fill-terracotta' : 'text-stone-200')} />
                      ))}
                    </span>
                    <span className="text-micro text-stone-600 uppercase tracking-widest">
                      {averageRating.toFixed(1)} · {reviews.length} {reviewCountLabel}
                    </span>
                  </div>
                )}
                <div className="flex gap-3">
                  {product.isNew && (
                  <div className="flex flex-col gap-1">
                    <span className="text-terracotta-dark text-micro uppercase tracking-widest border border-terracotta/30 px-3 py-1 font-bold self-start">{t('product.limited_edition')}</span>
                    <span className="text-[11px] text-stone-500 italic">{t('product.limited_edition_count')}</span>
                  </div>
                )}
                  <span className="text-stone-600 text-micro uppercase tracking-widest border border-stone-200 px-3 py-1 font-medium">SKU: RF-{product.id.padStart(4, '0')}</span>
                </div>
              </header>

              {/* Editorial Quote */}
              {pullQuote && (
                <div className="mb-8 ps-5 border-s-2 border-terracotta/40">
                  <p className="font-editorial italic text-sm text-stone-600 leading-relaxed">
                    "{pullQuote}"
                  </p>
                </div>
              )}

              {/* Pricing — Buy/Rent toggle updates the hero price */}
              <div className="mb-8 p-5 bg-terracotta/5 flex flex-col gap-4">
                {isSale && isRent && (
                  <div className="flex" role="tablist" aria-label={t('pricing.consultation_note')}>
                    {(['sale', 'rent'] as const).map((mode) => (
                      <button
                        key={mode}
                        role="tab"
                        aria-selected={purchaseMode === mode}
                        onClick={() => setPurchaseMode(mode)}
                        className={cn(
                          'flex-1 min-h-[44px] font-label text-[11px] tracking-[0.25em] uppercase border transition-colors duration-500',
                          purchaseMode === mode
                            ? 'bg-onyx text-bone border-onyx'
                            : 'bg-transparent text-stone-600 border-stone-200 hover:border-terracotta hover:text-terracotta-dark'
                        )}
                      >
                        {mode === 'sale' ? t('product.purchase') : t('product.rent')}
                      </button>
                    ))}
                  </div>
                )}
                {((isSale && !isRent) || (isSale && isRent && purchaseMode === 'sale')) && (
                  <div className="flex justify-between items-baseline">
                    <span className="font-body text-micro tracking-widest uppercase text-stone-600 font-medium">{t('product.purchase_value')}</span>
                    <span className="font-heading text-3xl text-stone-800"><span className="text-sm font-body text-stone-600 uppercase tracking-widest me-2">{t('pricing.from')}</span>{formatPrice(product.salePrice || 0)}</span>
                  </div>
                )}
                {((isRent && !isSale) || (isRent && isSale && purchaseMode === 'rent')) && (
                  <div className="flex justify-between items-baseline pt-4 border-t border-stone-200/60 first:border-t-0 first:pt-0">
                    <div>
                      <span className="font-body text-micro tracking-widest uppercase text-stone-600 block font-medium">{t('product.rental_7day')}</span>
                      <span className="text-micro text-stone-600 uppercase tracking-wider italic">({t('product.rental_includes')})</span>
                    </div>
                    <div className="text-right">
                      <span className="font-heading text-3xl text-terracotta-dark"><span className="text-sm font-body text-stone-600 uppercase tracking-widest me-2">{t('pricing.from')}</span>{formatPrice(product.rentalPrice || 0)}</span>
                      <p className="text-micro text-stone-600 uppercase tracking-widest mt-1">
                        + {formatPrice(product.securityDeposit || 0)} {t('product.refundable_deposit')}
                      </p>
                    </div>
                  </div>
                )}
                <p className="font-body text-micro text-stone-600 italic mt-2 leading-relaxed">{t('pricing.consultation_note')}</p>
                <p className="font-body text-micro text-stone-600 italic leading-relaxed">{t('product.deposit_return_note')}</p>
              </div>

              <p className="font-body text-sm text-stone-600 leading-relaxed tracking-wide mb-8">
                {bodyCopy}
              </p>

              {/* Will It Fit You? — answers the #1 blocker before the size picker */}
              <div className="mb-8 border border-terracotta/30 bg-terracotta/[0.04] p-6">
                <h3 className="font-heading text-xl tracking-wide text-stone-800 mb-4">{t('product.fit_block_title')}</h3>
                <ul className="space-y-3">
                  {[t('product.fit_point_1'), t('product.fit_point_2'), t('product.fit_point_3')].map((point) => (
                    <li key={point} className="flex gap-3 text-sm text-stone-700 leading-relaxed">
                      <ShieldCheck className="w-4 h-4 text-terracotta-dark shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-4 mt-5 pt-4 border-t border-terracotta/20">
                  <button onClick={() => setShowSizeGuide(true)} className="flex items-center gap-2 text-micro tracking-widest text-terracotta-dark uppercase hover:underline">
                    <Ruler className="w-3 h-3" /> {t('product.size_guide')}
                  </button>
                  <span className="text-micro text-stone-500 italic">{t('product.fit_block_measurement_hint')}</span>
                </div>
              </div>

              {/* Lead time — turns a vague timeline into a decision */}
              <div className="mb-8 p-5 border-l-2 border-terracotta bg-stone-50">
                <h3 className="font-body text-micro font-bold tracking-[0.2em] uppercase text-stone-800 mb-2">{t('product.leadtime_title')}</h3>
                <p className="text-sm text-stone-700 leading-relaxed mb-2">{t('product.leadtime_body')}</p>
                <p className="text-sm text-stone-700 leading-relaxed">
                  {t('product.leadtime_urgent')}{' '}
                  <a href={`tel:${settings.contact.phone.replace(/\s/g, '')}`} className="text-terracotta-dark font-bold hover:underline">{settings.contact.phone}</a>
                </p>
              </div>

              {/* Selection */}
              <div className="space-y-6 mb-10">
                {isRent && (!isSale || purchaseMode === 'rent') && (
                  <div className="p-5 bg-stone-50">
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-body text-micro tracking-[0.2em] uppercase text-stone-800">{t('product.rental_availability')}</span>
                      <span className="text-micro text-terracotta-dark uppercase tracking-widest font-bold">{t('product.fast_booking')}</span>
                    </div>
                    <AvailabilityCalendar productId={product.id} selectedDate={bookingDate} onDateSelect={setBookingDate} />
                    {!bookingDate && (
                      <p className="text-micro text-stone-600 leading-relaxed italic text-center mt-3">
                        {t('product.select_date_hint')}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <div className="flex justify-between items-center mb-3">
                    <span className="font-body text-micro tracking-[0.2em] uppercase text-stone-800">{t('product.select_size_label')}</span>
                    <button onClick={() => setShowSizeGuide(true)} className="flex items-center gap-2 text-micro tracking-widest text-terracotta-dark uppercase hover:underline">
                      <Ruler className="w-3 h-3" /> {t('product.size_guide')}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {['XS', 'S', 'M', 'L', 'XL'].map((size) => {
                      const isAvailable = product.sizes.includes(size);
                      return (
                        <button key={size} disabled={!isAvailable} onClick={() => setSelectedSize(size)} className={cn("w-11 h-11 flex items-center justify-center border text-micro tracking-widest transition", !isAvailable ? "border-stone-100 text-stone-200 cursor-not-allowed" : selectedSize === size ? "border-terracotta bg-terracotta text-white" : "border-stone-200 text-stone-600 hover:border-terracotta")}>
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1 flex flex-col gap-2">
                    <button onClick={reserveViewing} className="w-full btn-luxury flex items-center justify-center gap-3">
                      <Sparkles className="w-4 h-4" />
                      {t('product.reserve_viewing')}
                    </button>
                    {tryOnEligible && (
                      <button onClick={() => setShowTryOn(true)} className="w-full btn-luxury-outline !py-3 flex items-center justify-center gap-3">
                        <Sparkles className="w-4 h-4" />
                        {t('tryon.button')}
                      </button>
                    )}
                    {(!isSale || purchaseMode === 'sale' || (isRent && purchaseMode === 'rent')) && (
                      <button onClick={handleAddToCart} disabled={isAddingToCart} className="w-full btn-luxury-outline !py-3 flex items-center justify-center gap-3">
                        {isAddingToCart ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            {isRent && (purchaseMode === 'rent' || !isSale) ? t('product.book_rental') : t('product.add_to_collection')}
                          </>
                        )}
                      </button>
                    )}
                    {errorMsg && (
                      <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-micro text-terracotta-dark uppercase tracking-widest text-center font-bold">
                        {errorMsg}
                      </motion.p>
                    )}
                  </div>
                  <button onClick={(e) => { e.preventDefault(); if (saved) { removeFromWishlist(product.id); } else { addToWishlist(product); } }} className={cn("w-12 h-12 flex items-center justify-center border transition relative overflow-hidden group", saved ? "border-terracotta/40 text-terracotta-dark bg-terracotta/[0.06]" : "border-stone-200 text-stone-600 hover:text-terracotta-dark hover:border-terracotta/40")} aria-label={saved ? (language === 'ar' ? 'إزالة من قائمة القياسات' : 'Remove from fitting list') : (language === 'ar' ? 'أضف إلى قائمة القياسات' : 'Add to fitting list')}>
                    {/* gold thread fill on wishlist */}
                    <motion.span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 bg-terracotta/15"
                      initial={false}
                      animate={{ height: saved ? '100%' : '0%' }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <Heart className={cn("w-4 h-4 relative", saved && "fill-current")} />
                  </button>
                </div>
              </div>

              {/* Trust Badges — 3-column grid */}
              <div className="grid grid-cols-3 gap-4 py-8 border-t border-b border-stone-100 mb-10 bg-terracotta/[0.03]">
                <div className="flex flex-col items-center text-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-terracotta-dark" />
                  <span className="text-micro font-bold text-stone-800 tracking-wider leading-tight">{t('product.couture_care')}</span>
                  <span className="text-micro text-stone-600 uppercase tracking-widest font-bold">{t('product.cleaning_included')}</span>
                </div>
                <div className="flex flex-col items-center text-center gap-2 border-x border-stone-100">
                  <Truck className="w-5 h-5 text-terracotta-dark" />
                  <span className="text-micro font-bold text-stone-800 tracking-wider leading-tight">{t('product.secure_delivery')}</span>
                  <span className="text-micro text-stone-600 uppercase tracking-widest font-bold">{t('product.uae_gcc')}</span>
                </div>
                <div className="flex flex-col items-center text-center gap-2">
                  <Ruler className="w-5 h-5 text-terracotta-dark" />
                  <span className="text-micro font-bold text-stone-800 tracking-wider leading-tight">{t('product.bespoke_fit')}</span>
                  <span className="text-micro text-stone-600 uppercase tracking-widest font-bold">{t('product.custom_tailoring')}</span>
                </div>
              </div>

              {/* Specifications Accordion */}
              <div className="mb-4 border-t border-stone-200">
                <button onClick={() => setShowDetails(!showDetails)} className="w-full flex items-center justify-between p-5 bg-ivory hover:bg-ivory transition-colors">
                  <span className="font-body text-micro font-bold tracking-widest uppercase text-stone-800">{t('product.specifications')}</span>
                  <ChevronDown className={cn("w-4 h-4 text-stone-600 transition-transform duration-300", showDetails && "rotate-180")} />
                </button>
                <AnimatePresence>
                  {showDetails && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="border-t border-stone-100">
                        <div className="flex justify-between py-3.5 px-5 bg-ivory">
                          <span className="text-micro text-terracotta-dark uppercase tracking-widest font-bold">{t('product.fabric')}</span>
                          <span className="text-xs text-stone-800 font-medium tracking-wide">{translateProductValue('fabric', product.fabric, language) || t('product.fabric_default')}</span>
                        </div>
                        <div className="flex justify-between py-3.5 px-5 bg-stone-50/50">
                          <span className="text-micro text-terracotta-dark uppercase tracking-widest font-bold">{t('product.designer')}</span>
                          <span className="text-xs text-stone-800 font-medium tracking-wide">{product.designer || 'Riman Fashion'}</span>
                        </div>
                        <div className="py-3.5 px-5 bg-ivory">
                          <span className="text-micro text-terracotta-dark uppercase tracking-widest font-bold block mb-2">{t('product.style_elements')}</span>
                          <div className="flex flex-wrap gap-2">
                            {product.style.map((tag, i) => (
                              <span key={i} className="text-micro px-3 py-1 bg-stone-50 border border-stone-100 text-stone-600 uppercase tracking-[0.15em] font-medium">{tag}</span>
                            ))}
                            {product.category && (
                              <span className="text-micro px-3 py-1 bg-terracotta/5 border border-terracotta/10 text-terracotta-dark uppercase tracking-[0.15em] font-bold">{translateProductValue('category', product.category, language)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Care Instructions Accordion */}
              <div className="mb-4 border-t border-stone-200">
                <button onClick={() => setShowCare(!showCare)} className="w-full flex items-center justify-between p-5 bg-ivory hover:bg-ivory transition-colors">
                  <span className="font-body text-micro font-bold tracking-widest uppercase text-stone-800">{t('product.care_instructions')}</span>
                  <ChevronDown className={cn("w-4 h-4 text-stone-600 transition-transform duration-300", showCare && "rotate-180")} />
                </button>
                <AnimatePresence>
                  {showCare && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="p-5 pt-0 space-y-3">
                        <div className="flex gap-4">
                          <div className="w-px h-auto bg-terracotta/30 shrink-0" />
                          <div>
                            <h5 className="font-body text-micro font-bold tracking-widest uppercase mb-1">{t('product.care_dry_clean')}</h5>
                            <p className="text-micro text-stone-600 leading-relaxed italic">{t('product.care_dry_clean_desc')}</p>
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <div className="w-px h-auto bg-terracotta/30 shrink-0" />
                          <div>
                            <h5 className="font-body text-micro font-bold tracking-widest uppercase mb-1">{t('product.care_store')}</h5>
                            <p className="text-micro text-stone-600 leading-relaxed italic">{t('product.care_store_desc')}</p>
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <div className="w-px h-auto bg-terracotta/30 shrink-0" />
                          <div>
                            <h5 className="font-body text-micro font-bold tracking-widest uppercase mb-1">{t('product.care_handle')}</h5>
                            <p className="text-micro text-stone-600 leading-relaxed italic">{t('product.care_handle_desc')}</p>
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <div className="w-px h-auto bg-terracotta/30 shrink-0" />
                          <div>
                            <h5 className="font-body text-micro font-bold tracking-widest uppercase mb-1">{t('product.care_steam')}</h5>
                            <p className="text-micro text-stone-600 leading-relaxed italic">{t('product.care_steam_desc')}</p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Ask a Stylist CTA */}
              <Link to="/appointment" className="block p-5 bg-terracotta/5 transition mb-4 group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-terracotta/10 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5 text-terracotta-dark" />
                  </div>
                  <div>
                    <h4 className="font-heading text-xs tracking-[0.15em] uppercase text-stone-800 mb-1 group-hover:text-terracotta-dark transition-colors">{t('product.ask_stylist')}</h4>
                    <p className="text-micro text-stone-600 tracking-wide">{t('product.ask_stylist_desc')}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-terracotta-dark ml-auto group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Artistry & Essence — collapsible */}
              <div className="border-t border-stone-200">
                <button onClick={() => setShowArtistry(!showArtistry)} className="w-full flex items-center justify-between p-5 bg-ivory hover:bg-ivory transition-colors">
                  <span className="font-body text-micro font-bold tracking-widest uppercase text-stone-800">{t('product.artistry_essence')}</span>
                  <ChevronDown className={cn("w-4 h-4 text-stone-600 transition-transform duration-300", showArtistry && "rotate-180")} />
                </button>
                <AnimatePresence>
                  {showArtistry && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="p-5 pt-0 space-y-5">
                        <div className="flex gap-4">
                          <div className="w-px h-auto bg-terracotta/30 shrink-0" />
                          <div>
                            <h5 className="font-body text-micro font-bold tracking-widest uppercase mb-1">{t('product.fitting_title')}</h5>
                            <p className="text-micro text-stone-600 leading-relaxed italic">{t('product.fitting_desc')}</p>
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <div className="w-px h-auto bg-terracotta/30 shrink-0" />
                          <div>
                            <h5 className="font-body text-micro font-bold tracking-widest uppercase mb-1">{t('product.texture_title')}</h5>
                            <p className="text-micro text-stone-600 leading-relaxed italic">{t('product.texture_desc')}</p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Reviews Section */}
          <section className="pt-16 border-t border-stone-100 mb-20">
            <button onClick={() => setShowReviews(!showReviews)} className="w-full flex items-center justify-between mb-10 group">
              <h3 className="font-heading text-2xl md:text-3xl text-stone-800 tracking-wide uppercase">{t('product.client_reflections')}</h3>
              <div className="flex items-center gap-4">
                {reviews.length > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} className={cn("w-4 h-4", star <= Math.round(averageRating) ? "text-terracotta-dark fill-terracotta" : "text-stone-200")} />
                      ))}
                    </div>
                    <span className="text-xs text-stone-600 font-bold tracking-widest">
                      {averageRating.toFixed(1)} · {reviews.length} {reviewCountLabel}
                    </span>
                  </div>
                )}
                <ChevronDown className={cn("w-5 h-5 text-stone-600 transition-transform duration-300", showReviews && "rotate-180")} />
              </div>
            </button>
            <AnimatePresence>
              {showReviews && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 pt-4">
                    <div className="lg:col-span-2">
                      {reviews.length === 0 ? (
                        <div className="py-16 text-center">
                          <p className="font-editorial italic text-stone-600 text-lg mb-2">{t('product.no_reflections_title')}</p>
                          <p className="text-micro text-stone-600 uppercase tracking-widest">{t('product.no_reflections_desc')}</p>
                          <p className="font-body text-sm text-stone-600 leading-relaxed mt-4 max-w-md mx-auto">{t('product.no_reflections_assurance')}</p>
                        </div>
                      ) : (
                      <div className="space-y-8">
                        {reviews.map((review) => (
                          <div key={review.id} className="pb-8 border-b border-stone-50 last:border-0">
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <p className="text-micro font-bold text-stone-800 uppercase tracking-widest mb-1">{review.name}</p>
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="flex gap-1">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <Star key={star} className={cn("w-3 h-3", star <= review.rating ? "text-terracotta-dark fill-terracotta" : "text-stone-200")} />
                                    ))}
                                  </div>
                                  <span className="text-caption text-stone-500 uppercase tracking-widest flex items-center gap-1">
                                    <CheckCircle2 className="w-2.5 h-2.5 text-terracotta-dark" /> {t('product.verified_review')}
                                  </span>
                                </div>
                              </div>
                              <span className="text-micro text-stone-600 uppercase tracking-widest">
                                {new Date(review.createdAt).toLocaleDateString(language === 'ar' ? 'ar-AE' : 'en-AE', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                            </div>
                            <p className="text-sm text-stone-600 leading-relaxed italic">"{review.comment}"</p>
                            {review.photoUrl && (
                              <img src={review.photoUrl} alt={`${review.name}'s photo`} className="mt-4 w-24 h-24 object-cover" loading="lazy" />
                            )}
                          </div>
                        ))}
                      </div>
                      )}
                    </div>

                    {/* Review Submission Form */}
                    <div className="bg-pearl p-8 min-h-[400px] flex flex-col">
                      <h4 className="font-heading text-lg text-stone-800 tracking-widest uppercase mb-6">{t('product.leave_reflection')}</h4>
                      <AnimatePresence mode="wait">
                        {reviewSuccess ? (
                          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
                            <CheckCircle2 className="w-12 h-12 text-brass" />
                            <p className="text-micro tracking-widest text-stone-600 uppercase font-bold">{t('product.reflection_curated')}</p>
                            <button onClick={() => setReviewSuccess(false)} className="text-micro text-terracotta-dark uppercase tracking-widest border-b border-terracotta/30 pb-1">{t('product.write_another')}</button>
                          </motion.div>
                        ) : (
                          <motion.form initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6" onSubmit={async (e) => {
                            e.preventDefault();
                            if (!newReview.name.trim() || newReview.name.trim().length < 2 || !newReview.comment.trim() || newReview.comment.trim().length < 10 || !product) return;
                            setReviewNotice(null);
                            let delivery: ReviewDelivery;
                            try {
                              ({ delivery } = await submitReview({
                                productId: product.id,
                                name: newReview.name,
                                rating: newReview.rating,
                                comment: newReview.comment,
                                photoUrl: newReview.photoUrl,
                              }));
                            } catch {
                              setReviewNotice('failed');
                              return;
                            }
                            if (delivery === 'local') {
                              setReviewNotice('local');
                              return;
                            }
                            setNewReview({ name: '', rating: 5, comment: '', photoUrl: undefined });
                            setReviewSuccess(true);
                          }}>
                            <div>
                              <label className="block text-micro font-bold text-stone-600 uppercase tracking-widest mb-2">{t('product.rating')}</label>
                              <div className="flex gap-2">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button key={star} type="button" onClick={() => setNewReview({ ...newReview, rating: star })} className="transition-transform hover:scale-110">
                                    <Star className={cn("w-7 h-7", star <= newReview.rating ? "text-terracotta-dark fill-terracotta" : "text-stone-200")} />
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div>
<label htmlFor="review-name" className="block text-micro font-bold text-stone-600 uppercase tracking-widest mb-2">{t('product.your_name')}</label>
                <input id="review-name" name="review_name" type="text" required aria-required="true" value={newReview.name} onChange={(e) => setNewReview({ ...newReview, name: e.target.value })} className="field-couture" placeholder={t('product.enter_name')} />
              </div>
              <div>
                <label htmlFor="review-comment" className="block text-micro font-bold text-stone-600 uppercase tracking-widest mb-2">{t('product.your_reflection')}</label>
                <textarea id="review-comment" name="review_comment" rows={4} required aria-required="true" value={newReview.comment} onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })} className="field-couture resize-none" placeholder={t('product.share_experience')}></textarea>
                            </div>
                            <div>
                              <label className="block text-micro font-bold text-stone-600 uppercase tracking-widest mb-2">{t('product.add_photo')}</label>
                              {newReview.photoUrl ? (
                                <div className="flex items-center gap-3">
                                  <img src={newReview.photoUrl} alt="Review attachment" loading="lazy" className="w-14 h-14 object-cover" />
                                  <button type="button" onClick={() => setNewReview({ ...newReview, photoUrl: undefined })} className="text-micro text-terracotta-dark uppercase tracking-widest">{t('product.cancel')}</button>
                                </div>
                              ) : (
                                <button type="button" onClick={() => document.getElementById('review-photo-upload')?.click()} className="btn-couture-ghost !text-stone-800">
                                  {isUploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Share2 className="w-3.5 h-3.5" />}
                                  {t('product.upload_photo')}
                                </button>
                              )}
                              <input
                                id="review-photo-upload"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  setIsUploadingPhoto(true);
                                  try {
                                    const url = await uploadImage(file);
                                    setNewReview(prev => ({ ...prev, photoUrl: url }));
                                  } catch (err) {
                                    console.error('Upload failed:', err);
                                  } finally {
                                    setIsUploadingPhoto(false);
                                    e.target.value = '';
                                  }
                                }}
                              />
                            </div>
                            <button type="submit" className="w-full btn-luxury">{t('product.submit_review')}</button>
                            {reviewNotice && (
                              <div role="alert" className="flex items-start gap-3 border border-amber-700/40 bg-amber-50/60 p-4">
                                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                                <div className="space-y-2">
                                  <p className="text-micro uppercase tracking-widest text-stone-700">{t(reviewNotice === 'local' ? 'product.reflection_local_notice' : 'product.reflection_failed')}</p>
                                  {reviewNotice === 'local' && (
                                    <p className="text-xs text-stone-600">
                                      <a href={`https://wa.me/${settings.social.whatsapp.replace(/[^\d]/g, '')}?text=${encodeURIComponent(t('product.reflection_local_whatsapp'))}`} target="_blank" rel="noopener noreferrer" className="underline border-b border-stone-400 inline-block">
                                        {t('product.reflection_send_whatsapp')}
                                      </a>
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}
                          </motion.form>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <section className="pt-16 border-t border-stone-100">
              <div className="flex flex-col items-center text-center mb-12">
                <h2 className="heading-editorial text-stone-600 text-sm mb-3">{t('product.complementary_picks')}</h2>
                <h3 className="font-heading text-3xl text-stone-800 tracking-wide">{t('product.similar')}</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {relatedProducts.map(p => <ProductCard key={p.id} product={p} />)}
              </div>
            </section>
          )}
        </div>

        {/* Mobile Sticky Bottom Bar */}
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-ivory border-t border-stone-200 p-4 flex items-center gap-4 lg:hidden">
          <div className="flex-1 min-w-0">
            <p className="font-heading text-micro tracking-wider uppercase text-stone-800 truncate">{productName}</p>
            <p className="font-heading text-sm text-terracotta-dark"><span className="text-micro font-body text-stone-600 uppercase tracking-wider me-1">{t('pricing.from')}</span>{formatPrice(isSale ? (product.salePrice || 0) : (isRent ? (product.rentalPrice || 0) : 0))}</p>
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            {tryOnEligible && (
              <button onClick={() => setShowTryOn(true)} className="btn-luxury-outline !py-2.5 !px-5 text-micro flex items-center justify-center gap-2 whitespace-nowrap">
                <Sparkles className="w-3.5 h-3.5" />
                {t('tryon.button')}
              </button>
            )}
            <a
              href={`https://wa.me/${settings.social.whatsapp.replace(/[^\d]/g, '')}?text=${encodeURIComponent(`Hello Riman Fashion, I am interested in ${productName} (Ref ${product.id}). Is it available for a private viewing?`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-luxury !py-2.5 !px-5 text-micro flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {t('nav.whatsapp')}
            </a>
            <button onClick={reserveViewing} className="btn-luxury-outline !py-2.5 !px-5 text-micro flex items-center justify-center gap-2 whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5" />
              {t('product.reserve_viewing')}
            </button>
            <button onClick={handleAddToCart} disabled={isAddingToCart} className="btn-luxury-outline !py-2.5 !px-5 text-micro flex items-center justify-center gap-2 whitespace-nowrap">
              {isAddingToCart ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShoppingBag className="w-3.5 h-3.5" />}
              {isRent ? t('product.book_rental') : t('product.add_to_collection')}
            </button>
          </div>
          <button onClick={(e) => { e.preventDefault(); if (saved) { removeFromWishlist(product.id); } else { addToWishlist(product); } }} className={cn("w-10 h-10 flex items-center justify-center border transition shrink-0", saved ? "border-terracotta/30 text-terracotta-dark bg-terracotta/5" : "border-stone-200 text-stone-600")} aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}>
            <Heart className={cn("w-4 h-4", saved && "fill-current")} />
          </button>
        </div>

        {/* Reservation Confirmation Modal */}
        <AnimatePresence>
          {showConfirmation && bookingDate && (
            <BookingConfirmationModal product={product} date={bookingDate} onClose={() => setShowConfirmation(false)} />
          )}
          {showTryOn && tryOnEligible && (
            <VirtualTryOnModal product={product} isOpen={showTryOn} onClose={() => setShowTryOn(false)} />
          )}
        </AnimatePresence>
      </div>

      <SizeGuide isOpen={showSizeGuide} onClose={() => setShowSizeGuide(false)} />
    </>
  );
}

function BookingConfirmationModal({ product, date, onClose }: { product: Product, date: Date, onClose: () => void }) {
  useScrollLock(true);
  const { t, language } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-stone-900/40 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-ivory max-w-lg w-full p-8 md:p-12 relative max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
      >
        <button onClick={onClose} className="sticky top-0 float-right p-2 text-stone-600 hover:text-stone-800 transition-colors">
          <X className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="w-20 h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-8">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <h3 className="font-heading text-3xl text-stone-800 mb-2 uppercase tracking-widest">{t('product.reservation_secured')}</h3>
          <div className="w-12 h-px bg-terracotta mx-auto my-4" />
          <p className="text-stone-600 text-micro tracking-widest uppercase mb-10">{t('product.atelier_moment_booked')}</p>

          <div className="bg-stone-50 p-6 mb-10 text-left space-y-4">
            <div className="flex justify-between items-center text-xs pb-4 border-b border-stone-100">
              <span className="text-stone-600 uppercase tracking-widest">{t('product.selection')}</span>
               <span className="font-bold text-stone-800">{product.name}</span>
            </div>
            <div className="flex justify-between items-center text-xs pb-4 border-b border-stone-100">
              <span className="text-stone-600 uppercase tracking-widest">{t('product.period_starts')}</span>
              <div className="flex items-center gap-2 font-bold text-stone-800">
                <Calendar className="w-3 h-3 text-terracotta-dark" />
                {date.toLocaleDateString(language === 'ar' ? 'ar-AE' : 'en-AE', { month: 'long', day: 'numeric', year: 'numeric' })}
              </div>
            </div>
          </div>

          <div className="text-left space-y-6 mb-10">
            <div className="flex gap-3">
              <Info className="w-4 h-4 text-terracotta-dark shrink-0 mt-0.5" />
              <div>
                <p className="text-micro font-bold text-stone-800 uppercase tracking-widest mb-1">{t('product.rental_policy')}</p>
                <p className="text-xs text-stone-600 leading-relaxed italic">{t('product.rental_policy_desc')}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <ShieldCheck className="w-4 h-4 text-terracotta-dark shrink-0 mt-0.5" />
              <div>
                <p className="text-micro font-bold text-stone-800 uppercase tracking-widest mb-1">{t('product.security_deposit')}</p>
                <p className="text-xs text-stone-600 leading-relaxed italic">{t('product.security_deposit_desc')} {formatPrice(product.securityDeposit || 5000)} {t('product.will_be_held')}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button onClick={onClose} className="btn-luxury-outline w-full !py-4 text-micro">{t('product.continue_exploring')}</button>
            <Link to="/checkout" className="btn-luxury w-full !py-4 text-micro flex items-center justify-center gap-2">
              <ShoppingBag className="w-4 h-4" /> {t('product.go_to_checkout')}
            </Link>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
