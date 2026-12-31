import { useState } from 'react';
import { Product } from '../types';

/**
 * Dress Passport — provenance card for every piece.
 * QR opens this dress page (boutique tag / share). Facts come from the
 * product record only; atelier journey is the house process.
 */
export default function DressPassport({ product, language }: { product: Product; language: string }) {
  const ar = language === 'ar';
  const [copied, setCopied] = useState(false);
  const ref = `RF-${String(product.id).padStart(4, '0')}`;
  const url = typeof window !== 'undefined' ? `${window.location.origin}/product/${product.id}` : '';
  const qr = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=8&color=1c1917&bgcolor=faf7f2&data=${encodeURIComponent(url)}`;

  const rows: [string, string][] = [
    [ar ? 'المرجع' : 'Reference', ref],
    [ar ? 'المصممة' : 'Designer', 'Mouna Ben Salah — Riman Fashion'],
    [ar ? 'الأتيليه' : 'Atelier', ar ? 'الشارقة، الإمارات' : 'Sharjah, UAE'],
    ...(product.fabric ? [[ar ? 'القماش' : 'Fabric', product.fabric] as [string, string]] : []),
    ...(product.silhouette ? [[ar ? 'القَصّة' : 'Silhouette', product.silhouette] as [string, string]] : []),
    ...(product.collectionYear ? [[ar ? 'المجموعة' : 'Collection', String(product.collectionYear)] as [string, string]] : []),
    ...(product.sizes?.length ? [[ar ? 'المقاسات' : 'Sizes', product.sizes.join(' · ')] as [string, string]] : []),
  ];

  const journey = ar
    ? ['رسم وتصميم في الأتيليه', 'قصّ وخياطة يدوية', 'تطريز وخرز باليد', 'قياس وتعديل على مقاسك', 'تسليم في يومك']
    : ['Sketched in the atelier', 'Cut & sewn by hand', 'Beading & embroidery', 'Fitted to your measure', 'Delivered for your day'];

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard unavailable */ }
  };

  return (
    <section className="pt-16 mt-16 border-t border-stone-200" aria-label={ar ? 'جواز الفستان' : 'Dress Passport'}>
      <div className="flex flex-col items-center text-center mb-10">
        <h2 className="heading-editorial text-stone-600 text-sm mb-3">{ar ? 'الأصل والحرفة' : 'Provenance'}</h2>
        <h3 className="font-heading text-3xl text-stone-800 tracking-wide">{ar ? 'جواز الفستان' : 'The Dress Passport'}</h3>
        <div className="w-12 h-px bg-terracotta mx-auto mt-6" />
      </div>

      <div className="max-w-3xl mx-auto border border-brass/40 bg-ivory p-8 md:p-12 relative">
        <span className="absolute top-4 end-5 font-label text-micro tracking-[0.34em] uppercase text-brass">Riman Fashion</span>
        <div className="grid md:grid-cols-[1fr_auto] gap-10 items-start">
          <div>
            <dl className="space-y-4">
              {rows.map(([k, v]) => (
                <div key={k} className="flex gap-6 border-b border-stone-200/70 pb-3">
                  <dt className="font-label text-micro tracking-[0.25em] uppercase text-stone-500 w-28 shrink-0 pt-1">{k}</dt>
                  <dd className="font-body text-stone-800">{v}</dd>
                </div>
              ))}
            </dl>
            <ol className="mt-8 space-y-2">
              {journey.map((step, i) => (
                <li key={step} className="flex items-center gap-3 font-body text-sm text-stone-600">
                  <span className="font-heading text-terracotta-dark w-5">{['I', 'II', 'III', 'IV', 'V'][i]}</span>
                  <span className="w-6 h-px bg-brass/60" aria-hidden="true" />
                  {step}
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col items-center gap-3 mx-auto">
            <img src={qr} alt={ar ? 'رمز QR لهذا الفستان' : 'QR code for this dress'} width={160} height={160} loading="lazy" className="border border-stone-200" />
            <p className="font-label text-micro tracking-[0.25em] uppercase text-stone-500 text-center">
              {ar ? 'امسح لفتح هذا الفستان' : 'Scan to open this dress'}
            </p>
            <button onClick={copy} className="font-label text-micro tracking-[0.25em] uppercase text-terracotta-dark underline underline-offset-4 min-h-[44px]">
              {copied ? (ar ? 'تم النسخ' : 'Copied') : (ar ? 'انسخ الرابط' : 'Copy link')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
