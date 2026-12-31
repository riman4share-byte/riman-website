import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import { useSettings } from '../contexts/SettingsContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatPrice } from '../lib/utils';
import { Product } from '../types';

/** Compare two dresses side by side + share the pair on WhatsApp. */
export default function ComparePage() {
  const { products } = useData();
  const { settings } = useSettings();
  const { language } = useLanguage();
  const ar = language === 'ar';
  const [params, setParams] = useSearchParams();
  const [aId, setAId] = useState(params.get('a') ?? '');
  const [bId, setBId] = useState(params.get('b') ?? '');

  const dresses = useMemo(() => products.filter((p) => p.images?.some((i) => !i.endsWith('.mp4'))), [products]);
  const a = dresses.find((p) => p.id === aId);
  const b = dresses.find((p) => p.id === bId);

  const pick = (side: 'a' | 'b', id: string) => {
    if (side === 'a') setAId(id); else setBId(id);
    const next = new URLSearchParams(params);
    next.set(side, id);
    setParams(next, { replace: true });
  };

  const wa = settings.social.whatsapp.replace(/[^\d]/g, '');
  const shareText = a && b
    ? encodeURIComponent(
        (ar ? 'ساعدوني أختار بين فستانين من ريمان فاشون:\n' : 'Help me choose between two Riman Fashion dresses:\n') +
        `1) ${a.name} — ${window.location.origin}/product/${a.id}\n2) ${b.name} — ${window.location.origin}/product/${b.id}\n` +
        (ar ? 'المقارنة: ' : 'Compare: ') + window.location.href,
      )
    : '';

  const rows = (p: Product): [string, string][] => [
    [ar ? 'الإيجار' : 'Rental', p.rentalPrice ? `${formatPrice(p.rentalPrice)} / ${ar ? '٧ أيام' : '7 days'}` : '—'],
    [ar ? 'الشراء' : 'Purchase', p.salePrice ? formatPrice(p.salePrice) : '—'],
    [ar ? 'القماش' : 'Fabric', p.fabric ?? '—'],
    [ar ? 'القَصّة' : 'Silhouette', p.silhouette ?? '—'],
    [ar ? 'المقاسات' : 'Sizes', p.sizes?.join(' · ') ?? '—'],
    [ar ? 'الأسلوب' : 'Style', p.style?.join(', ') ?? '—'],
  ];

  const Column = ({ p, side, value }: { p?: Product; side: 'a' | 'b'; value: string }) => (
    <div className="flex-1 min-w-0">
      <label className="font-label text-micro tracking-[0.25em] uppercase text-stone-600 block mb-3">
        {side === 'a' ? (ar ? 'الفستان الأول' : 'First dress') : (ar ? 'الفستان الثاني' : 'Second dress')}
      </label>
      <select value={value} onChange={(e) => pick(side, e.target.value)} className="w-full bg-ivory border border-stone-300 p-4 mb-6 outline-none focus:border-terracotta" aria-label={side === 'a' ? 'First dress' : 'Second dress'}>
        <option value="">{ar ? 'اختاري فستانًا…' : 'Choose a dress…'}</option>
        {dresses.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select>
      {p ? (
        <>
          <Link to={`/product/${p.id}`} className="block overflow-hidden">
            <img src={p.images.find((i) => !i.endsWith('.mp4'))} alt={p.name} className="photo-enhance w-full aspect-[3/4] object-cover object-[center_20%]" loading="lazy" />
          </Link>
          <h2 className="font-heading text-2xl text-stone-800 mt-5">{p.name}</h2>
          <p className="font-label text-micro tracking-[0.25em] uppercase text-brass mt-1">RF-{String(p.id).padStart(4, '0')}</p>
          <dl className="mt-5 space-y-3">
            {rows(p).map(([k, v]) => (
              <div key={k} className="flex gap-4 border-b border-stone-200/70 pb-2">
                <dt className="font-label text-micro tracking-[0.2em] uppercase text-stone-500 w-24 shrink-0 pt-1">{k}</dt>
                <dd className="font-body text-stone-800 text-sm">{v}</dd>
              </div>
            ))}
          </dl>
          <Link to={`/appointment?service=video`} className="inline-block mt-6 font-label text-micro tracking-[0.25em] uppercase text-terracotta-dark underline underline-offset-4 min-h-[44px]">
            {ar ? 'معاينة بالفيديو' : 'Video viewing'}
          </Link>
        </>
      ) : (
        <div className="aspect-[3/4] border border-dashed border-stone-300 flex items-center justify-center font-body text-stone-500 text-sm p-6 text-center">
          {ar ? 'اختاري فستانًا للمقارنة' : 'Choose a dress to compare'}
        </div>
      )}
    </div>
  );

  return (
    <main className="bg-ivory min-h-screen pt-32 pb-24 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="heading-editorial text-stone-600 text-sm mb-3">{ar ? 'المقارنة' : 'Compare'}</h1>
          <p className="font-heading text-4xl text-stone-800">{ar ? 'فستانان، قرار واحد' : 'Two dresses, one decision'}</p>
          <div className="w-12 h-px bg-terracotta mx-auto mt-6" />
        </div>
        <div className="flex flex-col md:flex-row gap-10">
          <Column p={a} side="a" value={aId} />
          <div className="hidden md:flex items-center font-heading text-2xl text-brass" aria-hidden="true">vs</div>
          <Column p={b} side="b" value={bId} />
        </div>
        {a && b && (
          <div className="text-center mt-14">
            <a href={`https://wa.me/${wa}?text=${shareText}`} target="_blank" rel="noopener noreferrer" className="btn-luxury inline-block">
              {ar ? 'شاركي المقارنة عبر واتساب' : 'Share this comparison on WhatsApp'}
            </a>
          </div>
        )}
      </div>
    </main>
  );
}
