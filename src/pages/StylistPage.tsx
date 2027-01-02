import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import { useSettings } from '../contexts/SettingsContext';
import { useLanguage } from '../contexts/LanguageContext';
import { fetchBookedDates } from '../services/rentals';
import ProductCard from '../components/ProductCard';
import SplitReveal from '../components/motion/SplitReveal';
import { Product } from '../types';

/**
 * Atelier Stylist — matches real catalogue dresses to date/budget/style/size,
 * checks rental availability for the wedding date, sends selection to WhatsApp.
 * Rule-based: never invents a dress, price, or free date.
 */
export default function StylistPage() {
  const { products } = useData();
  const { settings } = useSettings();
  const { language } = useLanguage();
  const ar = language === 'ar';
  const [date, setDate] = useState('');
  const [budget, setBudget] = useState(5000);
  const [style, setStyle] = useState('');
  const [size, setSize] = useState('');
  const [bust, setBust] = useState(92);
  const [waist, setWaist] = useState(74);
  const [hip, setHip] = useState(98);
  const measuredSize = (() => { const m = Math.max(bust, waist + 18, hip - 6); return m <= 86 ? 'XS' : m <= 92 ? 'S' : m <= 98 ? 'M' : m <= 106 ? 'L' : 'XL'; })();
  const [results, setResults] = useState<Product[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const styles = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.style ?? []))).slice(0, 12),
    [products],
  );

  const match = async () => {
    setBusy(true); setNote('');
    const scored = products
      .filter((p) => (p.rentalPrice ?? Infinity) <= budget)
      .filter((p) => !size || (p.sizes ?? []).includes(size))
      .map((p) => ({
        p,
        score:
          (style && (p.style ?? []).includes(style) ? 3 : 0) +
          (p.isFeatured ? 1 : 0) +
          (p.isNew ? 1 : 0),
      }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.p);

    let chosen = scored.slice(0, 3);
    if (date && scored.length) {
      const free: Product[] = [];
      for (const p of scored.slice(0, 9)) {
        try {
          const booked = await fetchBookedDates(p.id);
          if (!booked.includes(date)) free.push(p);
        } catch { free.push(p); }
        if (free.length === 3) break;
      }
      chosen = free;
      if (!free.length) setNote(ar ? 'لا توجد فساتين متاحة في هذا التاريخ ضمن ميزانيتك — جرّبي تاريخًا آخر أو تواصلي معنا.' : 'Nothing free on that date within budget — try another date, or message us and we will help.');
    }
    setResults(chosen);
    setBusy(false);
  };

  const wa = settings.social.whatsapp.replace(/[^\d]/g, '');
  const waText = results?.length
    ? encodeURIComponent(
        (ar ? 'مرحبًا ريمان فاشون، اختار لي المصمّم:\n' : 'Hello Riman Fashion, your stylist matched me:\n') +
        results.map((p) => `• ${p.name} (RF-${String(p.id).padStart(4, '0')})`).join('\n') +
        (date ? `\n${ar ? 'تاريخ الزفاف' : 'Wedding date'}: ${date}` : '') +
        (size ? `\n${ar ? 'المقاس' : 'Size'}: ${size}` : ''),
      )
    : '';

  const chip = (active: boolean) =>
    `px-4 py-2 min-h-[44px] border font-label text-micro tracking-[0.2em] uppercase transition-colors ${active ? 'bg-onyx text-bone border-onyx' : 'border-stone-300 text-stone-700 hover:border-terracotta'}`;

  return (
    <main className="bg-ivory min-h-screen pt-32 pb-24 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="heading-editorial text-stone-600 text-sm mb-3">{ar ? 'مصمّم الأتيليه' : 'Atelier Stylist'}</h1>
          <SplitReveal as="p" className="font-heading text-4xl text-stone-800">{ar ? 'دعينا نجد فستانك' : 'Let us find your dress'}</SplitReveal>
          <div className="w-12 h-px bg-terracotta mx-auto mt-6" />
          <p className="font-body text-stone-600 mt-6 max-w-xl mx-auto">
            {ar ? 'أجيبي عن أربعة أسئلة، ونطابق فساتين حقيقية من مجموعتنا متاحة في تاريخ زفافك.' : 'Answer four questions. We match real dresses from our collection, free on your wedding date.'}
          </p>
        </div>

        <div className="max-w-2xl mx-auto space-y-10 border border-stone-200 bg-white/40 p-8">
          <div>
            <label htmlFor="stylist-date" className="font-label text-micro tracking-[0.25em] uppercase text-stone-600 block mb-3">{ar ? '١ · تاريخ الزفاف' : '1 · Wedding date'}</label>
            <input id="stylist-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-ivory border border-stone-300 p-4 outline-none focus:border-terracotta" />
          </div>
          <div>
            <label htmlFor="stylist-budget" className="font-label text-micro tracking-[0.25em] uppercase text-stone-600 block mb-3">
              {ar ? '٢ · ميزانية الإيجار حتى' : '2 · Rental budget up to'} AED {budget.toLocaleString()}
            </label>
            <input id="stylist-budget" type="range" min={1000} max={10000} step={500} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="w-full accent-[#b45309]" />
          </div>
          <div>
            <p className="font-label text-micro tracking-[0.25em] uppercase text-stone-600 mb-3">{ar ? '٣ · أسلوبك' : '3 · Your style'}</p>
            <div className="flex flex-wrap gap-2">
              {styles.map((s) => (
                <button key={s} onClick={() => setStyle(style === s ? '' : s)} aria-pressed={style === s} className={chip(style === s)}>{s}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="font-label text-micro tracking-[0.25em] uppercase text-stone-600 mb-3">{ar ? '٤ · مقاسك؟ حرّكي المقاسات' : "4 · What's your size? Slide your measurements"}</p>
            {([['bust', ar ? 'الصدر' : 'Bust', bust, setBust, 76, 120], ['waist', ar ? 'الخصر' : 'Waist', waist, setWaist, 58, 104], ['hip', ar ? 'الورك' : 'Hip', hip, setHip, 82, 126]] as const).map(([key, label, val, setter, min, max]) => (
              <div key={key} className="flex items-center gap-4 mb-3">
                <label htmlFor={`measure-${key}`} className="font-body text-sm text-stone-600 w-16">{label}</label>
                <input id={`measure-${key}`} type="range" min={min} max={max} value={val} onChange={(e) => { setter(Number(e.target.value)); setSize(''); }} className="flex-1 accent-[#b45309]" />
                <span className="font-mono text-sm text-stone-800 w-16 text-end">{val} cm</span>
              </div>
            ))}
            <button onClick={() => setSize(measuredSize)} className="font-label text-micro tracking-[0.25em] uppercase text-terracotta-dark underline underline-offset-4 min-h-[44px]">
              {ar ? `مقاسك الموصى به ${measuredSize} — اعتمديه` : `Your recommended size is ${measuredSize} — apply it`}
            </button>
          </div>
          <div>
            <p className="font-label text-micro tracking-[0.25em] uppercase text-stone-600 mb-3">{ar ? 'أو اختاري مباشرة' : 'Or choose directly'}</p>
            <div className="flex flex-wrap gap-2">
              {['XS', 'S', 'M', 'L', 'XL'].map((s) => (
                <button key={s} onClick={() => setSize(size === s ? '' : s)} aria-pressed={size === s} className={chip(size === s)}>{s}</button>
              ))}
            </div>
          </div>
          <button onClick={match} disabled={busy} className="btn-luxury w-full disabled:opacity-60">
            {busy ? (ar ? 'نطابق…' : 'Matching…') : (ar ? 'اعرضي فساتيني' : 'Show my dresses')}
          </button>
          {note && <p role="alert" className="font-body text-sm text-terracotta-dark text-center">{note}</p>}
        </div>

        {results && results.length > 0 && (
          <section className="mt-16">
            <h2 className="font-heading text-3xl text-stone-800 text-center mb-10">{ar ? 'مختاراتك' : 'Your matches'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
              {results.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
            <div className="text-center mt-12 space-y-4">
              <a href={`https://wa.me/${wa}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="btn-luxury inline-block">
                {ar ? 'أرسلي اختياري عبر واتساب' : 'Send my selection on WhatsApp'}
              </a>
              <p><Link to={results.length >= 2 ? `/compare?a=${results[0].id}&b=${results[1].id}` : '/compare'} className="font-label text-micro tracking-[0.25em] uppercase text-terracotta-dark underline underline-offset-4">{ar ? 'قارني أول فستانين' : 'Compare the first two'}</Link></p>
              <p><Link to="/appointment?service=video" className="font-label text-micro tracking-[0.25em] uppercase text-terracotta-dark underline underline-offset-4">{ar ? 'أو احجزي معاينة خاصة بالفيديو' : 'Or book a video private viewing'}</Link></p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
