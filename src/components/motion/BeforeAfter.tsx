import { useRef, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

// Before/after drag slider: sketch-like muted "before" revealed against
// the finished fitting "after". Pointer + keyboard accessible.
export default function BeforeAfter({ before, after }: { before: string; after: string }) {
  const { isRtl } = useLanguage();
  const [pos, setPos] = useState(50);
  const ref = useRef<HTMLDivElement>(null);
  const set = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const pct = ((clientX - r.left) / r.width) * 100;
    setPos(Math.min(96, Math.max(4, isRtl ? 100 - pct : pct)));
  };
  const clip = isRtl ? `inset(0 0 0 ${100 - pos}%)` : `inset(0 ${100 - pos}% 0 0)`;
  return (
    <div ref={ref} className="relative aspect-[4/5] md:aspect-[16/10] overflow-hidden bg-stone-100 select-none touch-none cursor-ew-resize"
      onPointerDown={e => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); set(e.clientX); }}
      onPointerMove={e => e.buttons === 1 && set(e.clientX)}>
      <img src={after} alt="" className="photo-enhance absolute inset-0 w-full h-full object-cover object-[center_20%]" draggable={false} />
      <img src={before} alt="" className="absolute inset-0 w-full h-full object-cover object-[center_20%] grayscale-[0.85] brightness-[0.82] contrast-[0.92]" style={{ clipPath: clip }} draggable={false} />
      <span className="absolute top-4 start-4 font-label text-micro tracking-[0.3em] uppercase text-ivory drop-shadow">{isRtl ? 'قبل' : 'Before'}</span>
      <span className="absolute top-4 end-4 font-label text-micro tracking-[0.3em] uppercase text-ivory drop-shadow">{isRtl ? 'بعد' : 'After'}</span>
      <div className="absolute inset-y-0 w-px bg-brass shadow-[0_0_12px_rgba(0,0,0,0.45)]" style={{ [isRtl ? 'right' : 'left']: `${pos}%` } as React.CSSProperties}>
        <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rtl:translate-x-1/2 w-11 h-11 rounded-full bg-ivory text-stone-800 flex items-center justify-center text-sm shadow-lg" aria-hidden="true">⇄</span>
      </div>
      <input type="range" min={4} max={96} value={pos} onChange={e => setPos(Number(e.target.value))}
        aria-label={isRtl ? 'مقارنة قبل وبعد' : 'Before and after comparison'}
        className="absolute inset-x-6 bottom-4 w-[calc(100%-3rem)] accent-[#b08d57] opacity-0 focus:opacity-100 h-11" />
    </div>
  );
}
