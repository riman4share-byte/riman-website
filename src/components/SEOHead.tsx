import { useEffect, useRef, useMemo, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { useSettings } from '../contexts/SettingsContext';
import { Product } from '../types';
import { fetchApprovedReviews, type Review } from '../services/reviews';
import { categoryToSlug } from '../lib/utils';
import {
  getCookieConsent,
  subscribeToCookieConsent,
  type ConsentState,
} from '../lib/consent';
import {
  resolveRouteMeta,
  organizationSchema,
  localBusinessSchema,
  websiteSchema,
  productSchema,
  breadcrumbSchema,
  getHreflangEntries,
  absoluteUrl,
  resolveMediaUrl,
} from '../lib/seo';

const SITE_NAME = 'Riman Fashion | Sharjah Bridal & Evening Couture';
const DEFAULT_DESCRIPTION = 'International bridal brand in Sharjah — bespoke bridal and evening couture. Bespoke gowns, premium rentals and fine jewelry — hand-finished at our Al Zahra St atelier.';
const DEFAULT_OG_IMAGE = '/og-cover.png';

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  noIndex?: boolean;
  product?: Product;
  breadcrumbs?: { name: string; url: string }[];
}

/** Inject or update a <script> tag with the given JSON content. Tag identity is keyed by `id`. */
function injectJsonLd(id: string, data: unknown) {
  const existing = document.getElementById(id);
  if (existing) existing.remove();
  const script = document.createElement('script');
  script.id = id;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);
  document.head.appendChild(script);
}

export default function SEOHead({ title, description, image, noIndex, product: propProduct, breadcrumbs }: SEOProps) {
  const location = useLocation();
  const { language } = useLanguage();
  const { products } = useData();
  const { settings } = useSettings();
  const params = useParams();
  const canonical = absoluteUrl(location.pathname);
  const admin = settings.advanced;
  const previousPathRef = useRef(location.pathname);

  // Resolve route metadata as fallback
  const routeMeta = resolveRouteMeta(location.pathname);
  const isProductPage = location.pathname.startsWith('/product/');

  // Auto-detect product from context on product pages
  const product = useMemo<Product | undefined>(() => {
    if (propProduct) return propProduct;
    if (isProductPage && params.id) {
      return products.find(p => p.id === params.id);
    }
    return undefined;
  }, [propProduct, isProductPage, params.id, products]);

  const [reviews, setReviews] = useState<Review[]>([]);
  useEffect(() => {
    if (!product?.id) {
      setReviews([]);
      return;
    }
    let cancelled = false;
    fetchApprovedReviews(product.id)
      .then(r => {
        if (!cancelled) setReviews(r);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      });
    return () => {
      cancelled = true;
    };
  }, [product?.id]);

  // Real approved reviews only. Never invent a rating: an aggregateRating
  // derived from seeded/placeholder data is a manual-action risk.
  const reviewRating = useMemo(() => {
    if (!product || !reviews.length) return undefined;
    return {
      ratingValue: reviews.reduce((s, r) => s + r.rating, 0) / reviews.length,
      reviewCount: reviews.length,
    };
  }, [product, reviews]);

  // Derive the breadcrumb from the product's real category route. This used to
  // point at `/collection`, which is not a route.
  const productBreadcrumbs = useMemo(() => {
    if (!product) return undefined;
    return [
      { name: 'Home', url: absoluteUrl('/') },
      { name: product.category, url: absoluteUrl(`/collection/${categoryToSlug(product.category)}`) },
      { name: product.name, url: absoluteUrl(`/product/${product.id}`) },
    ];
  }, [product]);

  const activeBreadcrumbs = breadcrumbs ?? productBreadcrumbs;

  const pageTitle = title
    ? `${title} | Riman Fashion`
    : routeMeta.title || SITE_NAME;
  const pageDesc = description || routeMeta.description || admin.metaDescription || DEFAULT_DESCRIPTION;
  const ogImage =
    resolveMediaUrl(image || (product ? product.images?.[0] : undefined) || admin.ogImageUrl || DEFAULT_OG_IMAGE) || DEFAULT_OG_IMAGE;
  const shouldNoIndex = noIndex ?? routeMeta.noIndex ?? false;
  const ogType = product ? 'product' : routeMeta.ogType || 'website';

  // ――――――――――――――――――――――――――――――――――――――――――
  // HTML attributes (lang / dir on <html>)
  // ――――――――――――――――――――――――――――――――――――――――――
  useEffect(() => {
    document.documentElement.lang = language === 'ar' ? 'ar' : 'en';
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  // ――――――――――――――――――――――――――――――――――――――――――
  // Standard meta, OG, Twitter, canonical, robots
  // ――――――――――――――――――――――――――――――――――――――――――
  useEffect(() => {
    const pathChanged = previousPathRef.current !== location.pathname;
    previousPathRef.current = location.pathname;

    document.title = pageTitle;

    const setMeta = (name: string, content: string, property = false) => {
      const attr = property ? 'property' : 'name';
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    const removeMeta = (name: string, property = false) => {
      const attr = property ? 'property' : 'name';
      const el = document.querySelector(`meta[${attr}="${name}"]`);
      if (el) el.remove();
    };

    // Standard meta
    setMeta('description', pageDesc);
    const keywords = admin.keywords || '';
    if (keywords) setMeta('keywords', keywords);

    // Open Graph
    setMeta('og:title', pageTitle, true);
    setMeta('og:description', pageDesc, true);
    setMeta('og:image', ogImage, true);
    setMeta('og:url', canonical, true);
    setMeta('og:type', ogType, true);
    setMeta('og:site_name', 'Riman Fashion', true);
    setMeta('og:locale', language === 'ar' ? 'ar_AE' : 'en_AE', true);

    // Twitter Card
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', pageTitle);
    setMeta('twitter:description', pageDesc);
    setMeta('twitter:image', ogImage);

    // Canonical
    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', canonical);

    // Hreflang
    const hreflangEntries = getHreflangEntries(location.pathname);
    // Remove old hreflang links (but not the canonical)
    document.querySelectorAll('link[rel="alternate"]').forEach(el => el.remove());
    hreflangEntries.forEach(entry => {
      const el = document.createElement('link');
      el.setAttribute('rel', 'alternate');
      el.setAttribute('href', entry.href);
      el.setAttribute('hreflang', entry.hreflang);
      document.head.appendChild(el);
    });

    // Robots
    let robots = document.querySelector('meta[name="robots"]');
    if (shouldNoIndex) {
      if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        document.head.appendChild(robots);
      }
      robots.setAttribute('content', 'noindex, nofollow');
    } else if (robots) {
      robots.remove();
    }

    // Cleanup: when the route changes, remove meta tags from this render
    // so they don't accumulate. Disabled because each new effect re-applies them.
    // We only clean up on unmount or when the query params change.
    return () => {
      if (pathChanged) {
        removeMeta('description');
        if (keywords) removeMeta('keywords');
        removeMeta('og:title', true);
        removeMeta('og:description', true);
        removeMeta('og:image', true);
        removeMeta('og:url', true);
        removeMeta('og:type', true);
        removeMeta('og:site_name', true);
        removeMeta('og:locale', true);
        removeMeta('twitter:card');
        removeMeta('twitter:title');
        removeMeta('twitter:description');
        removeMeta('twitter:image');
        document.querySelectorAll('link[rel="alternate"]').forEach(el => el.remove());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageTitle, pageDesc, ogImage, canonical, shouldNoIndex, ogType, language, location.pathname]);

  // ――――――――――――――――――――――――――――――――――――――――――
  // JSON-LD Structured Data
  // ――――――――――――――――――――――――――――――――――――――――――
  useEffect(() => {
    // Global schemas (injected once)
    injectJsonLd('ld-organization', organizationSchema());
    injectJsonLd('ld-local-business', localBusinessSchema());
    injectJsonLd('ld-website', websiteSchema());

    // Product schema — on product detail pages
    if (product) {
      injectJsonLd('ld-product', productSchema(product, reviewRating));
    } else if (isProductPage) {
      // Remove stale product schema when navigating away
      const stale = document.getElementById('ld-product');
      if (stale) stale.remove();
    }

    // Breadcrumb schema
    if (activeBreadcrumbs && activeBreadcrumbs.length > 0) {
      injectJsonLd('ld-breadcrumb', breadcrumbSchema(activeBreadcrumbs));
    } else {
      const stale = document.getElementById('ld-breadcrumb');
      if (stale) stale.remove();
    }

    return () => {
      // Don't remove global schemas (they're needed on every page).
      // Only clean up page-specific ones.
      if (!product) {
        const p = document.getElementById('ld-product');
        if (p) p.remove();
      }
      if (!activeBreadcrumbs) {
        const b = document.getElementById('ld-breadcrumb');
        if (b) b.remove();
      }
    };
  }, [product, activeBreadcrumbs, reviewRating, isProductPage]);

  // ――――――――――――――――――――――――――――――――――――――――――
  // Analytics injection (unchanged from original)
  // ――――――――――――――――――――――――――――――――――――――――――
  // ―――――――――――――――――――――――――――――――――――――――――――
  // Analytics — CONSENT-GATED
  //
  // All three of these are non-essential trackers: they set cookies and
  // fingerprint the visitor. They previously loaded unconditionally, so a
  // visitor who clicked "reject cookies" was still tracked. Each now requires
  // an explicit "accepted", and re-runs when consent is granted later in the
  // session so analytics starts without a page reload.
  //
  // The per-script id guards keep this idempotent: `load` fires once per tag
  // and a granted consent cannot double-inject.
  // ―――――――――――――――――――――――――――――――――――――――――――
  const [consent, setConsent] = useState<ConsentState>('unknown');

  useEffect(() => {
    setConsent(getCookieConsent());
    return subscribeToCookieConsent(setConsent);
  }, []);

  const analyticsAllowed = consent === 'accepted';

  useEffect(() => {
    const gaId = admin.gaId;
    if (!analyticsAllowed || !gaId || document.getElementById('riman-ga')) return;

    // External loader keeps CSP clean: no inline scripts.
    const script = document.createElement('script');
    script.id = 'riman-ga';
    script.async = true;
    script.src = `/ga-loader.js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);
  }, [admin.gaId, analyticsAllowed]);

  useEffect(() => {
    const domain = admin.plausibleDomain;
    if (!analyticsAllowed || !domain || document.getElementById('riman-plausible')) return;

    const script = document.createElement('script');
    script.id = 'riman-plausible';
    script.defer = true;
    script.dataset.domain = domain;
    script.src = 'https://plausible.io/js/script.js';
    document.head.appendChild(script);
  }, [admin.plausibleDomain, analyticsAllowed]);

  useEffect(() => {
    const siteId = admin.fathomSiteId;
    if (!analyticsAllowed || !siteId || document.getElementById('riman-fathom')) return;

    const script = document.createElement('script');
    script.id = 'riman-fathom';
    script.src = 'https://cdn.usefathom.com/script.js';
    script.dataset.site = siteId;
    script.defer = true;
    document.head.appendChild(script);
  }, [admin.fathomSiteId, analyticsAllowed]);

  // Custom <head> code is applied safely and centrally by <SEOInjector /> (App.tsx)
  // via src/lib/safeHead.ts — this component must not manage it too.

  return null;
}
